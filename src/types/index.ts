export const SKILL_CATEGORIES = [
  'Programming',
  'Web Development',
  'UI/UX Design',
  'Graphic Design',
  'Data Science',
  'Music',
  'Languages',
  'Communication',
  'Photography',
  'Marketing',
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export type SessionDuration = 30 | 60;

export type BookingStatus = 'BOOKED' | 'COMPLETED' | 'CANCELLED';

export type TransactionType =
  | 'BOOKING_DEDUCTION'
  | 'CANCELLATION_REFUND'
  | 'MENTOR_EARNINGS';

export interface Member {
  id: string;
  name: string;
  role: string;
  bio: string;
  avatarUrl: string;
  department: string;
}

export interface SkillOffer {
  id: string;
  title: string;
  description: string;
  mentorId: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number;
  baseRatingSum: number;
  baseRatingCount: number;
  averageRating: number;
  ratingCount: number;
  isArchived: boolean;
  createdAt: string;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  date: string;
  startTime: string;
  isBooked: boolean;
  bookedByBookingId?: string;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  skillTitle: string;
  mentorId: string;
  learnerId: string;
  date: string;
  startTime: string;
  duration: SessionDuration;
  credits: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt?: string;
  completedAt?: string;
  refundAmount?: number;
  refundIssued?: boolean;
  earningsCredited?: boolean;
  ratingId?: string;
}

export interface LedgerTransaction {
  id: string;
  memberId: string;
  bookingId: string;
  type: TransactionType;
  description: string;
  amount: number;
  createdAt: string;
}

export interface Rating {
  id: string;
  bookingId: string;
  offerId: string;
  learnerId: string;
  mentorId: string;
  stars: number;
  comment: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  memberId: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  targetRoute: string;
}

export interface AppState {
  version: string;
  currentMemberId: string;
  members: Member[];
  offers: SkillOffer[];
  slots: TimeSlot[];
  bookings: Booking[];
  transactions: LedgerTransaction[];
  ratings: Rating[];
  notifications: NotificationItem[];
  timeOffsetMinutes: number;
}

export interface ServiceResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}
