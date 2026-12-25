export interface LaunchKitPost {
  id: 'post1' | 'post2' | 'post3' | 'dm';
  caption: string;
  body: string;
}

export interface WelcomeEmail {
  id: 'instant' | 'day2' | 'day5';
  caption: string;
  subjectOptions: [string, string];
  body: string;
}

export type ChecklistKey =
  | 'pageLive'
  | 'channel1'
  | 'channel2'
  | 'channel3'
  | 'dmsSent'
  | 'hundredVisitors'
  | 'readVerdict';

export interface ChecklistItemDefinition {
  key: ChecklistKey;
  label: string;
}

export type ChecklistState = Record<ChecklistKey, boolean>;

export const DEFAULT_CHECKLIST: ChecklistState = {
  pageLive: false,
  channel1: false,
  channel2: false,
  channel3: false,
  dmsSent: false,
  hundredVisitors: false,
  readVerdict: false,
};

export const CHECKLIST_ITEMS: ChecklistItemDefinition[] = [
  { key: 'pageLive', label: 'Page live' },
  { key: 'channel1', label: 'Shared to channel 1 (r/HVAC)' },
  { key: 'channel2', label: 'Shared to channel 2 (HVAC Facebook group)' },
  { key: 'channel3', label: 'Shared to channel 3 (LinkedIn)' },
  { key: 'dmsSent', label: 'DMs sent to owners with open dispatcher listings' },
  { key: 'hundredVisitors', label: '100 visitors' },
  { key: 'readVerdict', label: 'Read the verdict' },
];

export const LAUNCH_KIT_POSTS: LaunchKitPost[] = [
  {
    id: 'post1',
    caption: 'POST 1 — R/HVAC (OR R/HVACPEOPLE)',
    body: `Owners: before you post the dispatcher job, do you actually know where the office hours go?

I've been researching this for a few months and keep seeing the same thread: owner is drowning in calls and follow-ups, posts a $50K+ dispatcher role, and never measures whether the hours are a staffing problem or a settings problem. Meanwhile ServiceTitan opened AI voice agents to everyone, and AI phone minutes are down to about $0.08 — a lot of shops are paying for automation they've never turned on.

I'm building a five-day workload audit that ends in a one-page verdict: hire, hire part-time, or don't hire — with the math shown. I put together a page for it and I'd genuinely rather hear "this is wrong because..." from people who run shops than launch something useless. What would make you trust (or ignore) a verdict like this? [YOUR LINK]`,
  },
  {
    id: 'post2',
    caption: 'POST 2 — HVAC BUSINESS FACEBOOK GROUP',
    body: `Question for owners who've hired a dispatcher or CSR in the last couple years: did you measure the office workload first, or did you just know you were buried?

I've been talking to owners about this and most say the second one. The hire costs $45K–$76K loaded, and a chunk of the hours usually turn out to be missed calls and invoice-chasing that software they already pay for can handle. I'm building a five-day audit that gives a straight hire-or-don't verdict, and I put together a page for it. Honest feedback welcome — especially if you think an outside verdict on your own office is a bad idea. [YOUR LINK]`,
  },
  {
    id: 'post3',
    caption: 'POST 3 — LINKEDIN',
    body: `Every week, hundreds of HVAC owners post dispatcher jobs at $47K–$54K. Almost none have measured where the office hours actually go first.

That matters more in 2026 than it did two years ago: AI phone agents now cost around $0.08/min and ServiceTitan ships one to every customer — so some of those hires are solving a settings problem with payroll, and some "just automate it" advice is wrong too. I'm building a five-day workload audit that ends in a one-page verdict: hire, hire part-time, or don't. I put together a page for it and I'm looking for HVAC owners and the bookkeepers/consultants who advise them to poke holes in it. [YOUR LINK]`,
  },
  {
    id: 'dm',
    caption: 'DM — OWNER WITH A LIVE DISPATCHER / CSR JOB POSTING',
    body: `Saw your dispatcher posting — I'm building a five-day workload audit that tells HVAC owners whether to make that hire or switch on automation they're already paying for, and I'm looking for owners to pressure-test it before it launches. If it's useful, the page is here and founding owners get a free 20-minute workload snapshot: [YOUR LINK]`,
  },
];

export const WELCOME_EMAILS: WelcomeEmail[] = [
  {
    id: 'instant',
    caption: 'EMAIL 1 — SEND IMMEDIATELY AFTER SIGNUP',
    subjectOptions: [
      'You are on the Workload Audit list',
      'Your free 20-minute workload snapshot details',
    ],
    body: `Thanks for leaving your email for Workload Audit.

Here is exactly what happens next. I am finalizing the five-day workload log and software-stack check with a small group of independent HVAC owners before opening full $750 audits. Because you signed up now, you are in line for a free 20-minute workload snapshot once spots open.

There is nothing you need to download or connect today. In a couple of days, I will send a short note on what shows up in real shop office logs, and on day five I will share the exact schedule for the first founding snapshots.

If you currently have a dispatcher or CSR job posting open—or you are trying to decide whether to post one before peak season—hit reply and tell me how many trucks you run. That one detail helps me prioritize the snapshot template for shops your size.

— Workload Audit`,
  },
  {
    id: 'day2',
    caption: 'EMAIL 2 — SEND ON DAY 2',
    subjectOptions: [
      'Why dispatcher hires rarely fix 10pm callbacks',
      'A staffing problem versus a settings problem',
    ],
    body: `Most HVAC owners who post a $50K dispatcher role did not run a time study first. They posted it because the phone hit 100 calls during a hot week, callbacks spilled past 9pm, and invoices sat unsent on Sunday night.

When you log five normal weekdays in a 5-to-20-truck shop, a clear pattern shows up. A large share of the chaos is not complex dispatch judgment—it is repeat calls asking for ETAs, manual appointment confirmations, and chasing unpaid maintenance invoices. Many shops already pay for field-service software with automation features that were never switched on, while AI phone minutes now cost around $0.08 compared to $0.65 to $1.20 for an answering service.

Sometimes you truly need a full-time dispatcher. Sometimes you need three hours of software setup instead of $60,000 in payroll.

If you are weighing that call right now, reply and tell me your situation—how many techs you run and what is piling up most in the office.

— Workload Audit`,
  },
  {
    id: 'day5',
    caption: 'EMAIL 3 — SEND ON DAY 5',
    subjectOptions: [
      'Will this just tell you to automate?',
      'How the five-day verdict stays completely neutral',
    ],
    body: `The most common question I hear from HVAC owners is fair: "Is this just going to end up telling me to buy more software?"

No. Workload Audit charges a flat fee and takes zero commissions, affiliate cuts, or referral fees from ServiceTitan, Housecall Pro, Jobber, or any AI voice vendor. We do not sell software seats, and we do not push monthly retainers. That means "hire the full-time dispatcher," "hire part-time help," and "change nothing" are all completely valid verdicts—and you see the exact hours and payroll math behind whichever call we make.

Next week I am booking the first batch of free 20-minute workload snapshots for founding owners so you can see how the five-day log works on your own office numbers before committing to anything.

If you want one of those first snapshot slots, reply with "SNAPSHOT" and the software your office runs today, and I will send over two times that work.

— Workload Audit`,
  },
];
