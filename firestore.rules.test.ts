import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const RULES_PATH = './firestore.rules';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ID_RE = /^[a-zA-Z0-9_-]+$/;
const ALLOWED_SOURCES = new Set(['hero', 'sample_verdict', 'final_cta', 'pricing_tier']);
const ALLOWED_TIERS = new Set([
  'Workload Snapshot (Free)',
  'Five-Day Workload Audit ($750)',
  'Workload Watch ($297/mo)',
]);
const ALLOWED_LEAD_KEYS = new Set(['email', 'timestamp', 'source', 'tier']);
const REQUIRED_LEAD_KEYS = ['email', 'timestamp', 'source'];
const CHECKLIST_KEYS = [
  'pageLive',
  'channel1',
  'channel2',
  'channel3',
  'dmsSent',
  'hundredVisitors',
  'readVerdict',
];
const SETTINGS_KEYS = [
  'ownerUid',
  'ownerEmail',
  'liveUrl',
  'visitors',
  'checklist',
  'claimedAt',
  'updatedAt',
];
const MUTABLE_SETTINGS_KEYS = new Set(['liveUrl', 'visitors', 'checklist', 'updatedAt']);
const SERVER_TIME = Symbol('request.time');

interface MockAuth {
  uid: string;
  email: string;
  emailVerified: boolean;
}

function evaluateLeadCreate(leadId: string, data: Record<string, unknown>): boolean {
  if (typeof leadId !== 'string' || leadId.length < 1 || leadId.length > 128 || !ID_RE.test(leadId)) {
    return false;
  }
  const keys = Object.keys(data);
  if (!REQUIRED_LEAD_KEYS.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => ALLOWED_LEAD_KEYS.has(k))) return false;

  const { email, timestamp, source, tier } = data;
  if (typeof email !== 'string' || email.length < 5 || email.length > 254 || !EMAIL_RE.test(email)) {
    return false;
  }
  if (timestamp !== SERVER_TIME) return false;
  if (typeof source !== 'string' || !ALLOWED_SOURCES.has(source)) {
    return false;
  }
  if ('tier' in data) {
    if (typeof tier !== 'string' || !ALLOWED_TIERS.has(tier)) {
      return false;
    }
  }
  return true;
}

function isValidChecklist(c: unknown): boolean {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return false;
  const obj = c as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length !== CHECKLIST_KEYS.length) return false;
  if (!CHECKLIST_KEYS.every((k) => k in obj && typeof obj[k] === 'boolean')) return false;
  return true;
}

function isValidSettings(data: Record<string, unknown>): boolean {
  const keys = Object.keys(data);
  if (keys.length !== SETTINGS_KEYS.length) return false;
  if (!SETTINGS_KEYS.every((k) => k in data)) return false;
  if (typeof data.ownerUid !== 'string' || data.ownerUid.length < 1 || data.ownerUid.length > 128) {
    return false;
  }
  if (typeof data.ownerEmail !== 'string' || data.ownerEmail.length < 5 || data.ownerEmail.length > 254) {
    return false;
  }
  if (typeof data.liveUrl !== 'string' || data.liveUrl.length > 300) return false;
  if (typeof data.visitors !== 'number' || Number.isNaN(data.visitors) || data.visitors < 0 || data.visitors > 10000000) {
    return false;
  }
  if (!isValidChecklist(data.checklist)) return false;
  if (data.updatedAt !== SERVER_TIME) return false;
  return true;
}

function evaluateSettingsCreate(auth: MockAuth | null, data: Record<string, unknown>): boolean {
  if (!auth || !auth.emailVerified) return false;
  if (!isValidSettings(data)) return false;
  if (data.ownerUid !== auth.uid) return false;
  if (data.ownerEmail !== auth.email) return false;
  if (data.claimedAt !== SERVER_TIME) return false;
  return true;
}

function evaluateSettingsUpdate(
  auth: MockAuth | null,
  existing: Record<string, unknown>,
  next: Record<string, unknown>,
): boolean {
  if (!auth || !auth.emailVerified) return false;
  if (existing.ownerUid !== auth.uid) return false;
  if (!isValidSettings(next)) return false;
  if (next.ownerUid !== existing.ownerUid) return false;
  if (next.ownerEmail !== existing.ownerEmail) return false;
  if (next.claimedAt !== existing.claimedAt) return false;
  const changedKeys = Object.keys(next).filter((k) => next[k] !== existing[k]);
  if (!changedKeys.every((k) => MUTABLE_SETTINGS_KEYS.has(k))) return false;
  return true;
}

function evaluateLeadRead(auth: MockAuth | null, settingsOwnerUid: string | null): boolean {
  if (!auth || !auth.emailVerified || !settingsOwnerUid) return false;
  return auth.uid === settingsOwnerUid;
}

const VALID_CHECKLIST = {
  pageLive: false,
  channel1: false,
  channel2: false,
  channel3: false,
  dmsSent: false,
  hundredVisitors: false,
  readVerdict: false,
};

test('rules file declares default deny, owner-claim settings, and owner-only lead reads', () => {
  const src = fs.readFileSync(RULES_PATH, 'utf8');
  assert.match(src, /rules_version\s*=\s*'2'/);
  assert.match(src, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(src, /match \/settings\/launch_hq/);
  assert.match(src, /allow list, delete: if false;/);
  assert.match(src, /match \/leads\/\{leadId\}/);
  assert.match(src, /allow get, list: if isOwner\(\);/);
  assert.match(src, /allow update, delete: if false;/);
  assert.match(src, /data\.timestamp == request\.time/);
});

test('Dirty Dozen adversarial lead payloads are all rejected', () => {
  assert.equal(
    evaluateLeadCreate('lead_1', {
      email: 'a@shop.com',
      source: 'hero',
      timestamp: SERVER_TIME,
      isAdmin: true,
    }),
    false,
  );
  assert.equal(
    evaluateLeadCreate('lead_2', { email: 'notanemail', source: 'hero', timestamp: SERVER_TIME }),
    false,
  );
  assert.equal(
    evaluateLeadCreate('lead_3', {
      email: `${'a'.repeat(250)}@shop.com`,
      source: 'hero',
      timestamp: SERVER_TIME,
    }),
    false,
  );
  assert.equal(evaluateLeadCreate('lead_4', { email: 'a@shop.com', timestamp: SERVER_TIME }), false);
  assert.equal(
    evaluateLeadCreate('lead_5', {
      email: 'a@shop.com',
      source: 'hero',
      timestamp: '2020-01-01T00:00:00Z',
    }),
    false,
  );
  assert.equal(
    evaluateLeadCreate('lead_6', { email: 'a@shop.com', source: 'bot', timestamp: SERVER_TIME }),
    false,
  );
  assert.equal(
    evaluateLeadCreate('lead_7', {
      email: 'a@shop.com',
      source: 'pricing_tier',
      tier: 'Free Forever',
      timestamp: SERVER_TIME,
    }),
    false,
  );
  assert.equal(
    evaluateLeadCreate('lead_8', { email: 12345, source: 'hero', timestamp: SERVER_TIME }),
    false,
  );
  assert.equal(
    evaluateLeadCreate('bad/id', { email: 'a@shop.com', source: 'hero', timestamp: SERVER_TIME }),
    false,
  );
  assert.equal(
    evaluateLeadCreate('x'.repeat(129), {
      email: 'a@shop.com',
      source: 'hero',
      timestamp: SERVER_TIME,
    }),
    false,
  );
});

test('valid anonymous lead payloads are accepted', () => {
  assert.equal(
    evaluateLeadCreate('abc123_XYZ', {
      email: 'owner@apexhvac.com',
      source: 'hero',
      timestamp: SERVER_TIME,
    }),
    true,
  );
  assert.equal(
    evaluateLeadCreate('def456-789', {
      email: 'owner@apexhvac.com',
      source: 'pricing_tier',
      tier: 'Five-Day Workload Audit ($750)',
      timestamp: SERVER_TIME,
    }),
    true,
  );
});

test('Launch HQ owner claim, update immutability, and owner-only lead reads', () => {
  const owner: MockAuth = { uid: 'owner-uid-1', email: 'founder@example.com', emailVerified: true };
  const intruder: MockAuth = { uid: 'other-uid-2', email: 'other@example.com', emailVerified: true };
  const unverified: MockAuth = { uid: 'owner-uid-1', email: 'founder@example.com', emailVerified: false };

  const initialDoc = {
    ownerUid: owner.uid,
    ownerEmail: owner.email,
    liveUrl: '',
    visitors: 0,
    checklist: VALID_CHECKLIST,
    claimedAt: SERVER_TIME,
    updatedAt: SERVER_TIME,
  };

  // Owner can claim initially; unverified or spoofed UID/email cannot
  assert.equal(evaluateSettingsCreate(owner, initialDoc), true);
  assert.equal(evaluateSettingsCreate(null, initialDoc), false);
  assert.equal(evaluateSettingsCreate(unverified, initialDoc), false);
  assert.equal(evaluateSettingsCreate(intruder, initialDoc), false);
  assert.equal(
    evaluateSettingsCreate(owner, { ...initialDoc, ownerEmail: 'spoof@example.com' }),
    false,
  );

  // Owner can update liveUrl, visitors, checklist; cannot transfer ownership or inject shadow fields
  assert.equal(
    evaluateSettingsUpdate(owner, initialDoc, {
      ...initialDoc,
      liveUrl: 'https://workloadaudit.example.com',
      visitors: 120,
      checklist: { ...VALID_CHECKLIST, pageLive: true },
    }),
    true,
  );
  assert.equal(
    evaluateSettingsUpdate(intruder, initialDoc, {
      ...initialDoc,
      liveUrl: 'https://evil.example.com',
    }),
    false,
  );
  assert.equal(
    evaluateSettingsUpdate(owner, initialDoc, {
      ...initialDoc,
      ownerUid: intruder.uid,
    }),
    false,
  );
  assert.equal(
    evaluateSettingsUpdate(owner, initialDoc, {
      ...initialDoc,
      visitors: -5,
    }),
    false,
  );

  // Only verified owner can read leads
  assert.equal(evaluateLeadRead(owner, owner.uid), true);
  assert.equal(evaluateLeadRead(intruder, owner.uid), false);
  assert.equal(evaluateLeadRead(null, owner.uid), false);
  assert.equal(evaluateLeadRead(owner, null), false);
});

test('rules file enforces /users (tolerating null displayName), /audits owner isolation & drafts, and /analytics_events', () => {
  const src = fs.readFileSync(RULES_PATH, 'utf8');
  assert.match(src, /match \/users\/\{userId\}/);
  assert.match(src, /data\.displayName == null \|\| \(data\.displayName is string/);
  assert.match(src, /match \/audits\/\{auditId\}/);
  assert.match(src, /allow get, list: if request\.auth != null && resource\.data\.ownerUid == request\.auth\.uid;/);
  assert.match(src, /data\.verdict == null \|\| data\.verdict is map/);
  assert.match(src, /data\.seasonContext is string && data\.seasonContext\.size\(\) <= 64/);
  assert.match(src, /data\.assumptions is map && data\.assumptions\.size\(\) <= 8/);
  assert.match(src, /request\.resource\.data\.ownerUid == resource\.data\.ownerUid/);
  assert.match(src, /request\.resource\.data\.createdAt == resource\.data\.createdAt/);
  assert.match(src, /match \/analytics_events\/\{eventId\}/);
  assert.match(src, /'signup', 'hero_feature_used', 'pricing_viewed', 'checkout_clicked'/);
});

