export type LeadSource = 'hero' | 'sample_verdict' | 'final_cta' | 'pricing_tier';

export type LeadTier =
  | 'Workload Snapshot (Free)'
  | 'Five-Day Workload Audit ($750)'
  | 'Workload Watch ($297/mo)';

export const LEAD_SCHEMA_CONSTRAINTS = {
  emailMaxLength: 254,
  emailPattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$',
  allowedSources: ['hero', 'sample_verdict', 'final_cta', 'pricing_tier'] as const,
  allowedTiers: [
    'Workload Snapshot (Free)',
    'Five-Day Workload Audit ($750)',
    'Workload Watch ($297/mo)',
  ] as const,
} as const;

const EMAIL_REGEX = new RegExp(LEAD_SCHEMA_CONSTRAINTS.emailPattern);

export interface LeadInput {
  email: string;
  source: LeadSource;
  tier?: LeadTier;
  honeypot?: string;
}

export interface ValidatedLeadPayload {
  email: string;
  source: LeadSource;
  tier?: LeadTier;
}

export type LeadValidationResult =
  | { status: 'honeypot' }
  | { status: 'invalid'; error: string }
  | { status: 'valid'; payload: ValidatedLeadPayload };

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isHoneypotTriggered(honeypotValue: string | undefined): boolean {
  return typeof honeypotValue === 'string' && honeypotValue.trim().length > 0;
}

export function validateLeadInput(input: LeadInput): LeadValidationResult {
  if (isHoneypotTriggered(input.honeypot)) {
    return { status: 'honeypot' };
  }

  const email = normalizeEmail(input.email);

  if (!email) {
    return {
      status: 'invalid',
      error: 'Enter your work email so we can reserve your Snapshot slot.',
    };
  }

  if (email.length > LEAD_SCHEMA_CONSTRAINTS.emailMaxLength || !EMAIL_REGEX.test(email)) {
    return {
      status: 'invalid',
      error: 'Enter a valid email address (for example, you@yourshop.com).',
    };
  }

  if (!LEAD_SCHEMA_CONSTRAINTS.allowedSources.includes(input.source)) {
    return {
      status: 'invalid',
      error: 'Invalid signup source.',
    };
  }

  if (input.tier !== undefined && !LEAD_SCHEMA_CONSTRAINTS.allowedTiers.includes(input.tier)) {
    return {
      status: 'invalid',
      error: 'Invalid pricing tier selection.',
    };
  }

  const payload: ValidatedLeadPayload = {
    email,
    source: input.source,
    ...(input.tier ? { tier: input.tier } : {}),
  };

  return { status: 'valid', payload };
}
