import { AppState, Member, SkillOffer, TimeSlot } from '../types';

export const STORAGE_KEY = 'skillswap_app_v1';

function createMonogramAvatar(initials: string, bgHex: string, accentHex: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="${bgHex}"/><circle cx="48" cy="48" r="42" fill="none" stroke="${accentHex}" stroke-width="2" stroke-opacity="0.35"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="32" font-weight="600" letter-spacing="1">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEMO_MEMBERS: Member[] = [
  {
    id: 'mem-aditi',
    name: 'Adarsh Sharma',
    role: 'UI/UX Designer',
    department: 'Design & Visual Systems',
    bio: 'Final-year design student specializing in design systems, Figma prototyping, and editorial typography.',
    avatarUrl: createMonogramAvatar('AS', '#172554', '#818CF8'),
  },
  {
    id: 'mem-rahul',
    name: 'Rahul Verma',
    role: 'Web Developer',
    department: 'Computer Science & Engineering',
    bio: 'Full-stack React and TypeScript builder helping peers ship clean frontends and ace technical interviews.',
    avatarUrl: createMonogramAvatar('RV', '#312E81', '#A5B4FC'),
  },
  {
    id: 'mem-priya',
    name: 'Priya Mehta',
    role: 'Data Analyst',
    department: 'Applied Statistics & Analytics',
    bio: 'Data analytics fellow passionate about SQL, Python automation, and clear analytical storytelling.',
    avatarUrl: createMonogramAvatar('PM', '#0F766E', '#5EEAD4'),
  },
  {
    id: 'mem-arjun',
    name: 'Arjun Singh',
    role: 'Music Producer',
    department: 'Audio Production & Media Arts',
    bio: 'Electronic music producer and photographer teaching beat arrangement, vocal mixing, and lighting.',
    avatarUrl: createMonogramAvatar('AR', '#1E293B', '#94A3B8'),
  },
];

function formatLocalDate(dateObj: Date): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatLocalTime(dateObj: Date): string {
  const h = String(dateObj.getHours()).padStart(2, '0');
  const min = String(dateObj.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

function futureSlotFromMinutes(baseMs: number, offsetMinutes: number): { date: string; startTime: string } {
  const target = new Date(baseMs + offsetMinutes * 60_000);
  const mins = target.getMinutes();
  const rounded = Math.ceil(mins / 5) * 5;
  target.setMinutes(rounded, 0, 0);
  return {
    date: formatLocalDate(target),
    startTime: formatLocalTime(target),
  };
}

function futureSlotOnDayOffset(baseDate: Date, dayOffset: number, hour: number, minute: number): { date: string; startTime: string } {
  const target = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + dayOffset, hour, minute, 0, 0);
  return {
    date: formatLocalDate(target),
    startTime: formatLocalTime(target),
  };
}

export function createInitialDemoState(): AppState {
  const now = new Date();
  const nowMs = now.getTime();
  const createdAt = now.toISOString();

  const rawOffers: Array<
    Omit<SkillOffer, 'averageRating' | 'ratingCount' | 'isArchived' | 'createdAt'>
  > = [
    {
      id: 'offer-figma-systems',
      title: 'Design Systems & Auto-Layout in Figma',
      description:
        'Learn how to structure scalable component libraries, token variables, and responsive auto-layout frames ready for engineering handoff.',
      mentorId: 'mem-aditi',
      category: 'UI/UX Design',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      baseRatingSum: 24.5,
      baseRatingCount: 5,
    },
    {
      id: 'offer-wireframing',
      title: 'Rapid Wireframing & User Flows',
      description:
        'Turn rough product ideas into clean low-fidelity wireframes and clear user journeys in under 30 minutes.',
      mentorId: 'mem-aditi',
      category: 'UI/UX Design',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      baseRatingSum: 18.8,
      baseRatingCount: 4,
    },
    {
      id: 'offer-brand-typography',
      title: 'Brand Identity & Editorial Typography',
      description:
        'Hands-on critique of font pairings, grid proportions, and visual hierarchy for posters, portfolios, and student startups.',
      mentorId: 'mem-aditi',
      category: 'Graphic Design',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      baseRatingSum: 14.4,
      baseRatingCount: 3,
    },
    {
      id: 'offer-creator-marketing',
      title: 'Creator Growth & Content Marketing Strategy',
      description:
        'Build a repeatable weekly distribution system for technical blogs, design showcases, and student project launches.',
      mentorId: 'mem-aditi',
      category: 'Marketing',
      level: 'Intermediate',
      duration: 30,
      creditCost: 2,
      baseRatingSum: 13.8,
      baseRatingCount: 3,
    },
    {
      id: 'offer-react-ts',
      title: 'Modern React & TypeScript Patterns',
      description:
        'Master custom hooks, reducer architecture, strict type modeling, and clean state separation for production web apps.',
      mentorId: 'mem-rahul',
      category: 'Web Development',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      baseRatingSum: 29.4,
      baseRatingCount: 6,
    },
    {
      id: 'offer-tailwind-grids',
      title: 'Tailwind CSS Architecture & Responsive Grids',
      description:
        'Design crisp SaaS dashboards and fluid multi-column layouts using utility-first CSS without cluttered markup.',
      mentorId: 'mem-rahul',
      category: 'Web Development',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      baseRatingSum: 18.4,
      baseRatingCount: 4,
    },
    {
      id: 'offer-dsa-algorithms',
      title: 'Data Structures & Algorithmic Thinking',
      description:
        'Deep dive into recursion, dynamic programming, and graph traversal patterns with live problem breakdowns.',
      mentorId: 'mem-rahul',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      baseRatingSum: 24.0,
      baseRatingCount: 5,
    },
    {
      id: 'offer-interview-comm',
      title: 'Technical Interview & System Design Prep',
      description:
        'Practice articulating architectural trade-offs clearly under pressure with structured feedback on communication.',
      mentorId: 'mem-rahul',
      category: 'Communication',
      level: 'Intermediate',
      duration: 30,
      creditCost: 3,
      baseRatingSum: 19.2,
      baseRatingCount: 4,
    },
    {
      id: 'offer-sql-analytics',
      title: 'SQL Query Optimization & Analytics',
      description:
        'Write readable CTEs, window functions, and fast analytical queries to uncover product metrics from raw tables.',
      mentorId: 'mem-priya',
      category: 'Data Science',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      baseRatingSum: 23.5,
      baseRatingCount: 5,
    },
    {
      id: 'offer-pandas-eda',
      title: 'Exploratory Data Analysis with Python & Pandas',
      description:
        'Clean messy CSV datasets, handle missing distributions, and generate insightful summary metrics in notebooks.',
      mentorId: 'mem-priya',
      category: 'Data Science',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      baseRatingSum: 18.0,
      baseRatingCount: 4,
    },
    {
      id: 'offer-python-automation',
      title: 'Python Automation & Scripting Fundamentals',
      description:
        'Automate repetitive file sorting, report parsing, and batch processing workflows using clean standard-library scripts.',
      mentorId: 'mem-priya',
      category: 'Programming',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      baseRatingSum: 14.1,
      baseRatingCount: 3,
    },
    {
      id: 'offer-french-basics',
      title: 'Conversational French for Campus & Travel',
      description:
        'Interactive pronunciation drills and practical everyday dialogue for beginners preparing for exchange semesters.',
      mentorId: 'mem-priya',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      baseRatingSum: 19.6,
      baseRatingCount: 4,
    },
    {
      id: 'offer-ableton-beats',
      title: 'Ableton Live Beatmaking & Arrangement',
      description:
        'Build drum grooves, layer chord progressions, and structure full electronic or lo-fi tracks from scratch.',
      mentorId: 'mem-arjun',
      category: 'Music',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      baseRatingSum: 24.5,
      baseRatingCount: 5,
    },
    {
      id: 'offer-vocal-mixing',
      title: 'Vocal Mixing, EQ & Compression Essentials',
      description:
        'Bring clarity and presence to vocal recordings using subtractive EQ, parallel compression, and subtle spatial effects.',
      mentorId: 'mem-arjun',
      category: 'Music',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      baseRatingSum: 19.0,
      baseRatingCount: 4,
    },
    {
      id: 'offer-portrait-photo',
      title: 'Portrait Lighting & Street Photography',
      description:
        'Master natural window light, framing geometry, and color grading presets for expressive student portraits.',
      mentorId: 'mem-arjun',
      category: 'Photography',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      baseRatingSum: 14.4,
      baseRatingCount: 3,
    },
  ];

  const offers: SkillOffer[] = rawOffers.map((o) => ({
    ...o,
    averageRating: Number((o.baseRatingSum / o.baseRatingCount).toFixed(1)),
    ratingCount: o.baseRatingCount,
    isArchived: false,
    createdAt,
  }));

  const slots: TimeSlot[] = [];

  const addSlots = (offerId: string, definitions: Array<{ date: string; startTime: string }>) => {
    definitions.forEach((def, idx) => {
      slots.push({
        id: `slot-${offerId}-${idx + 1}`,
        offerId,
        date: def.date,
        startTime: def.startTime,
        isBooked: false,
      });
    });
  };

  addSlots('offer-figma-systems', [
    futureSlotFromMinutes(nowMs, 55),
    futureSlotOnDayOffset(now, 1, 10, 0),
    futureSlotOnDayOffset(now, 2, 15, 30),
  ]);
  addSlots('offer-wireframing', [
    futureSlotFromMinutes(nowMs, 180),
    futureSlotOnDayOffset(now, 1, 14, 0),
    futureSlotOnDayOffset(now, 3, 11, 0),
  ]);
  addSlots('offer-brand-typography', [
    futureSlotOnDayOffset(now, 1, 16, 0),
    futureSlotOnDayOffset(now, 3, 17, 0),
  ]);
  addSlots('offer-creator-marketing', [
    futureSlotOnDayOffset(now, 2, 11, 30),
    futureSlotOnDayOffset(now, 4, 15, 0),
  ]);
  addSlots('offer-react-ts', [
    futureSlotFromMinutes(nowMs, 50),
    futureSlotOnDayOffset(now, 1, 11, 0),
    futureSlotOnDayOffset(now, 2, 16, 30),
  ]);
  addSlots('offer-tailwind-grids', [
    futureSlotFromMinutes(nowMs, 210),
    futureSlotOnDayOffset(now, 2, 10, 30),
  ]);
  addSlots('offer-dsa-algorithms', [
    futureSlotFromMinutes(nowMs, 75),
    futureSlotOnDayOffset(now, 2, 18, 0),
    futureSlotOnDayOffset(now, 4, 17, 30),
  ]);
  addSlots('offer-sql-analytics', [
    futureSlotFromMinutes(nowMs, 65),
    futureSlotOnDayOffset(now, 1, 13, 0),
    futureSlotOnDayOffset(now, 3, 10, 0),
  ]);
  addSlots('offer-pandas-eda', [
    futureSlotOnDayOffset(now, 1, 17, 0),
    futureSlotOnDayOffset(now, 3, 14, 30),
  ]);
  addSlots('offer-python-automation', [
    futureSlotFromMinutes(nowMs, 240),
    futureSlotOnDayOffset(now, 2, 12, 0),
  ]);
  addSlots('offer-french-basics', [
    futureSlotOnDayOffset(now, 1, 9, 30),
    futureSlotOnDayOffset(now, 2, 19, 0),
    futureSlotOnDayOffset(now, 4, 10, 0),
  ]);
  addSlots('offer-ableton-beats', [
    futureSlotFromMinutes(nowMs, 70),
    futureSlotOnDayOffset(now, 1, 18, 30),
    futureSlotOnDayOffset(now, 3, 16, 0),
  ]);
  addSlots('offer-vocal-mixing', [
    futureSlotOnDayOffset(now, 2, 14, 0),
    futureSlotOnDayOffset(now, 4, 18, 0),
  ]);
  addSlots('offer-portrait-photo', [
    futureSlotOnDayOffset(now, 1, 16, 30),
    futureSlotOnDayOffset(now, 5, 11, 0),
  ]);

  return {
    version: STORAGE_KEY,
    currentMemberId: 'mem-aditi',
    members: DEMO_MEMBERS,
    offers,
    slots,
    bookings: [],
    transactions: [],
    ratings: [],
    notifications: [
      {
        id: 'notif-welcome-aditi',
        memberId: 'mem-aditi',
        title: 'Welcome to SkillSwap',
        message: 'You have 10 starting time credits ready to spend in the marketplace.',
        createdAt,
        read: false,
        targetRoute: '/marketplace',
      },
      {
        id: 'notif-welcome-rahul',
        memberId: 'mem-rahul',
        title: 'Welcome to SkillSwap',
        message: 'You have 10 starting time credits ready to spend in the marketplace.',
        createdAt,
        read: false,
        targetRoute: '/marketplace',
      },
      {
        id: 'notif-welcome-priya',
        memberId: 'mem-priya',
        title: 'Welcome to SkillSwap',
        message: 'You have 10 starting time credits ready to spend in the marketplace.',
        createdAt,
        read: false,
        targetRoute: '/marketplace',
      },
      {
        id: 'notif-welcome-arjun',
        memberId: 'mem-arjun',
        title: 'Welcome to SkillSwap',
        message: 'You have 10 starting time credits ready to spend in the marketplace.',
        createdAt,
        read: false,
        targetRoute: '/marketplace',
      },
    ],
    timeOffsetMinutes: 0,
  };
}
