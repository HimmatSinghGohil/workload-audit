import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

export type AnalyticsEventName =
  | 'signup'
  | 'hero_feature_used'
  | 'pricing_viewed'
  | 'checkout_clicked';

export async function trackAnalyticsEvent(
  eventName: AnalyticsEventName,
  path: string,
  options: { tier?: string; userId?: string } = {},
): Promise<void> {
  const safePath = (path || '/').slice(0, 120);
  const record: Record<string, unknown> = {
    eventName,
    path: safePath,
    timestamp: serverTimestamp(),
  };

  if (options.tier) {
    record.tier = options.tier.slice(0, 64);
  }
  if (options.userId) {
    record.userId = options.userId.slice(0, 128);
  }

  try {
    await addDoc(collection(db, 'analytics_events'), record);
  } catch {
    // Non-blocking analytics: never disrupt user flows on telemetry errors
  }
}
