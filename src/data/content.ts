export const ASSETS = {
  heroImage: '/src/assets/images/hero_dispatcher_desk_1796902770643.jpg',
  logoImage: '/src/assets/images/workload_audit_logo_1796902770873.jpg',
} as const;

export const NAV_COPY = {
  wordmark: 'Workload Audit',
  links: [
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Sample verdict', href: '#sample-verdict' },
    { label: 'Pricing', href: '#pricing' },
  ],
  ctaLabel: 'Get my free Workload Snapshot',
} as const;

export const EMAIL_CAPTURE_COPY = {
  ctaLabel: 'Get my free Workload Snapshot',
  placeholder: 'you@yourshop.com',
  privacyNote: 'No spam, no list-selling. One email when your Snapshot slot opens.',
  successMessage:
    "You're on the founding list. Within a day we'll email you 3 quick questions about your shop — tech count, software, and your busiest week — so your free Workload Snapshot is ready to run the day audits open.",
} as const;

export const HERO_COPY = {
  headline: 'Hire a dispatcher — or turn on software you already own?',
  subheadline:
    'A five-day workload audit for HVAC shops with 5–20 techs. Get a flat-price verdict before you add $50K to payroll.',
  credibilityLine:
    'A dispatcher runs $45K–$76K a year. An AI phone agent runs $0.08 a minute. Most owners pick on gut feel.',
  imageAlt:
    'Overhead view of a galvanized-steel HVAC office desk with paper job tickets and a dispatcher headset on the left, and a laptop showing a one-page Workload Audit verdict report with a navy pen on the right.',
} as const;

export const PROBLEM_COPY = {
  headline: "You're buried. That doesn't mean you need a hire.",
  pains: [
    "It's 10pm and you're still returning the calls your office couldn't get to. One shop went from 60 calls a day to 297 in a single heatwave Monday — and turned most of them away.",
    'You staff for July and eat the payroll in October. Seasonal swings make a full-time hire a year-round bet on a four-month problem.',
    "Good dispatchers cost $45K–$76K loaded, they're hard to find, and independent-shop turnover runs 25–35%. The hire can fail even when it was the right call.",
    "Your ServiceTitan or Housecall Pro bill already includes automation you've never turned on. Nobody at the software company is going to tell you to use it instead of upgrading.",
  ],
} as const;

export const HOW_IT_WORKS_COPY = {
  headline: 'Five days of data. One page. One answer.',
  steps: [
    {
      number: '01',
      title: 'Log one real week.',
      body: 'A 3-minute daily check-in plus a CSV export from ServiceTitan, Housecall Pro, or Jobber. No new software, no ride-alongs.',
    },
    {
      number: '02',
      title: 'We map the hours.',
      body: 'Every office task — dispatch, phones, invoicing, follow-up — gets sorted, timed, and priced against what a hire or a tool would cost.',
    },
    {
      number: '03',
      title: 'Get the verdict.',
      body: "One page: hire, hire part-time, or don't hire. Plus a ranked automation plan with real prices and a 90-day roadmap.",
    },
  ],
} as const;

export const SAMPLE_VERDICT_COPY = {
  headline: 'What the verdict looks like.',
  intro:
    'This is a sample verdict for a 12-tech shop that was about to post a $56K dispatcher job.',
  leftCard: {
    label: 'What one week looked like',
    shopLabel: 'Shop',
    shopValue: '12 techs, 1 dispatcher, owner covers phones after 5pm',
    softwareLabel: 'Software',
    softwareValue:
      'ServiceTitan Core — AI Virtual Agent: OFF · booking confirmations: OFF · invoice reminders: OFF',
    logLabel: 'Five-day log',
    logItems: [
      '212 inbound calls — 41 missed or after-hours',
      'Dispatch board: 9.5 hrs',
      'Phones and rescheduling: 11 hrs',
      'Invoicing and chasing payments: 5.5 hrs',
      'Review requests and follow-up texts: 3.5 hrs',
    ],
    totalLabel: 'Total office hours found:',
    totalHighlight: '29.5 hrs/week',
    totalSuffix: "(11 of them the owner's)",
  },
  rightCard: {
    label: 'The verdict',
    verdictStampLead: "VERDICT: DON'T HIRE FULL-TIME.",
    verdictStampRest: 'Add a part-time CSR (20 hrs/wk) for peak season. Re-check in 90 days.',
    whyLabel: 'Why:',
    whyBody:
      '13 of your 29.5 weekly office hours sit inside features your ServiceTitan plan already includes.',
    planLabel: 'Ranked plan:',
    planItems: [
      'Turn on AI Virtual Agent for overflow and after-hours calls — est. $160/mo at $0.08/min → recovers ~6 hrs/wk (your 41 missed calls).',
      'Enable automated booking confirmations and reminders — included in your plan → recovers ~3 hrs/wk.',
      'Set invoice reminders at 7/14/30 days — included in your plan → recovers ~4 hrs/wk of payment chasing.',
    ],
    mathLabel: 'The math:',
    mathBody:
      'Full-time dispatcher ≈ $4,800/mo loaded, year-round. This plan ≈ $160/mo plus a part-time CSR ≈ $1,900/mo, June–September only.',
    roadmapLabel: '90-day roadmap:',
    roadmapBody:
      'Weeks 1–2: turn on the three features above. Weeks 3–6: hire part-time for peak. Day 90: re-run the five-day log and re-decide with real numbers.',
  },
  postVerdictPrompt:
    'Get the same math on your own shop. Founding owners get a free 20-minute Workload Snapshot when audits open.',
} as const;

export type BenefitIconKey =
  | 'gauge'
  | 'calculator'
  | 'plug'
  | 'handshake'
  | 'clock'
  | 'thermometer';

export interface BenefitItem {
  title: string;
  body: string;
  icon: BenefitIconKey;
}

export const BENEFITS_COPY: {
  headline: string;
  items: BenefitItem[];
} = {
  headline: 'Built for owners staring at a payroll decision.',
  items: [
    {
      title: 'A verdict, not a dashboard.',
      body: "One page that says hire, don't hire, or part-time — something you can act on Monday.",
      icon: 'gauge',
    },
    {
      title: 'Numbers you can defend.',
      body: 'Every assumption shown: loaded salary vs. tool prices vs. hours recovered.',
      icon: 'calculator',
    },
    {
      title: 'Works with what you run.',
      body: 'Built around ServiceTitan, Housecall Pro, and Jobber exports — nothing to rip out.',
      icon: 'plug',
    },
    {
      title: 'Nothing to sell you after.',
      body: 'Flat fee, no vendor commissions, and the verdict can be "change nothing."',
      icon: 'handshake',
    },
    {
      title: 'Three minutes a day.',
      body: 'A short daily check-in, not a time-and-motion study on your office.',
      icon: 'clock',
    },
    {
      title: 'Seasonal math built in.',
      body: 'The verdict separates a July problem from a year-round problem before you commit payroll.',
      icon: 'thermometer',
    },
  ],
};

export interface PricingTier {
  id: 'snapshot' | 'audit' | 'watch';
  name: string;
  price: string;
  bestFor: string;
  features: string[];
  buttonLabel: string;
  recommended: boolean;
}

export const PRICING_COPY: {
  headline: string;
  recommendedLabel: string;
  tiers: PricingTier[];
} = {
  headline: 'Pick your answer. Every button below reserves your spot — pay nothing today.',
  recommendedLabel: 'Recommended',
  tiers: [
    {
      id: 'snapshot',
      name: 'Workload Snapshot',
      price: 'Free',
      bestFor: 'Best for: owners not yet sure the full audit is worth it.',
      features: [
        '20-minute review of one week of call and booking numbers',
        'One quick-win recommendation',
        'No software access needed',
      ],
      buttonLabel: 'Reserve my free Snapshot',
      recommended: false,
    },
    {
      id: 'audit',
      name: 'Five-Day Workload Audit',
      price: '$750',
      bestFor: 'Best for: owners with a dispatcher or office-admin job draft open right now.',
      features: [
        'Full five-day log, up to 50 office tasks mapped and priced',
        "One-page verdict: hire, hire part-time, or don't hire",
        'Ranked automation plan with real tool prices + 90-day roadmap',
        '45-minute walkthrough call',
      ],
      buttonLabel: 'Reserve my audit spot',
      recommended: true,
    },
    {
      id: 'watch',
      name: 'Workload Watch',
      price: '$297/mo',
      bestFor: 'Best for: shops with big seasonal swings that want the verdict re-checked all year.',
      features: [
        'Everything in the Five-Day Audit',
        'Monthly workload-vs-capacity report',
        'Seasonal comparisons and a quarterly verdict refresh',
        'Priority email support',
      ],
      buttonLabel: 'Reserve my Watch spot',
      recommended: false,
    },
  ],
};

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_COPY: {
  headline: string;
  items: FaqItem[];
} = {
  headline: 'Questions owners ask first.',
  items: [
    {
      question: 'Is this available yet?',
      answer:
        'Yes — the free Workload Snapshot and five-day audit workspace are live now. Sign in with Google from the buttons above to log five days of office workload and get your Hire-or-Automate Verdict immediately. Guided $750 audits and monthly Workload Watch checkout are coming soon — reserve your spot and pay nothing today.',
    },
    {
      question: 'Why pay $750 when consultants offer free business health checks?',
      answer:
        "Free checks exist to convert you into monthly coaching or an unpriced retainer. You're paying for a fixed-price answer from someone with no reason to upsell you — including an answer that says buy nothing.",
    },
    {
      question: 'Will this just tell me to buy more software?',
      answer:
        'No. We take no commissions from any tool vendor, and most of the automation plan is usually features already included in the plan you pay for today.',
    },
    {
      question: "I don't have time for a five-day audit.",
      answer:
        "It's a 3-minute check-in each day plus one CSV export. If you have time to write a job posting, you have time for this.",
    },
    {
      question: 'What about my customer data?',
      answer:
        'We work from exports you control, we never touch customer records beyond task and call counts, and your data is deleted after your report is delivered.',
    },
    {
      question: "What if I've already decided to hire?",
      answer:
        "Then the audit de-risks it — it tells you full-time vs. part-time, what the role should actually cover, and which tasks to automate so your new hire doesn't drown in busywork too.",
    },
  ],
};

export const FINAL_CTA_COPY = {
  headline: 'Five days of your real numbers beat a gut call on $50K of payroll.',
  riskReversal:
    'Founding users get first access when audits open — and the 20-minute Workload Snapshot free, no card, no commitment.',
} as const;
