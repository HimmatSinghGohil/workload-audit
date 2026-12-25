export interface LeadRecord {
  id: string;
  email: string;
  source: string;
  tier?: string;
  timestampMs: number | null;
}

export interface DailySignupBucket {
  dateKey: string;
  label: string;
  count: number;
}

export type VerdictBand = 'empty' | 'strong' | 'pulse' | 'drop';

export interface LaunchVerdictResult {
  band: VerdictBand;
  conversionRatePct: number | null;
  verdictText: string;
}

export const LINK_PLACEHOLDER = '[YOUR LINK]';

export const VERDICT_COPY = {
  strong: 'Real interest. Build the full product.',
  pulse: "There's a pulse but the pitch is off. Change the headline or the offer and share again.",
  drop: "Let this one go and grab the next idea. That's the system working.",
} as const;

export const SOURCE_LABELS: Record<string, string> = {
  hero: 'Hero form',
  sample_verdict: 'Sample verdict',
  final_cta: 'Final CTA',
  pricing_tier: 'Pricing tier',
};

/**
 * Replaces every `[YOUR LINK]` token with the trimmed live URL.
 * Leaves `[YOUR LINK]` untouched when the URL field is empty.
 */
export function replaceLiveUrl(template: string, liveUrl: string): string {
  const cleaned = liveUrl.trim();
  if (!cleaned) return template;
  return template.split(LINK_PLACEHOLDER).join(cleaned);
}

/**
 * Formats a Welcome Email into a clean copy-ready plain-text block including
 * both subject options and the body.
 */
export function formatWelcomeEmailForCopy(
  subjectOptions: [string, string],
  body: string,
): string {
  return `Subject A: ${subjectOptions[0]}\nSubject B: ${subjectOptions[1]}\n\n${body}`;
}

/**
 * Formats a local YYYY-MM-DD key from a Date.
 */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Computes an ordered array of daily signup counts ending on `referenceDate`
 * (oldest to newest, default 7 days).
 */
export function computeDailyCounts(
  leads: Pick<LeadRecord, 'timestampMs'>[],
  referenceDate: Date = new Date(),
  days: number = 7,
): DailySignupBucket[] {
  const counts = new Map<string, number>();
  for (const lead of leads) {
    if (lead.timestampMs === null) continue;
    const key = toLocalDateKey(new Date(lead.timestampMs));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const buckets: DailySignupBucket[] = [];
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - offset);
    const dateKey = toLocalDateKey(d);
    const label =
      offset === 0
        ? 'Today'
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    buckets.push({
      dateKey,
      label,
      count: counts.get(dateKey) ?? 0,
    });
  }

  return buckets;
}

/**
 * Computes conversion rate (`signups / visitors * 100`) and returns the exact
 * launch verdict threshold from the brief:
 * - >= 10%: "Real interest. Build the full product."
 * - 3% to <10%: "There's a pulse but the pitch is off. Change the headline or the offer and share again."
 * - < 3%: "Let this one go and grab the next idea. That's the system working."
 */
export function computeLaunchVerdict(signups: number, visitors: number): LaunchVerdictResult {
  const safeSignups = Number.isFinite(signups) && signups > 0 ? Math.floor(signups) : 0;
  const safeVisitors = Number.isFinite(visitors) && visitors > 0 ? Math.floor(visitors) : 0;

  if (safeVisitors <= 0) {
    return {
      band: 'empty',
      conversionRatePct: null,
      verdictText: '',
    };
  }

  const rate = (safeSignups / safeVisitors) * 100;
  const rounded = Math.round(rate * 10) / 10;

  if (rate >= 10) {
    return {
      band: 'strong',
      conversionRatePct: rounded,
      verdictText: VERDICT_COPY.strong,
    };
  }

  if (rate >= 3) {
    return {
      band: 'pulse',
      conversionRatePct: rounded,
      verdictText: VERDICT_COPY.pulse,
    };
  }

  return {
    band: 'drop',
    conversionRatePct: rounded,
    verdictText: VERDICT_COPY.drop,
  };
}

/**
 * Counts words in plain copy (excluding standalone em-dash signature markers).
 */
export function countWords(text: string): number {
  const tokens = text
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0 && !/^[—–-]+$/.test(token));
  return tokens.length;
}

/**
 * Sanitizes the live URL field to fit Firestore blueprint bounds (`maxLength: 300`).
 */
export function sanitizeLiveUrl(raw: string): string {
  return raw.trim().slice(0, 300);
}

/**
 * Sanitizes approximate visitor count to fit Firestore blueprint bounds (`0..10_000_000`).
 */
export function sanitizeVisitorsInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(parsed, 10_000_000);
}

/**
 * Formats a signup timestamp cleanly for the scoreboard feed.
 */
export function formatLeadTimestamp(timestampMs: number | null): string {
  if (timestampMs === null) return 'Just now';
  return new Date(timestampMs).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
