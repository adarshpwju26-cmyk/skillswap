import {
  Booking,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  TimeSlot,
} from '../types';

export const MAX_ACTIVE_BOOKINGS_PER_LEARNER = 3;
export const STARTING_CREDITS = 10;

export function parseSlotStartMs(date: string, startTime: string): number {
  const [yearStr, monthStr, dayStr] = date.split('-');
  const [hourStr, minStr] = startTime.split(':');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const hour = Number(hourStr);
  const minute = Number(minStr);

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    !Number.isFinite(hour) ||
    !Number.isFinite(minute)
  ) {
    return NaN;
  }

  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

export function formatDateDisplay(date: string): string {
  const ms = parseSlotStartMs(date, '12:00');
  if (Number.isNaN(ms)) return date;
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(ms));
}

export function formatTimeDisplay(startTime: string): string {
  const [hStr, mStr] = startTime.split(':');
  const hour = Number(hStr);
  const minute = Number(mStr);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return startTime;
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

export function formatDateTimeDisplay(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function sessionsOverlap(
  dateA: string,
  startA: string,
  durationA: number,
  dateB: string,
  startB: string,
  durationB: number
): boolean {
  const aStart = parseSlotStartMs(dateA, startA);
  const bStart = parseSlotStartMs(dateB, startB);
  if (Number.isNaN(aStart) || Number.isNaN(bStart)) return false;

  const aEnd = aStart + durationA * 60_000;
  const bEnd = bStart + durationB * 60_000;
  return aStart < bEnd && bStart < aEnd;
}

export function isFutureSlot(slot: Pick<TimeSlot, 'date' | 'startTime'>, nowMs: number): boolean {
  const startMs = parseSlotStartMs(slot.date, slot.startTime);
  return !Number.isNaN(startMs) && startMs > nowMs;
}

export function validateBookingRequest(params: {
  offer: SkillOffer | undefined;
  slot: TimeSlot | undefined;
  learnerId: string;
  learnerBalance: number;
  bookings: Booking[];
  nowMs: number;
}): { valid: boolean; error?: string } {
  const { offer, slot, learnerId, learnerBalance, bookings, nowMs } = params;

  if (!offer || offer.isArchived) {
    return { valid: false, error: 'This skill offer is no longer available.' };
  }

  if (!slot || slot.offerId !== offer.id) {
    return { valid: false, error: 'Selected time slot could not be found.' };
  }

  if (offer.mentorId === learnerId) {
    return {
      valid: false,
      error: 'You cannot book your own skill offer.',
    };
  }

  const slotStartMs = parseSlotStartMs(slot.date, slot.startTime);
  if (Number.isNaN(slotStartMs) || slotStartMs <= nowMs) {
    return {
      valid: false,
      error: 'Only future time slots can be booked.',
    };
  }

  const slotAlreadyBookedInLedger = bookings.some(
    (b) => b.slotId === slot.id && b.status === 'BOOKED'
  );
  if (slot.isBooked || slotAlreadyBookedInLedger) {
    return {
      valid: false,
      error: 'This time slot is already occupied by another learner.',
    };
  }

  if (learnerBalance < offer.creditCost || learnerBalance - offer.creditCost < 0) {
    return {
      valid: false,
      error: `Insufficient credits. You have ${learnerBalance} credits, but this session requires ${offer.creditCost}.`,
    };
  }

  const activeLearnerBookings = bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'BOOKED'
  );

  if (activeLearnerBookings.length >= MAX_ACTIVE_BOOKINGS_PER_LEARNER) {
    return {
      valid: false,
      error: `Booking limit reached. Learners can have at most ${MAX_ACTIVE_BOOKINGS_PER_LEARNER} active bookings at a time.`,
    };
  }

  const conflictingLearnerSession = activeLearnerBookings.find((b) =>
    sessionsOverlap(
      b.date,
      b.startTime,
      b.duration,
      slot.date,
      slot.startTime,
      offer.duration
    )
  );

  if (conflictingLearnerSession) {
    return {
      valid: false,
      error: `Time conflict with your booked session "${conflictingLearnerSession.skillTitle}" at ${formatTimeDisplay(conflictingLearnerSession.startTime)}.`,
    };
  }

  const conflictingMentorSession = bookings.find(
    (b) =>
      b.mentorId === learnerId &&
      b.status === 'BOOKED' &&
      sessionsOverlap(
        b.date,
        b.startTime,
        b.duration,
        slot.date,
        slot.startTime,
        offer.duration
      )
  );

  if (conflictingMentorSession) {
    return {
      valid: false,
      error: `Time conflict with a session you are teaching ("${conflictingMentorSession.skillTitle}") at ${formatTimeDisplay(conflictingMentorSession.startTime)}.`,
    };
  }

  return { valid: true };
}

export interface NewOfferDraft {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: number;
  creditCost: number;
  slots: Array<{ date: string; startTime: string }>;
}

export function validateOfferDraft(
  draft: NewOfferDraft,
  nowMs: number,
  requireSlots = true
): { valid: boolean; error?: string } {
  if (!draft.title.trim() || draft.title.trim().length < 4) {
    return { valid: false, error: 'Skill title must be at least 4 characters.' };
  }

  if (!draft.description.trim() || draft.description.trim().length < 15) {
    return {
      valid: false,
      error: 'Description must be at least 15 characters to explain what learners will gain.',
    };
  }

  if (!SKILL_CATEGORIES.includes(draft.category)) {
    return { valid: false, error: 'Please select a valid skill category.' };
  }

  if (!SKILL_LEVELS.includes(draft.level)) {
    return { valid: false, error: 'Please select a valid skill level.' };
  }

  if (draft.duration !== 30 && draft.duration !== 60) {
    return { valid: false, error: 'Session duration must be either 30 or 60 minutes.' };
  }

  if (
    !Number.isInteger(draft.creditCost) ||
    draft.creditCost < 1 ||
    draft.creditCost > 5
  ) {
    return { valid: false, error: 'Credit cost must be a whole number between 1 and 5.' };
  }

  if (requireSlots && draft.slots.length === 0) {
    return { valid: false, error: 'Please add at least one future available time slot.' };
  }

  const seen = new Set<string>();
  for (const s of draft.slots) {
    if (!s.date || !s.startTime) {
      return { valid: false, error: 'Each slot must include both a date and start time.' };
    }
    const startMs = parseSlotStartMs(s.date, s.startTime);
    if (Number.isNaN(startMs) || startMs <= nowMs) {
      return { valid: false, error: 'All time slots must be scheduled in the future.' };
    }
    const key = `${s.date}|${s.startTime}`;
    if (seen.has(key)) {
      return { valid: false, error: 'Duplicate time slots are not allowed.' };
    }
    seen.add(key);
  }

  return { valid: true };
}

export function validateNewSlotForOffer(params: {
  date: string;
  startTime: string;
  offerId: string;
  existingSlots: TimeSlot[];
  nowMs: number;
}): { valid: boolean; error?: string } {
  const { date, startTime, offerId, existingSlots, nowMs } = params;

  if (!date || !startTime) {
    return { valid: false, error: 'Date and start time are required.' };
  }

  const startMs = parseSlotStartMs(date, startTime);
  if (Number.isNaN(startMs) || startMs <= nowMs) {
    return { valid: false, error: 'New time slots must be in the future.' };
  }

  const duplicate = existingSlots.some(
    (s) => s.offerId === offerId && s.date === date && s.startTime === startTime
  );
  if (duplicate) {
    return { valid: false, error: 'This time slot already exists for this offer.' };
  }

  return { valid: true };
}
