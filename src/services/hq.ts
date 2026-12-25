import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_CHECKLIST,
  type ChecklistKey,
  type ChecklistState,
} from '../data/hqContent';
import {
  sanitizeLiveUrl,
  type LeadRecord,
} from '../utils/hqMetrics';

export interface HqSettings {
  ownerUid: string;
  ownerEmail: string;
  liveUrl: string;
  visitors: number;
  checklist: ChecklistState;
}

export type ClaimOrLoadResult =
  | { status: 'owner'; settings: HqSettings; newlyClaimed: boolean }
  | { status: 'denied' };

const SETTINGS_COLLECTION = 'settings';
const SETTINGS_DOC_ID = 'launch_hq';
const SETTINGS_PATH = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
const LEADS_COLLECTION = 'leads';
const LEADS_LIMIT = 200;

function isPermissionDeniedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const maybeCode = (error as { code?: unknown }).code;
  if (maybeCode === 'permission-denied' || maybeCode === 'PERMISSION_DENIED') {
    return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  return /permission[-_\s]?denied|missing or insufficient permissions/i.test(message);
}

function normalizeChecklist(raw: unknown): ChecklistState {
  const next: ChecklistState = { ...DEFAULT_CHECKLIST };
  if (!raw || typeof raw !== 'object') return next;
  const obj = raw as Record<string, unknown>;
  (Object.keys(DEFAULT_CHECKLIST) as ChecklistKey[]).forEach((key) => {
    next[key] = obj[key] === true;
  });
  return next;
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

/**
 * Loads `/settings/launch_hq` for a verified Google user.
 * - If the document does not exist yet, creates it so the first account claims ownership.
 * - If Firestore rejects with permission-denied (or ownerUid does not match), returns `denied`.
 */
export async function claimOrLoadHqSettings(user: User): Promise<ClaimOrLoadResult> {
  if (!user.emailVerified || !user.email) {
    return { status: 'denied' };
  }

  const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);

  try {
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      const initialSettings: HqSettings = {
        ownerUid: user.uid,
        ownerEmail: user.email,
        liveUrl: '',
        visitors: 0,
        checklist: { ...DEFAULT_CHECKLIST },
      };

      try {
        await setDoc(ref, {
          ...initialSettings,
          claimedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return { status: 'owner', settings: initialSettings, newlyClaimed: true };
      } catch (createError) {
        if (isPermissionDeniedError(createError)) {
          return { status: 'denied' };
        }
        handleFirestoreError(createError, OperationType.CREATE, SETTINGS_PATH);
      }
    }

    const data = snap.data();
    if (!data || data.ownerUid !== user.uid) {
      return { status: 'denied' };
    }

    return {
      status: 'owner',
      newlyClaimed: false,
      settings: {
        ownerUid: String(data.ownerUid),
        ownerEmail: String(data.ownerEmail ?? user.email),
        liveUrl: typeof data.liveUrl === 'string' ? data.liveUrl : '',
        visitors: typeof data.visitors === 'number' && Number.isFinite(data.visitors) ? data.visitors : 0,
        checklist: normalizeChecklist(data.checklist),
      },
    };
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return { status: 'denied' };
    }
    handleFirestoreError(error, OperationType.GET, SETTINGS_PATH);
  }
}

export async function saveHqSettingsPatch(patch: {
  liveUrl?: string;
  visitors?: number;
  checklist?: ChecklistState;
}): Promise<void> {
  const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.liveUrl !== undefined) {
    payload.liveUrl = sanitizeLiveUrl(patch.liveUrl);
  }
  if (patch.visitors !== undefined) {
    const safeVisitors = Math.max(0, Math.min(10_000_000, Math.floor(patch.visitors)));
    payload.visitors = safeVisitors;
  }
  if (patch.checklist !== undefined) {
    payload.checklist = normalizeChecklist(patch.checklist);
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, SETTINGS_PATH);
  }
}

/**
 * Attaches a bounded live listener to `/leads` ordered newest-first.
 * Must only be called after owner verification succeeds.
 */
export function subscribeToLeads(
  onUpdate: (leads: LeadRecord[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, LEADS_COLLECTION),
    orderBy('timestamp', 'desc'),
    limit(LEADS_LIMIT),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const leads: LeadRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawTs = data.timestamp;
        let timestampMs: number | null = null;
        if (rawTs instanceof Timestamp) {
          timestampMs = rawTs.toMillis();
        } else if (rawTs && typeof rawTs === 'object' && typeof (rawTs as { toMillis?: unknown }).toMillis === 'function') {
          timestampMs = (rawTs as { toMillis: () => number }).toMillis();
        }

        return {
          id: docSnap.id,
          email: typeof data.email === 'string' ? data.email : '',
          source: typeof data.source === 'string' ? data.source : 'hero',
          tier: typeof data.tier === 'string' ? data.tier : undefined,
          timestampMs,
        };
      });
      onUpdate(leads);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, LEADS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}
