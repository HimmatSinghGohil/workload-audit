import test from 'node:test';
import assert from 'node:assert/strict';
import { LAUNCH_KIT_POSTS, WELCOME_EMAILS, CHECKLIST_ITEMS } from '../data/hqContent.ts';
import {
  computeDailyCounts,
  computeLaunchVerdict,
  countWords,
  formatWelcomeEmailForCopy,
  LINK_PLACEHOLDER,
  replaceLiveUrl,
  sanitizeLiveUrl,
  sanitizeVisitorsInput,
  VERDICT_COPY,
} from './hqMetrics.ts';

test('replaceLiveUrl replaces every [YOUR LINK] occurrence and preserves placeholder when empty', () => {
  const sample = `Check it out: ${LINK_PLACEHOLDER} (mirror: ${LINK_PLACEHOLDER})`;
  assert.equal(replaceLiveUrl(sample, ''), sample);
  assert.equal(replaceLiveUrl(sample, '   '), sample);
  assert.equal(
    replaceLiveUrl(sample, ' https://workloadaudit.com '),
    'Check it out: https://workloadaudit.com (mirror: https://workloadaudit.com)',
  );
});

test('all 4 Launch Kit posts contain [YOUR LINK] and substitute cleanly', () => {
  assert.equal(LAUNCH_KIT_POSTS.length, 4);
  for (const post of LAUNCH_KIT_POSTS) {
    assert.ok(post.body.includes(LINK_PLACEHOLDER), `Missing placeholder in ${post.id}`);
    const rendered = replaceLiveUrl(post.body, 'https://example.com/audit');
    assert.ok(!rendered.includes(LINK_PLACEHOLDER));
    assert.ok(rendered.includes('https://example.com/audit'));
  }
});

test('all 3 Welcome Emails meet word count (100-200) and subject length (6-8 words) rules', () => {
  assert.equal(WELCOME_EMAILS.length, 3);
  for (const email of WELCOME_EMAILS) {
    assert.equal(email.subjectOptions.length, 2);
    for (const subject of email.subjectOptions) {
      const subjectWords = countWords(subject);
      assert.ok(
        subjectWords >= 6 && subjectWords <= 8,
        `Subject "${subject}" in ${email.id} has ${subjectWords} words (expected 6-8)`,
      );
    }
    const bodyWords = countWords(email.body);
    assert.ok(
      bodyWords >= 100 && bodyWords <= 200,
      `Email ${email.id} body has ${bodyWords} words (expected 100-200)`,
    );
    assert.doesNotMatch(email.body, /saw you visited|noticed you clicked/i);
    const copied = formatWelcomeEmailForCopy(email.subjectOptions, email.body);
    assert.ok(copied.includes(`Subject A: ${email.subjectOptions[0]}`));
    assert.ok(copied.includes(`Subject B: ${email.subjectOptions[1]}`));
  }
});

test('checklist has all 7 required launch milestones', () => {
  assert.equal(CHECKLIST_ITEMS.length, 7);
});

test('computeDailyCounts buckets leads into local days ending on referenceDate', () => {
  const ref = new Date(2026, 11, 10, 15, 0, 0); // Dec 10, 2026 local
  const leads = [
    { timestampMs: new Date(2026, 11, 10, 9, 0, 0).getTime() },
    { timestampMs: new Date(2026, 11, 10, 11, 30, 0).getTime() },
    { timestampMs: new Date(2026, 11, 9, 18, 0, 0).getTime() },
    { timestampMs: new Date(2026, 11, 4, 10, 0, 0).getTime() },
    { timestampMs: null },
  ];

  const buckets = computeDailyCounts(leads, ref, 7);
  assert.equal(buckets.length, 7);
  assert.equal(buckets[6].label, 'Today');
  assert.equal(buckets[6].count, 2);
  assert.equal(buckets[5].count, 1);
  assert.equal(buckets[0].count, 1);
  assert.equal(buckets[1].count, 0);
});

test('computeLaunchVerdict returns exact threshold copy for empty, <3%, 3-9%, and >=10%', () => {
  assert.equal(computeLaunchVerdict(5, 0).band, 'empty');
  assert.equal(computeLaunchVerdict(5, 0).conversionRatePct, null);

  const drop = computeLaunchVerdict(2, 100);
  assert.equal(drop.band, 'drop');
  assert.equal(drop.conversionRatePct, 2);
  assert.equal(drop.verdictText, VERDICT_COPY.drop);

  const boundaryLowPulse = computeLaunchVerdict(3, 100);
  assert.equal(boundaryLowPulse.band, 'pulse');
  assert.equal(boundaryLowPulse.conversionRatePct, 3);
  assert.equal(boundaryLowPulse.verdictText, VERDICT_COPY.pulse);

  const highPulse = computeLaunchVerdict(9, 100);
  assert.equal(highPulse.band, 'pulse');
  assert.equal(highPulse.verdictText, VERDICT_COPY.pulse);

  const strong = computeLaunchVerdict(10, 100);
  assert.equal(strong.band, 'strong');
  assert.equal(strong.conversionRatePct, 10);
  assert.equal(strong.verdictText, VERDICT_COPY.strong);
});

test('input sanitizers enforce blueprint bounds', () => {
  assert.equal(sanitizeLiveUrl(`  ${'a'.repeat(400)}  `).length, 300);
  assert.equal(sanitizeVisitorsInput(''), 0);
  assert.equal(sanitizeVisitorsInput('1,250 visits'), 1250);
  assert.equal(sanitizeVisitorsInput('999999999'), 10_000_000);
});
