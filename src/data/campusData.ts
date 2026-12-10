export type PageRoute =
  | 'signin'
  | 'onboarding'
  | 'dashboard'
  | 'messages'
  | 'calendar'
  | 'academics'
  | 'task'
  | 'network'
  | 'member-profile'
  | 'clubs'
  | 'club-detail'
  | 'resources'
  | 'opportunities'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'admin-login'
  | 'admin';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface NotificationItem {
  id: string;
  icon: string;
  iconVariant: 'primary' | 'success';
  title: string;
  meta: string;
  unread: boolean;
  targetRoute: PageRoute;
  memberId?: string;
}

export interface Institution {
  id: string;
  code: string;
  shortName: string;
  fullName: string;
  campus: string;
}

export interface UserProfile {
  id: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  department: string;
  departmentCode: string;
  program: string;
  admissionYear: string;
  currentYear: string;
  semester: string;
  role: 'Student' | 'Faculty' | 'Alumni';
  subtitle: string;
  verified: boolean;
  bio: string;
  skills: string[];
  clubs: string[];
  mutualConnections: number;
  totalConnections: number;
  connectionStatus: 'connect' | 'pending' | 'connected';
  connectionDirection?: 'none' | 'outgoing_pending' | 'incoming_pending' | 'connected';
  projects: Array<{
    title: string;
    tag: string;
    description: string;
  }>;
  onboarded?: boolean;
  institutionId?: string;
}

export interface TimetableSlot {
  id: string;
  time: string;
  code: string;
  title: string;
  meta: string;
  status: 'In progress' | 'Up next' | 'Lab';
}

export interface AssignmentItem {
  id: string;
  title: string;
  course: string;
  dueLabel: string;
  urgency: 'warning' | 'info';
  icon: string;
  hasTaskProgress?: boolean;
}

export interface AnnouncementItem {
  id: string;
  category: string;
  variant: 'soft-blue' | 'tertiary';
  time: string;
  title: string;
  body: string;
  authorUid?: string;
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  instructor: string;
  credits: number;
  semester: string;
  actionLabel: string;
  targetRoute: PageRoute;
}

export interface ChecklistTask {
  id: string;
  label: string;
  done: boolean;
  badge: string;
  badgeVariant: 'success' | 'warning' | 'info';
}

export interface CalendarEvent {
  id: string;
  dayKey: 'mon7' | 'tue8' | 'wed9' | 'thu10' | 'fri11';
  dayNumber: number;
  category: 'Classes' | 'Clubs' | 'Deadlines';
  time: string;
  title: string;
  location?: string;
  ownerUid?: string;
  scope?: 'campus' | 'personal';
}

export interface ClubItem {
  id: string;
  name: string;
  icon: string;
  category?: string;
  meta: string;
  description: string;
  status: 'joined' | 'request' | 'join';
  memberCount: number;
  groupCount: number;
  leadManager: string;
  managerUid?: string;
}

export interface ClubSubGroup {
  id: string;
  initials: string;
  name: string;
  preview: string;
  unread: number;
  memberCount: number;
  membersSummary: string;
}

export interface ClubMessage {
  id: string;
  groupId: string;
  senderName: string;
  senderMeta?: string;
  senderAvatar?: string;
  isMe?: boolean;
  time: string;
  text: string;
  attachment?: {
    name: string;
    meta: string;
  };
}

export interface ClubAnnouncement {
  id: string;
  clubId: string;
  title: string;
  body: string;
  authorUid: string;
  authorName: string;
  authorRole: 'Student Manager' | 'Campus Admin';
  time: string;
}

export interface ConversationItem {
  id: string;
  name: string;
  initials?: string;
  avatarUrl?: string;
  subtitle: string;
  lastMessage: string;
  lastTime: string;
  unread: number;
  isGroup: boolean;
  connectionPairId?: string;
  members: Array<{ name: string; initials: string; avatarUrl?: string }>;
  sharedFiles: Array<{ name: string; targetRoute: PageRoute }>;
  participantUids?: string[];
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderName: string;
  senderAvatar?: string;
  isMe?: boolean;
  time: string;
  text: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  meta: string;
  year: string;
  type: 'Practice Tests' | 'PYQs' | 'Lab Manuals' | 'Notes' | 'Project References';
  badgeType: string;
  status?: 'pending' | 'approved' | 'published' | 'rejected';
  statusLabel: string;
  statusVariant: 'navy' | 'success' | 'warning';
  icon: string;
  courseCode: string;
  summary: string;
  uploaderUid?: string;
  uploaderName?: string;
  hasAttachment?: boolean;
  attachmentName?: string;
  attachmentMime?: string;
  attachmentSize?: number;
}

export interface OpportunityItem {
  id: string;
  category: 'Internship' | 'Hackathon' | 'Workshop' | 'Project';
  closesLabel: string;
  title: string;
  description: string;
  saved: boolean;
  organizer: string;
  location: string;
  requirements: string[];
  authorUid?: string;
  authorName?: string;
}

export const AVATARS = {
  aarav:
    'https://lh3.googleusercontent.com/aida/ALJJyrBiL1H2yptCr3H0pSA27RGwgSpv2kSsKj4MFhfMs3jIA45Gbw7Y2jZI00KEeMRL4UIEQvBIxZ4cilSTb23QltH9CbGe5hFUY5yQ43DQbSqVWthle6bJ9QqKCwJl1CwYHR1kBYyInur_CLNbvwG48JW2TIhg1QU0A8YQVnnYbUEprktkNKVg6bvW9OO5o2Rxg1JXUlmX-ndYZ6Elt9NNmT70lHl8j58ROTMi8dhc0Afri0fBUAXD',
  priya:
    'https://lh3.googleusercontent.com/aida/ALJJyrDHJ8yJNkM8wHZx8IIg-Y_mAey6tLEEN_QcAxHPEmLtmkKPYXcF5ZaMLrdPEfKZjtVjX2Y1G2lv6pTm0q9wdrSx32RqZmH6GKXo0phBQVTnto8r0Gof0Vw8sEAXH6NG2yws74G5-ITPsTi7mMPwMtr56Xvnb0gWuLT2hnYAg9GyMim9jNSdWmmyF_Ggxyf1GyohMKOgtkV9Nz8kb-7y9wWaq9va4ixYHSZKgi5bC3IdMM8mEWqE',
  rohan:
    'https://lh3.googleusercontent.com/aida/ALJJyrCwvt-01UBnk7PwlQNIGBBpqO3XEAKPDPzvoaqSKa2S5hLNh_LhPqWKn1nRpPljI1iU-Sahwrv7wqv_1-zfiOjxmkxzaXUNDxuT5URvPjwR8tO48ZM0C2_QTv2CVKzFZagqPYj0weHHBAJJVL5DX4Up91QmKJ-qH54ajnEGTzCiyZNLoazfSq3wbJE95PMi0_4C57M9C9gHB97-htN-X65yrFxGXm2by6CZ6CX_oTriqjdYJHI',
  ananya:
    'https://lh3.googleusercontent.com/aida/ALJJyrBOC7ukaMLyKxvoi7CQmupktc-z9ejecuHD4DB0PEYnlu7D_CXHueBCa67RWeDWhssPhRHz7_l5W9DjjERMSQBOxEDu-h5XqtxLrKOB0PvUh1Oq7SQSsZupwuFIr9xSzebIcdjDgP4OG8gH4Xg6Xn3jZO1bNXJ0X14VOZPrZ394rVhhs4ZSV71e6E4nGcpxVmM8e47Pqs81crtVXk3AVqKq_DEu3a-qyIqK4pEtOg7laKZ-00U7',
};

export const INSTITUTIONS: Institution[] = [
  {
    id: 'bcet',
    code: 'BC',
    shortName: 'BCET',
    fullName: 'Bengal College of Engineering and Technology',
    campus: 'Durgapur Campus',
  },
  {
    id: 'nitd',
    code: 'ND',
    shortName: 'NIT DGP',
    fullName: 'National Institute of Technology Durgapur',
    campus: 'Mahatma Gandhi Ave',
  },
];

export const CURRENT_USER: UserProfile = {
  id: 'aarav',
  name: 'Aarav Chatterjee',
  initials: 'AC',
  avatarUrl: AVATARS.aarav,
  department: 'Computer Science & Engineering (CSE)',
  departmentCode: 'CSE',
  program: 'B.Tech',
  admissionYear: '2024',
  currentYear: '3rd Year',
  semester: 'Semester 5',
  role: 'Student',
  subtitle: 'B.Tech Computer Science & Engineering • 3rd Year (Sem 5) • BCET',
  verified: true,
  bio: 'CSE undergraduate at BCET exploring operating systems, database architecture, and full-stack web apps. Active member of BCET Coding Club.',
  skills: ['C++', 'SQL', 'React', 'Linux', 'TypeScript'],
  clubs: ['BCET Coding Club (Member)', 'Robotics & IoT Guild (Follower)'],
  mutualConnections: 0,
  totalConnections: 42,
  connectionStatus: 'connected',
  projects: [
    {
      title: 'CPU Scheduling Simulator (Round Robin)',
      tag: 'CS-503',
      description: 'Interactive Gantt chart visualizer and process latency analyzer built with Priya Sen.',
    },
    {
      title: 'BCET PYQ Search Utility',
      tag: 'Campus Tool',
      description: 'Indexed semester question bank with fast keyword filtering for CSE students.',
    },
  ],
};

export const TODAY_TIMETABLE: TimetableSlot[] = [
  {
    id: 'tt-1',
    time: '09:30 – 10:30',
    code: 'CS-501',
    title: 'CS-501 • Database Management Systems',
    meta: 'Prof. S. Mukherjee • Room B-204',
    status: 'In progress',
  },
  {
    id: 'tt-2',
    time: '11:00 – 12:00',
    code: 'CS-503',
    title: 'CS-503 • Operating Systems',
    meta: 'Prof. R. Sen • Room B-201',
    status: 'Up next',
  },
  {
    id: 'tt-3',
    time: '14:00 – 16:00',
    code: 'CS-591',
    title: 'CS-591 • DBMS Practical Lab',
    meta: 'Lab Complex 2 • Batch A',
    status: 'Lab',
  },
];

export const INITIAL_ASSIGNMENTS: AssignmentItem[] = [
  {
    id: 'asg-1',
    title: 'Normalization & ER Schema Lab Report',
    course: 'CS-501 Database Management Systems • Upload PDF',
    dueLabel: 'Due tomorrow',
    urgency: 'warning',
    icon: 'assignment',
    hasTaskProgress: false,
  },
  {
    id: 'asg-2',
    title: 'CPU Scheduling Simulator (Round Robin)',
    course: 'CS-503 Operating Systems • Group Submission',
    dueLabel: 'Dec 11',
    urgency: 'info',
    icon: 'code',
    hasTaskProgress: true,
  },
];

export const ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    category: 'Clubs',
    variant: 'soft-blue' as const,
    time: '2 hours ago',
    title: 'BCET Robotics & IoT Guild: Winter Hardware Sprint',
    body: 'Team registrations are open for 2nd and 3rd year students. Orientation session takes place this Friday at Seminar Hall 1.',
  },
  {
    id: 'ann-2',
    category: 'Library',
    variant: 'tertiary' as const,
    time: 'Yesterday',
    title: 'Extended Reading Room Hours for End-Sem Prep',
    body: 'Central Library reading spaces will remain open until 9:30 PM on weekdays starting next Monday.',
  },
];

export const SUBJECTS: SubjectItem[] = [
  {
    id: 'sub-501',
    code: 'CS-501',
    name: 'Database Systems',
    instructor: 'Prof. S. Mukherjee',
    credits: 4,
    semester: 'Semester 5 (Current)',
    actionLabel: 'View notes & PYQs →',
    targetRoute: 'resources',
  },
  {
    id: 'sub-503',
    code: 'CS-503',
    name: 'Operating Systems',
    instructor: 'Prof. R. Sen',
    credits: 4,
    semester: 'Semester 5 (Current)',
    actionLabel: '1 active task (68%) →',
    targetRoute: 'task',
  },
  {
    id: 'sub-505',
    code: 'CS-505',
    name: 'Computer Networks',
    instructor: 'Prof. A. Roy',
    credits: 3,
    semester: 'Semester 5 (Current)',
    actionLabel: 'View lab manual →',
    targetRoute: 'resources',
  },
  {
    id: 'sub-401',
    code: 'CS-401',
    name: 'Design & Analysis of Algorithms',
    instructor: 'Prof. D. Chatterjee',
    credits: 4,
    semester: 'Semester 4',
    actionLabel: 'View archived notes →',
    targetRoute: 'resources',
  },
  {
    id: 'sub-403',
    code: 'CS-403',
    name: 'Computer Organization & Architecture',
    instructor: 'Prof. P. Kundu',
    credits: 4,
    semester: 'Semester 4',
    actionLabel: 'View archived PYQs →',
    targetRoute: 'resources',
  },
  {
    id: 'sub-405',
    code: 'CS-405',
    name: 'Formal Languages & Automata',
    instructor: 'Prof. S. Bose',
    credits: 3,
    semester: 'Semester 4',
    actionLabel: 'View reference book →',
    targetRoute: 'resources',
  },
  {
    id: 'sub-301',
    code: 'CS-301',
    name: 'Data Structures & Algorithms',
    instructor: 'Prof. S. Mukherjee',
    credits: 4,
    semester: 'Semester 3',
    actionLabel: 'View practice sheet →',
    targetRoute: 'resources',
  },
  {
    id: 'sub-303',
    code: 'CS-303',
    name: 'Digital Logic Design',
    instructor: 'Prof. R. Sen',
    credits: 4,
    semester: 'Semester 3',
    actionLabel: 'View lab manual →',
    targetRoute: 'resources',
  },
  {
    id: 'sub-305',
    code: 'CS-305',
    name: 'Discrete Mathematics',
    instructor: 'Prof. M. Das',
    credits: 3,
    semester: 'Semester 3',
    actionLabel: 'View notes →',
    targetRoute: 'resources',
  },
];

export const INITIAL_CHECKLIST_TASKS: ChecklistTask[] = [
  {
    id: 'chk-1',
    label: 'Download Unit 3 Normalization slides',
    done: true,
    badge: 'Done',
    badgeVariant: 'success',
  },
  {
    id: 'chk-2',
    label: 'Submit CS-501 ER Schema Lab Report',
    done: false,
    badge: 'Due tomorrow',
    badgeVariant: 'warning',
  },
];

export const INITIAL_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'ev-1',
    dayKey: 'mon7',
    dayNumber: 7,
    category: 'Classes',
    time: '09:30 AM',
    title: 'CS-501 DBMS',
    location: 'Room B-204',
  },
  {
    id: 'ev-2',
    dayKey: 'mon7',
    dayNumber: 7,
    category: 'Classes',
    time: '11:00 AM',
    title: 'CS-503 OS',
    location: 'Room B-201',
  },
  {
    id: 'ev-3',
    dayKey: 'tue8',
    dayNumber: 8,
    category: 'Deadlines',
    time: '11:59 PM',
    title: 'ER Schema Report',
    location: 'CS-501 Portal',
  },
  {
    id: 'ev-4',
    dayKey: 'wed9',
    dayNumber: 9,
    category: 'Clubs',
    time: '03:30 PM',
    title: 'Git & Open Source',
    location: 'Coding Club • CSE Lab 1',
  },
  {
    id: 'ev-5',
    dayKey: 'thu10',
    dayNumber: 10,
    category: 'Classes',
    time: '10:00 AM',
    title: 'CS-505 Networks',
    location: 'Room B-204',
  },
  {
    id: 'ev-6',
    dayKey: 'fri11',
    dayNumber: 11,
    category: 'Clubs',
    time: '04:00 PM',
    title: 'Robotics Intro',
    location: 'Seminar Hall 1',
  },
];

export const INITIAL_MEMBERS: UserProfile[] = [
  {
    id: 'priya',
    name: 'Priya Sen',
    initials: 'PS',
    avatarUrl: AVATARS.priya,
    department: 'Computer Science & Engineering (CSE)',
    departmentCode: 'CSE',
    program: 'B.Tech',
    admissionYear: '2024',
    currentYear: '3rd Year',
    semester: 'Semester 5',
    role: 'Student',
    subtitle: 'B.Tech Computer Science & Engineering • 3rd Year (Sem 5) • BCET',
    verified: true,
    bio: 'Third-year CSE undergraduate interested in distributed systems, database internals, and open-source TypeScript tooling. Currently collaborating on the CS-503 CPU Scheduling Simulator and mentoring 1st-year Coding Club members.',
    skills: ['TypeScript', 'PostgreSQL', 'Operating Systems', 'C++', 'Git'],
    clubs: ['BCET Coding Club (Mentor)', 'Open Source Guild'],
    mutualConnections: 6,
    totalConnections: 48,
    connectionStatus: 'connect',
    projects: [
      {
        title: 'CPU Scheduling Simulator (Round Robin & SJF)',
        tag: 'CS-503',
        description: 'Interactive process queue visualizer with Gantt chart export and latency metrics.',
      },
      {
        title: 'Campus Notes Indexer',
        tag: 'Open Source',
        description: 'Lightweight PDF metadata tagger built with TypeScript and SQLite FTS5.',
      },
    ],
  },
  {
    id: 'rohan',
    name: 'Rohan Dasgupta',
    initials: 'RD',
    avatarUrl: AVATARS.rohan,
    department: 'Information Technology (IT)',
    departmentCode: 'IT',
    program: 'B.Tech',
    admissionYear: '2023',
    currentYear: '4th Year',
    semester: 'Semester 7',
    role: 'Student',
    subtitle: 'IT • 4th Year (Senior) • BCET',
    verified: true,
    bio: 'Backend intern mentor at Coding Club. Happy to review resumes and DSA prep.',
    skills: ['Go', 'Docker', 'System Design'],
    clubs: ['BCET Coding Club (Lead Manager)', 'Placement Prep Cell'],
    mutualConnections: 4,
    totalConnections: 82,
    connectionStatus: 'pending',
    projects: [
      {
        title: 'Go Microservice Boilerplate',
        tag: 'Backend',
        description: 'Production-ready REST + gRPC starter repository for campus hackathon teams.',
      },
    ],
  },
  {
    id: 'ananya',
    name: 'Ananya Roy',
    initials: 'AR',
    avatarUrl: AVATARS.ananya,
    department: 'Electronics & Communication (ECE)',
    departmentCode: 'ECE',
    program: 'B.Tech',
    admissionYear: '2024',
    currentYear: '3rd Year',
    semester: 'Semester 5',
    role: 'Student',
    subtitle: 'ECE • 3rd Year • Robotics Lead',
    verified: true,
    bio: 'Working on autonomous rover navigation and ESP32 sensor telemetry for Winter Sprint.',
    skills: ['Embedded C', 'ROS2', 'IoT'],
    clubs: ['Robotics & IoT Guild (Lead)', 'IEEE Student Branch'],
    mutualConnections: 9,
    totalConnections: 64,
    connectionStatus: 'connected',
    projects: [
      {
        title: 'Autonomous Campus Rover',
        tag: 'Robotics',
        description: 'ROS2 path planning and ultrasonic obstacle avoidance stack on Raspberry Pi.',
      },
    ],
  },
  {
    id: 'mukherjee',
    name: 'Prof. S. Mukherjee',
    initials: 'SM',
    department: 'Computer Science & Engineering (CSE)',
    departmentCode: 'CSE',
    program: 'Faculty',
    admissionYear: '2016',
    currentYear: 'Faculty',
    semester: 'CSE Department',
    role: 'Faculty',
    subtitle: 'Faculty • CSE Department • BCET',
    verified: true,
    bio: 'Database Management Systems & Data Warehousing. Office hours Tue & Thu 3–4 PM.',
    skills: ['DBMS', 'SQL', 'Data Modeling'],
    clubs: ['CSE Academic Board (Faculty Advisor)'],
    mutualConnections: 0,
    totalConnections: 120,
    connectionStatus: 'connect',
    projects: [
      {
        title: 'CS-501 Query Optimization Lab',
        tag: 'Coursework',
        description: 'Practical indexing and B+ tree execution plan exercises for Semester 5 CSE.',
      },
    ],
  },
  {
    id: 'kabir',
    name: 'Kabir Banerjee',
    initials: 'KB',
    department: 'Computer Science & Engineering (CSE)',
    departmentCode: 'CSE',
    program: 'B.Tech',
    admissionYear: '2019',
    currentYear: 'Alumni',
    semester: "Alumni '23",
    role: 'Alumni',
    subtitle: "Alumni ’23 • CSE • BCET",
    verified: true,
    bio: 'Software Engineer working on cloud observability. Happy to help with internship prep.',
    skills: ['Kubernetes', 'Python', 'Go'],
    clubs: ['BCET Alumni Network', 'Coding Club Alumni Mentor'],
    mutualConnections: 2,
    totalConnections: 95,
    connectionStatus: 'connect',
    projects: [
      {
        title: 'Distributed Trace Collector',
        tag: 'Observability',
        description: 'OpenTelemetry-compatible lightweight span collector written in Go.',
      },
    ],
  },
  {
    id: 'diya',
    name: 'Diya Ghosh',
    initials: 'DG',
    department: 'Computer Science & Engineering (CSE)',
    departmentCode: 'CSE',
    program: 'B.Tech',
    admissionYear: '2025',
    currentYear: '2nd Year',
    semester: 'Semester 3',
    role: 'Student',
    subtitle: 'CSE • 2nd Year (Junior) • BCET',
    verified: true,
    bio: 'UI/UX enthusiast and member of the Design & Media Society. Looking for hackathon teams.',
    skills: ['Figma', 'Tailwind', 'React'],
    clubs: ['Design & Media Society', 'BCET Coding Club'],
    mutualConnections: 5,
    totalConnections: 37,
    connectionStatus: 'connect',
    projects: [
      {
        title: 'Annual Fest Visual System',
        tag: 'Design',
        description: 'Typography, poster templates, and campus wayfinding assets for TechFest.',
      },
    ],
  },
];

export const INITIAL_CLUBS: ClubItem[] = [
  {
    id: 'coding-club',
    name: 'BCET Coding Club',
    icon: 'terminal',
    meta: '184 members • 4 groups',
    description: 'Announcements channel plus sub-groups for DSA prep, open-source sprints, and hackathons.',
    status: 'joined',
    memberCount: 184,
    groupCount: 4,
    leadManager: 'Rohan Dasgupta (IT 4th Year)',
  },
  {
    id: 'robotics-guild',
    name: 'Robotics & IoT Guild',
    icon: 'precision_manufacturing',
    meta: '96 members • Hardware',
    description: 'Embedded systems, autonomous rovers, and Winter Hardware Sprint.',
    status: 'request',
    memberCount: 96,
    groupCount: 2,
    leadManager: 'Ananya Roy (ECE 3rd Year)',
  },
  {
    id: 'design-media',
    name: 'Design & Media',
    icon: 'palette',
    meta: '72 members • Creative',
    description: 'UI/UX critiques, campus photography, and annual fest visual identity.',
    status: 'join',
    memberCount: 72,
    groupCount: 2,
    leadManager: 'Diya Ghosh (CSE 2nd Year)',
  },
];

export const INITIAL_CLUB_SUBGROUPS: ClubSubGroup[] = [
  {
    id: 'dsa-prep',
    initials: 'DS',
    name: 'DSA & Interview Prep',
    preview: 'Priya: Uploaded trees sheet',
    unread: 4,
    memberCount: 64,
    membersSummary: '64 members • Aarav, Priya, Rohan + 61 others',
  },
  {
    id: 'os-sprints',
    initials: 'OS',
    name: 'Open Source Sprints',
    preview: '48 members • PR #14 merged',
    unread: 0,
    memberCount: 48,
    membersSummary: '48 members • Priya, Kabir, Aarav + 45 others',
  },
  {
    id: 'first-year',
    initials: '1Y',
    name: '1st Year Onboarding',
    preview: '42 members • Git setup help',
    unread: 0,
    memberCount: 42,
    membersSummary: '42 members • Rohan, Diya + 40 others',
  },
  {
    id: 'hackathon',
    initials: 'HQ',
    name: 'Hackathon Squads',
    preview: '30 members • SIH team formation',
    unread: 0,
    memberCount: 30,
    membersSummary: '30 members • Aarav, Diya, Ananya + 27 others',
  },
];

export const INITIAL_CLUB_MESSAGES: ClubMessage[] = [
  {
    id: 'cm-1',
    groupId: 'dsa-prep',
    senderName: 'Priya Sen',
    senderMeta: 'Priya Sen • CSE 3rd Year',
    senderAvatar: AVATARS.priya,
    time: '10:18 AM',
    text: 'I added 15 binary tree problems to the practice sheet. Who is joining tonight’s 8 PM call?',
    attachment: {
      name: 'Binary_Trees_15_Problems.pdf',
      meta: '420 KB • PDF',
    },
  },
  {
    id: 'cm-2',
    groupId: 'dsa-prep',
    senderName: 'Rohan Dasgupta',
    senderMeta: 'Rohan Dasgupta • Student Manager',
    senderAvatar: AVATARS.rohan,
    time: '10:21 AM',
    text: 'I’ll join at 8 PM to walk through level-order traversal and LCA edge cases.',
  },
  {
    id: 'cm-3',
    groupId: 'dsa-prep',
    senderName: 'Aarav Chatterjee',
    isMe: true,
    time: '10:24 AM',
    text: 'I’m in! Let’s also add Soham from 2nd Year to this group so he can follow along.',
  },
  {
    id: 'cm-4',
    groupId: 'os-sprints',
    senderName: 'Priya Sen',
    senderMeta: 'Priya Sen • CSE 3rd Year',
    senderAvatar: AVATARS.priya,
    time: '09:40 AM',
    text: 'PR #14 for the Campus Notes Indexer CLI just got merged. Next issue is full-text query highlighting.',
  },
  {
    id: 'cm-5',
    groupId: 'first-year',
    senderName: 'Rohan Dasgupta',
    senderMeta: 'Rohan Dasgupta • Student Manager',
    senderAvatar: AVATARS.rohan,
    time: 'Yesterday',
    text: 'Reminder: Bring your laptops to CSE Lab 1 on Wednesday at 3:30 PM if you need help setting up SSH keys for GitHub.',
  },
  {
    id: 'cm-6',
    groupId: 'hackathon',
    senderName: 'Diya Ghosh',
    senderMeta: 'Diya Ghosh • CSE 2nd Year',
    senderAvatar: AVATARS.priya,
    time: 'Yesterday',
    text: 'Looking for 1 backend developer for the Eastern India Campus Buildathon 2026!',
  },
];

export const INITIAL_CONVERSATIONS: ConversationItem[] = [
  {
    id: 'conv-os',
    name: 'CS-503 Project Group',
    initials: 'OS',
    subtitle: '3 members • Operating Systems',
    lastMessage: 'Priya: Uploaded Gantt charts!',
    lastTime: '11:16 AM',
    unread: 2,
    isGroup: true,
    members: [
      { name: 'Aarav Chatterjee (You)', initials: 'AC', avatarUrl: AVATARS.aarav },
      { name: 'Priya Sen', initials: 'PS', avatarUrl: AVATARS.priya },
      { name: 'Soham Dey', initials: 'SD' },
    ],
    sharedFiles: [{ name: 'gantt_report_v2.pdf', targetRoute: 'task' }],
  },
  {
    id: 'conv-ananya',
    name: 'Ananya Roy',
    initials: 'AR',
    avatarUrl: AVATARS.ananya,
    subtitle: 'ECE • 3rd Year • Robotics Lead',
    lastMessage: 'See you at Robotics orientation?',
    lastTime: '10:05 AM',
    unread: 1,
    isGroup: false,
    members: [
      { name: 'Aarav Chatterjee (You)', initials: 'AC', avatarUrl: AVATARS.aarav },
      { name: 'Ananya Roy', initials: 'AR', avatarUrl: AVATARS.ananya },
    ],
    sharedFiles: [{ name: 'Winter_Sprint_Rules.pdf', targetRoute: 'resources' }],
  },
  {
    id: 'conv-rohan',
    name: 'Rohan Dasgupta',
    initials: 'RD',
    avatarUrl: AVATARS.rohan,
    subtitle: 'IT • 4th Year • Senior',
    lastMessage: 'Shared the Go backend starter repo.',
    lastTime: 'Yesterday',
    unread: 0,
    isGroup: false,
    members: [
      { name: 'Aarav Chatterjee (You)', initials: 'AC', avatarUrl: AVATARS.aarav },
      { name: 'Rohan Dasgupta', initials: 'RD', avatarUrl: AVATARS.rohan },
    ],
    sharedFiles: [],
  },
];

export const INITIAL_DIRECT_MESSAGES: DirectMessage[] = [
  {
    id: 'dm-1',
    conversationId: 'conv-os',
    senderName: 'Priya Sen',
    senderAvatar: AVATARS.priya,
    time: '11:08 AM',
    text: 'All 14 unit tests for the Round Robin scheduler passed. I am exporting the Gantt charts now.',
  },
  {
    id: 'dm-2',
    conversationId: 'conv-os',
    senderName: 'Aarav Chatterjee',
    isMe: true,
    time: '11:12 AM',
    text: 'Great! Once the PDF finishes compiling, I will review Section 3 and submit before 5 PM.',
  },
  {
    id: 'dm-3',
    conversationId: 'conv-os',
    senderName: 'Priya Sen',
    senderAvatar: AVATARS.priya,
    time: '11:16 AM',
    text: 'Uploaded Gantt charts to the shared task folder!',
  },
  {
    id: 'dm-4',
    conversationId: 'conv-ananya',
    senderName: 'Ananya Roy',
    senderAvatar: AVATARS.ananya,
    time: '10:02 AM',
    text: 'Hey Aarav! Are you registering a CSE+ECE mixed squad for the Winter Hardware Sprint?',
  },
  {
    id: 'dm-5',
    conversationId: 'conv-ananya',
    senderName: 'Ananya Roy',
    senderAvatar: AVATARS.ananya,
    time: '10:05 AM',
    text: 'See you at Robotics orientation?',
  },
  {
    id: 'dm-6',
    conversationId: 'conv-rohan',
    senderName: 'Rohan Dasgupta',
    senderAvatar: AVATARS.rohan,
    time: 'Yesterday',
    text: 'Shared the Go backend starter repo. Ping me once you clone it and run the local Postgres compose file.',
  },
];

export const INITIAL_RESOURCES: ResourceItem[] = [
  {
    id: 'res-1',
    title: 'CS-501 DBMS Mid-Sem Mock Test (30 MCQs • 45 mins)',
    meta: '3rd Year • CSE • Published by Campus Admin • Today',
    year: '3rd Year',
    type: 'Practice Tests',
    badgeType: 'Practice Test',
    statusLabel: 'Admin Published',
    statusVariant: 'navy',
    icon: 'quiz',
    courseCode: 'CS-501',
    summary: 'Timed mid-semester practice assessment covering ER diagrams, relational algebra, SQL joins, and BCNF decomposition.',
  },
  {
    id: 'res-2',
    title: 'CS-501 DBMS Previous-Year Question Set (2021–2024)',
    meta: '3rd Year • CSE • Sem 5 • Uploaded by Priya Sen • Dec 2, 2026',
    year: '3rd Year',
    type: 'PYQs',
    badgeType: 'PYQ',
    statusLabel: 'Approved',
    statusVariant: 'success',
    icon: 'picture_as_pdf',
    courseCode: 'CS-501',
    summary: 'Compiled 4-year university exam question papers with unit-wise index and marking scheme highlights.',
  },
  {
    id: 'res-3',
    title: 'CS-503 Operating Systems Lab Manual (Process & Threads)',
    meta: '3rd Year • CSE • Sem 5 • Uploaded by Prof. R. Sen • Nov 28, 2026',
    year: '3rd Year',
    type: 'Lab Manuals',
    badgeType: 'Lab Manual',
    statusLabel: 'Approved',
    statusVariant: 'success',
    icon: 'menu_book',
    courseCode: 'CS-503',
    summary: 'Official lab manual covering fork/exec syscalls, POSIX threads, Round Robin CPU scheduling, and mutex synchronization.',
  },
  {
    id: 'res-4',
    title: 'Normalization & B+ Trees Handwritten Notes (Unit 3)',
    meta: '3rd Year • CSE • Sem 5 • Uploaded by Aarav Chatterjee • Today',
    year: '3rd Year',
    type: 'Notes',
    badgeType: 'Notes',
    statusLabel: 'Pending review',
    statusVariant: 'warning',
    icon: 'description',
    courseCode: 'CS-501',
    summary: '24-page handwritten lecture notes with worked-out functional dependency closures, lossless join tests, and B+ tree insertion steps.',
  },
];

export const INITIAL_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: 'opp-1',
    category: 'Hackathon',
    closesLabel: 'Closes Dec 18',
    title: 'Eastern India Campus Buildathon 2026',
    description: '36-hour team challenge focused on civic tech, campus utilities, and developer tools.',
    saved: false,
    organizer: 'BCET Coding Club & Regional Tech Collective',
    location: 'Durgapur • Hybrid (Finals On-Campus)',
    requirements: ['Team of 2–4 students', 'Open-source submission required', 'Working prototype demo'],
  },
  {
    id: 'opp-2',
    category: 'Internship',
    closesLabel: 'Closes Dec 22',
    title: 'Backend Engineering Summer Intern (Alumni Referral)',
    description: 'Shared by Kabir Banerjee (’23 CSE). Focus on Go microservices and PostgreSQL.',
    saved: true,
    organizer: 'Cloud Observability Team (Referral by Kabir Banerjee)',
    location: 'Bengaluru / Remote',
    requirements: ['3rd Year B.Tech CSE/IT', 'Proficiency in Go or TypeScript + SQL', 'Resume & GitHub portfolio'],
  },
  {
    id: 'opp-3',
    category: 'Workshop',
    closesLabel: 'Closes Dec 10',
    title: 'Embedded ESP32 & Telemetry Firmware Bootcamp',
    description: 'Hands-on weekend hardware lab hosted by Ananya Roy and the Robotics & IoT Guild.',
    saved: false,
    organizer: 'BCET Robotics & IoT Guild',
    location: 'Seminar Hall 1 & ECE Lab 2',
    requirements: ['Bring laptop with VS Code', 'Basic C programming knowledge'],
  },
  {
    id: 'opp-4',
    category: 'Project',
    closesLabel: 'Rolling',
    title: 'Campus Notes Full-Text Search Engine',
    description: 'Collaborate with Priya Sen on building an ultra-fast SQLite FTS5 indexer for BCET PYQs.',
    saved: false,
    organizer: 'Open Source Sprints • BCET Coding Club',
    location: 'Remote / CSE Lab 1',
    requirements: ['TypeScript & Node.js', 'Interest in search indexing'],
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    icon: 'person_add',
    iconVariant: 'primary',
    title: 'Priya Sen sent you a connection request',
    meta: 'CSE • 3rd Year • 12 minutes ago',
    unread: true,
    targetRoute: 'member-profile',
    memberId: 'priya',
  },
  {
    id: 'notif-2',
    icon: 'assignment',
    iconVariant: 'primary',
    title: 'CS-501 ER Schema Lab Report is due tomorrow',
    meta: 'Academic reminder • 2 hours ago',
    unread: true,
    targetRoute: 'academics',
  },
  {
    id: 'notif-3',
    icon: 'verified',
    iconVariant: 'success',
    title: 'Your BCET student profile verification is complete',
    meta: 'Moderation update • Yesterday',
    unread: false,
    targetRoute: 'profile',
  },
];

