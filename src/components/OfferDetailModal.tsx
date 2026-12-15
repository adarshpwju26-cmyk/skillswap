import { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Coins, Star, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SkillOffer } from '../types';
import {
  formatDateDisplay,
  formatTimeDisplay,
  isFutureSlot,
  parseSlotStartMs,
  validateBookingRequest,
} from '../utils/validation';
import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';

interface OfferDetailModalProps {
  offer: SkillOffer | null;
  onClose: () => void;
}

export function OfferDetailModal({ offer, onClose }: OfferDetailModalProps) {
  const { state, currentMember, wallet, nowMs, bookSession } = useApp();
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const mentor = useMemo(
    () => state.members.find((m) => m.id === offer?.mentorId),
    [state.members, offer?.mentorId]
  );

  const openSlots = useMemo(() => {
    if (!offer) return [];
    return state.slots
      .filter(
        (s) =>
          s.offerId === offer.id && !s.isBooked && isFutureSlot(s, nowMs)
      )
      .sort(
        (a, b) =>
          parseSlotStartMs(a.date, a.startTime) -
          parseSlotStartMs(b.date, b.startTime)
      );
  }, [offer, state.slots, nowMs]);

  const offerReviews = useMemo(() => {
    if (!offer) return [];
    return state.ratings.filter((r) => r.offerId === offer.id);
  }, [offer, state.ratings]);

  useEffect(() => {
    setValidationError(null);
    if (openSlots.length > 0) {
      setSelectedSlotId(openSlots[0].id);
    } else {
      setSelectedSlotId('');
    }
  }, [offer?.id, openSlots]);

  if (!offer) return null;

  const isOwnOffer = offer.mentorId === currentMember.id;
  const selectedSlot = openSlots.find((s) => s.id === selectedSlotId);

  const liveValidation = validateBookingRequest({
    offer,
    slot: selectedSlot,
    learnerId: currentMember.id,
    learnerBalance: wallet.currentBalance,
    bookings: state.bookings,
    nowMs,
  });

  const handleBook = () => {
    if (!selectedSlot) {
      setValidationError('Please select an available future time slot.');
      return;
    }
    const result = bookSession(offer.id, selectedSlot.id);
    if (!result.success) {
      setValidationError(result.error ?? 'Could not complete booking.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      isOpen={Boolean(offer)}
      onClose={onClose}
      title={offer.title}
      subtitle={`${offer.category} · ${offer.level} · ${offer.duration} minutes`}
      maxWidthClass="max-w-xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F8F9FA]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleBook}
            disabled={isOwnOffer || openSlots.length === 0 || !selectedSlot}
            className="rounded-md bg-[#172554] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1e3a8a] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isOwnOffer
              ? 'Your Own Offer'
              : openSlots.length === 0
              ? 'Fully Booked'
              : `Confirm Booking (${offer.creditCost} ${
                  offer.creditCost === 1 ? 'Credit' : 'Credits'
                })`}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-4">
          <div className="flex items-center gap-3 min-w-0">
            {mentor?.avatarUrl ? (
              <img
                src={mentor.avatarUrl}
                alt={mentor.name}
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-full border border-[#E5E7EB] object-cover shrink-0"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#172554] text-sm font-semibold text-white">
                {mentor?.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-[#171717]">
                  {mentor?.name}
                </p>
                {isOwnOffer && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6366F1]">
                    <UserCheck className="h-3.5 w-3.5" />
                    Mentor
                  </span>
                )}
              </div>
              <p className="text-xs text-[#737373]">
                {mentor?.role} · {mentor?.department}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="inline-flex items-center gap-1 text-sm font-semibold text-[#171717] tabular-nums">
              <Star className="h-4 w-4 fill-[#D97706] text-[#D97706]" />
              {offer.ratingCount > 0 ? offer.averageRating.toFixed(1) : 'New'}
            </div>
            <p className="text-xs text-[#737373]">
              {offer.ratingCount} review{offer.ratingCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wide text-[#737373]">
            Session Overview
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#171717]">
            {offer.description}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 border-y border-[#E5E7EB] py-3.5 text-sm">
          <div>
            <span className="flex items-center gap-1.5 text-xs text-[#737373]">
              <Clock className="h-3.5 w-3.5" />
              Duration
            </span>
            <p className="mt-1 font-medium text-[#171717] tabular-nums">
              {offer.duration} min
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1.5 text-xs text-[#737373]">
              <Coins className="h-3.5 w-3.5" />
              Credit Cost
            </span>
            <p className="mt-1 font-mono font-semibold text-[#172554] tabular-nums">
              {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1.5 text-xs text-[#737373]">
              <Calendar className="h-3.5 w-3.5" />
              Your Balance
            </span>
            <p className="mt-1 font-mono font-semibold text-[#171717] tabular-nums">
              {wallet.currentBalance} credits
            </p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#171717]">
              Available Future Slots
            </h3>
            {openSlots.length === 0 ? (
              <StatusBadge status="FULLY_BOOKED" />
            ) : (
              <span className="text-xs text-[#737373] tabular-nums">
                {openSlots.length} open
              </span>
            )}
          </div>

          {openSlots.length === 0 ? (
            <div className="mt-2.5 rounded-lg border border-dashed border-[#E5E7EB] bg-[#F8F9FA] p-4 text-center">
              <p className="text-sm font-medium text-[#171717]">
                No open time slots right now
              </p>
              <p className="mt-0.5 text-xs text-[#737373]">
                This skill is currently fully booked. Check back later or explore another mentor.
              </p>
            </div>
          ) : (
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {openSlots.map((slot) => {
                const isSelected = slot.id === selectedSlotId;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => {
                      setSelectedSlotId(slot.id);
                      setValidationError(null);
                    }}
                    className={`flex items-center justify-between rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors ${
                      isSelected
                        ? 'border-[#6366F1] bg-[#6366F1]/5 text-[#172554]'
                        : 'border-[#E5E7EB] bg-white text-[#171717] hover:border-[#6366F1]/40'
                    }`}
                  >
                    <div>
                      <p className="font-medium">{formatDateDisplay(slot.date)}</p>
                      <p className="text-xs text-[#737373] tabular-nums">
                        {formatTimeDisplay(slot.startTime)} · {offer.duration}m
                      </p>
                    </div>
                    <span
                      className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? 'border-[#6366F1] bg-[#6366F1]'
                          : 'border-[#E5E7EB]'
                      }`}
                    >
                      {isSelected && (
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {(validationError || (!liveValidation.valid && openSlots.length > 0)) && (
          <div className="rounded-md border border-[#DC2626]/25 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs text-[#B91C1C]">
            {validationError ?? liveValidation.error}
          </div>
        )}

        {offerReviews.length > 0 && (
          <div className="border-t border-[#E5E7EB] pt-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#737373]">
              Recent Learner Feedback
            </h3>
            <div className="mt-2.5 space-y-2.5">
              {offerReviews.slice(0, 3).map((review) => {
                const reviewer = state.members.find(
                  (m) => m.id === review.learnerId
                );
                return (
                  <div
                    key={review.id}
                    className="rounded-md border border-[#E5E7EB] bg-[#F8F9FA] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[#171717]">
                        {reviewer?.name ?? 'Student'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#171717] tabular-nums">
                        <Star className="h-3 w-3 fill-[#D97706] text-[#D97706]" />
                        {review.stars}.0
                      </span>
                    </div>
                    {review.comment && (
                      <p className="mt-1 text-[#737373]">{review.comment}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
