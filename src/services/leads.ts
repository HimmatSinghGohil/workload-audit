import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { type LeadInput, validateLeadInput } from '../utils/leadValidation';

export interface SubmitLeadResult {
  ok: boolean;
  leadId?: string;
  droppedByHoneypot?: boolean;
  error?: string;
}

const LEADS_COLLECTION = 'leads';

/**
 * Validates input, silently drops honeypot bot submissions, and writes
 * clean lead records directly to Firestore `/leads`.
 */
export async function submitLead(input: LeadInput): Promise<SubmitLeadResult> {
  const validation = validateLeadInput(input);

  if (validation.status === 'honeypot') {
    // Silently drop bot submissions without touching Firestore
    return { ok: true, droppedByHoneypot: true };
  }

  if (validation.status === 'invalid') {
    return { ok: false, error: validation.error };
  }

  const record = {
    email: validation.payload.email,
    source: validation.payload.source,
    ...(validation.payload.tier ? { tier: validation.payload.tier } : {}),
    timestamp: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, LEADS_COLLECTION), record);
    return { ok: true, leadId: docRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, LEADS_COLLECTION);
  }
}
