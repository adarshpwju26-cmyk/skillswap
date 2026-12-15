import {
  AppState,
  Booking,
  NotificationItem,
  ServiceResult,
  SkillOffer,
  TimeSlot,
} from '../types';
import {
  NewOfferDraft,
  formatDateDisplay,
  formatTimeDisplay,
  parseSlotStartMs,
  validateBookingRequest,
  validateNewSlotForOffer,
  validateOfferDraft,
} from '../utils/validation';
import { calculateMemberBalance, createLedgerEntry } from './walletService';

export function getEffectiveNowMs(state: Pick<AppState, 'timeOffsetMinutes'>): number {
  return Date.now() + state.timeOffsetMinutes * 60_000;
}

function generateBookingId(): string {
  const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  const timePart = String(Date.now()).slice(-4);
  return `BK-${timePart}${randomPart}`;
}

function generateId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now()}-${randomPart}`;
}

export function executeBookSession(
  state: AppState,
  params: { offerId: string; slotId: string }
): ServiceResult<{ nextState: AppState; booking: Booking }> {
  const nowMs = getEffectiveNowMs(state);
  const learnerId = state.currentMemberId;
  const offer = state.offers.find((o) => o.id === params.offerId);
  const slot = state.slots.find((s) => s.id === params.slotId);
  const learnerBalance = calculateMemberBalance(learnerId, state.transactions);

  const validation = validateBookingRequest({
    offer,
    slot,
    learnerId,
    learnerBalance,
    bookings: state.bookings,
    nowMs,
  });

  if (!validation.valid || !offer || !slot) {
    return { success: false, error: validation.error ?? 'Booking validation failed.' };
  }

  const bookingId = generateBookingId();
  const nowIso = new Date(nowMs).toISOString();

  const ledgerResult = createLedgerEntry({
    memberId: learnerId,
    bookingId,
    type: 'BOOKING_DEDUCTION',
    description: `Booked "${offer.title}" (${formatDateDisplay(slot.date)} · ${formatTimeDisplay(slot.startTime)})`,
    amount: -offer.creditCost,
    existingTransactions: state.transactions,
    createdAt: nowIso,
  });

  if (!ledgerResult.success || !ledgerResult.data) {
    return { success: false, error: ledgerResult.error };
  }

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    skillTitle: offer.title,
    mentorId: offer.mentorId,
    learnerId,
    date: slot.date,
    startTime: slot.startTime,
    duration: offer.duration,
    credits: offer.creditCost,
    status: 'BOOKED',
    createdAt: nowIso,
    refundIssued: false,
    earningsCredited: false,
  };

  const learner = state.members.find((m) => m.id === learnerId);
  const mentor = state.members.find((m) => m.id === offer.mentorId);

  const newNotifications: NotificationItem[] = [
    {
      id: generateId('notif'),
      memberId: learnerId,
      title: 'Session Confirmed',
      message: `Booked "${offer.title}" with ${mentor?.name ?? 'Mentor'} on ${formatDateDisplay(slot.date)} at ${formatTimeDisplay(slot.startTime)}.`,
      createdAt: nowIso,
      read: false,
      targetRoute: '/sessions',
    },
    {
      id: generateId('notif'),
      memberId: offer.mentorId,
      title: 'New Learner Booking',
      message: `${learner?.name ?? 'A peer'} booked "${offer.title}" for ${formatDateDisplay(slot.date)} at ${formatTimeDisplay(slot.startTime)}.`,
      createdAt: nowIso,
      read: false,
      targetRoute: '/mentor-desk',
    },
  ];

  const nextState: AppState = {
    ...state,
    slots: state.slots.map((s) =>
      s.id === slot.id ? { ...s, isBooked: true, bookedByBookingId: bookingId } : s
    ),
    bookings: [newBooking, ...state.bookings],
    transactions: [ledgerResult.data, ...state.transactions],
    notifications: [...newNotifications, ...state.notifications],
  };

  return { success: true, data: { nextState, booking: newBooking } };
}

export function calculateCancellationRefund(
  booking: Pick<Booking, 'date' | 'startTime' | 'credits'>,
  nowMs: number
): { refundAmount: number; isFullRefund: boolean; hoursRemaining: number } {
  const sessionStartMs = parseSlotStartMs(booking.date, booking.startTime);
  const hoursRemaining = (sessionStartMs - nowMs) / (1000 * 60 * 60);

  if (hoursRemaining >= 2) {
    return {
      refundAmount: booking.credits,
      isFullRefund: true,
      hoursRemaining,
    };
  }

  return {
    refundAmount: Math.floor(booking.credits * 0.5),
    isFullRefund: false,
    hoursRemaining,
  };
}

export function executeCancelBooking(
  state: AppState,
  params: { bookingId: string }
): ServiceResult<{ nextState: AppState; refundAmount: number; isFullRefund: boolean }> {
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) {
    return { success: false, error: 'Booking record not found.' };
  }

  if (booking.learnerId !== state.currentMemberId) {
    return {
      success: false,
      error: 'Only the learner who booked this session can cancel it.',
    };
  }

  if (booking.status !== 'BOOKED') {
    return {
      success: false,
      error: `Cannot cancel a session that is already ${booking.status.toLowerCase()}.`,
    };
  }

  const alreadyRefunded =
    booking.refundIssued ||
    state.transactions.some(
      (tx) => tx.bookingId === booking.id && tx.type === 'CANCELLATION_REFUND'
    );

  if (alreadyRefunded) {
    return {
      success: false,
      error: 'Refund has already been processed for this booking.',
    };
  }

  const nowMs = getEffectiveNowMs(state);
  const nowIso = new Date(nowMs).toISOString();
  const { refundAmount, isFullRefund } = calculateCancellationRefund(booking, nowMs);

  let updatedTransactions = state.transactions;
  if (refundAmount > 0) {
    const refundEntry = createLedgerEntry({
      memberId: booking.learnerId,
      bookingId: booking.id,
      type: 'CANCELLATION_REFUND',
      description: `${isFullRefund ? '100% refund' : '50% late-cancel refund'} for "${booking.skillTitle}" (${booking.id})`,
      amount: refundAmount,
      existingTransactions: state.transactions,
      createdAt: nowIso,
    });

    if (!refundEntry.success || !refundEntry.data) {
      return { success: false, error: refundEntry.error };
    }
    updatedTransactions = [refundEntry.data, ...state.transactions];
  }

  const notification: NotificationItem = {
    id: generateId('notif'),
    memberId: booking.learnerId,
    title: 'Booking Cancelled',
    message: `"${booking.skillTitle}" cancelled. ${refundAmount} credit${refundAmount === 1 ? '' : 's'} refunded (${isFullRefund ? '100%' : '50% policy'}).`,
    createdAt: nowIso,
    read: false,
    targetRoute: '/wallet',
  };

  const nextState: AppState = {
    ...state,
    slots: state.slots.map((s) =>
      s.id === booking.slotId
        ? { ...s, isBooked: false, bookedByBookingId: undefined }
        : s
    ),
    bookings: state.bookings.map((b) =>
      b.id === booking.id
        ? {
            ...b,
            status: 'CANCELLED',
            cancelledAt: nowIso,
            refundAmount,
            refundIssued: true,
          }
        : b
    ),
    transactions: updatedTransactions,
    notifications: [notification, ...state.notifications],
  };

  return {
    success: true,
    data: { nextState, refundAmount, isFullRefund },
  };
}

export function executeCompleteSession(
  state: AppState,
  params: { bookingId: string }
): ServiceResult<{ nextState: AppState; earnedCredits: number }> {
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) {
    return { success: false, error: 'Booking record not found.' };
  }

  if (booking.mentorId !== state.currentMemberId) {
    return {
      success: false,
      error: 'Only the mentor offering this session can mark it completed.',
    };
  }

  if (booking.status !== 'BOOKED') {
    return {
      success: false,
      error: `Only active booked sessions can be completed. Current status: ${booking.status}.`,
    };
  }

  const alreadyCredited =
    booking.earningsCredited ||
    state.transactions.some(
      (tx) => tx.bookingId === booking.id && tx.type === 'MENTOR_EARNINGS'
    );
  if (alreadyCredited) {
    return {
      success: false,
      error: 'Mentor earnings have already been credited for this session.',
    };
  }

  const nowMs = getEffectiveNowMs(state);
  const sessionStartMs = parseSlotStartMs(booking.date, booking.startTime);

  if (nowMs < sessionStartMs) {
    return {
      success: false,
      error: `Early completion is not allowed. Wait until ${formatDateDisplay(booking.date)} at ${formatTimeDisplay(booking.startTime)}.`,
    };
  }

  const nowIso = new Date(nowMs).toISOString();
  const earningsEntry = createLedgerEntry({
    memberId: booking.mentorId,
    bookingId: booking.id,
    type: 'MENTOR_EARNINGS',
    description: `Mentor earnings for "${booking.skillTitle}" (${booking.id})`,
    amount: booking.credits,
    existingTransactions: state.transactions,
    createdAt: nowIso,
  });

  if (!earningsEntry.success || !earningsEntry.data) {
    return { success: false, error: earningsEntry.error };
  }

  const newNotifications: NotificationItem[] = [
    {
      id: generateId('notif'),
      memberId: booking.mentorId,
      title: 'Mentor Earnings Credited',
      message: `You earned +${booking.credits} credit${booking.credits === 1 ? '' : 's'} for completing "${booking.skillTitle}".`,
      createdAt: nowIso,
      read: false,
      targetRoute: '/wallet',
    },
    {
      id: generateId('notif'),
      memberId: booking.learnerId,
      title: 'Session Completed — Rate Mentor',
      message: `Your session "${booking.skillTitle}" is marked completed. Share a rating in My Sessions.`,
      createdAt: nowIso,
      read: false,
      targetRoute: '/sessions',
    },
  ];

  const nextState: AppState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === booking.id
        ? {
            ...b,
            status: 'COMPLETED',
            completedAt: nowIso,
            earningsCredited: true,
          }
        : b
    ),
    transactions: [earningsEntry.data, ...state.transactions],
    notifications: [...newNotifications, ...state.notifications],
  };

  return {
    success: true,
    data: { nextState, earnedCredits: booking.credits },
  };
}

export function executeCreateOffer(
  state: AppState,
  draft: NewOfferDraft
): ServiceResult<{ nextState: AppState; offer: SkillOffer }> {
  const nowMs = getEffectiveNowMs(state);
  const validation = validateOfferDraft(draft, nowMs, true);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const offerId = generateId('offer');
  const nowIso = new Date(nowMs).toISOString();

  const newOffer: SkillOffer = {
    id: offerId,
    title: draft.title.trim(),
    description: draft.description.trim(),
    mentorId: state.currentMemberId,
    category: draft.category,
    level: draft.level,
    duration: draft.duration as 30 | 60,
    creditCost: draft.creditCost,
    baseRatingSum: 0,
    baseRatingCount: 0,
    averageRating: 0,
    ratingCount: 0,
    isArchived: false,
    createdAt: nowIso,
  };

  const newSlots: TimeSlot[] = draft.slots.map((s, idx) => ({
    id: `${offerId}-slot-${idx + 1}-${Date.now()}`,
    offerId,
    date: s.date,
    startTime: s.startTime,
    isBooked: false,
  }));

  const nextState: AppState = {
    ...state,
    offers: [newOffer, ...state.offers],
    slots: [...state.slots, ...newSlots],
  };

  return { success: true, data: { nextState, offer: newOffer } };
}

export function executeUpdateOffer(
  state: AppState,
  params: {
    offerId: string;
    title: string;
    description: string;
    category: SkillOffer['category'];
    level: SkillOffer['level'];
    duration: SkillOffer['duration'];
    creditCost: number;
  }
): ServiceResult<{ nextState: AppState }> {
  const offer = state.offers.find((o) => o.id === params.offerId);
  if (!offer) {
    return { success: false, error: 'Offer not found.' };
  }
  if (offer.mentorId !== state.currentMemberId) {
    return { success: false, error: 'You can only edit your own skill offers.' };
  }

  const validation = validateOfferDraft(
    {
      title: params.title,
      description: params.description,
      category: params.category,
      level: params.level,
      duration: params.duration,
      creditCost: params.creditCost,
      slots: [],
    },
    getEffectiveNowMs(state),
    false
  );

  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const nextState: AppState = {
    ...state,
    offers: state.offers.map((o) =>
      o.id === params.offerId
        ? {
            ...o,
            title: params.title.trim(),
            description: params.description.trim(),
            category: params.category,
            level: params.level,
            duration: params.duration,
            creditCost: params.creditCost,
          }
        : o
    ),
  };

  return { success: true, data: { nextState } };
}

export function executeAddSlotToOffer(
  state: AppState,
  params: { offerId: string; date: string; startTime: string }
): ServiceResult<{ nextState: AppState; slot: TimeSlot }> {
  const offer = state.offers.find((o) => o.id === params.offerId);
  if (!offer) {
    return { success: false, error: 'Offer not found.' };
  }
  if (offer.mentorId !== state.currentMemberId) {
    return { success: false, error: 'You can only add slots to your own offers.' };
  }

  const nowMs = getEffectiveNowMs(state);
  const validation = validateNewSlotForOffer({
    date: params.date,
    startTime: params.startTime,
    offerId: params.offerId,
    existingSlots: state.slots,
    nowMs,
  });

  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const newSlot: TimeSlot = {
    id: generateId('slot'),
    offerId: params.offerId,
    date: params.date,
    startTime: params.startTime,
    isBooked: false,
  };

  const nextState: AppState = {
    ...state,
    slots: [...state.slots, newSlot],
  };

  return { success: true, data: { nextState, slot: newSlot } };
}

export function executeToggleArchiveOffer(
  state: AppState,
  params: { offerId: string }
): ServiceResult<{ nextState: AppState; isArchived: boolean }> {
  const offer = state.offers.find((o) => o.id === params.offerId);
  if (!offer) {
    return { success: false, error: 'Offer not found.' };
  }
  if (offer.mentorId !== state.currentMemberId) {
    return { success: false, error: 'You can only archive your own offers.' };
  }

  const nextArchived = !offer.isArchived;

  const nextState: AppState = {
    ...state,
    offers: state.offers.map((o) =>
      o.id === params.offerId ? { ...o, isArchived: nextArchived } : o
    ),
  };

  return { success: true, data: { nextState, isArchived: nextArchived } };
}
