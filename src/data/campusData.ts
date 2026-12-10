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
