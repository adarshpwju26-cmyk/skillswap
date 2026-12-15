import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Compass, Star } from 'lucide-react';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import { calculateCancellationRefund } from '../services/bookingService';
import { Booking, BookingStatus } from '../types';
import {
  formatDateDisplay,
  formatTimeDisplay,
  parseSlotStartMs,
} from '../utils/validation';

type TabFilter = 'ALL' | BookingStatus;

export function Sessions() {
  const { state, currentMember, nowMs, cancelBooking, submitRating } = useApp();
  const [activeTab, setActiveTab] = useState<TabFilter>('ALL');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [ratingTarget, setRatingTarget] = useState<Booking | null>(null);
  const [selectedStars, setSelectedStars] = useState<number>(5);
  const [ratingComment, setRatingComment] = useState<string>('');

  const myBookings = useMemo(() => {
    return state.bookings
      .filter(
        (b) =>
          b.learnerId === currentMember.id || b.mentorId === currentMember.id
      )
      .sort(
        (a, b) =>
          parseSlotStartMs(b.date, b.startTime) -
          parseSlotStartMs(a.date, a.startTime)
      );
  }, [state.bookings, currentMember.id]);

  const counts = useMemo(() => {
    return {
      ALL: myBookings.length,
      BOOKED: myBookings.filter((b) => b.status === 'BOOKED').length,
      COMPLETED: myBookings.filter((b) => b.status === 'COMPLETED').length,
      CANCELLED: myBookings.filter((b) => b.status === 'CANCELLED').length,
    };
  }, [myBookings]);

  const visibleBookings = useMemo(() => {
    if (activeTab === 'ALL') return myBookings;
    return myBookings.filter((b) => b.status === activeTab);
  }, [myBookings, activeTab]);

  const memberNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of state.members) {
      map.set(m.id, m.name);
    }
    return map;
  }, [state.members]);

  const ratingByBookingId = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of state.ratings) {
      map.set(r.bookingId, r.stars);
    }
    return map;
  }, [state.ratings]);

  const cancelPreview = useMemo(() => {
    if (!cancelTarget) return null;
    return calculateCancellationRefund(cancelTarget, nowMs);
  }, [cancelTarget, nowMs]);

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    const res = cancelBooking(cancelTarget.id);
    if (res.success) {
      setCancelTarget(null);
    }
  };

  const handleOpenRating = (booking: Booking) => {
    setSelectedStars(5);
    setRatingComment('');
    setRatingTarget(booking);
  };

  const handleSubmitRating = () => {
    if (!ratingTarget) return;
    const res = submitRating(ratingTarget.id, selectedStars, ratingComment);
    if (res.success) {
      setRatingTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#171717]">
            My Sessions
          </h2>
          <p className="mt-0.5 text-sm text-[#737373]">
            Track booked sessions, process cancellations, and rate completed learning sessions.
          </p>
        </div>
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-2 self-start rounded-md bg-[#172554] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1e3a8a] whitespace-nowrap"
        >
          <Compass className="h-4 w-4" />
          <span>Book Another Skill</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white p-1.5 w-fit">
        {(
          [
            { id: 'ALL', label: 'All' },
            { id: 'BOOKED', label: 'Booked' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'CANCELLED', label: 'Cancelled' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#172554] text-white'
                : 'text-[#737373] hover:bg-[#F8F9FA] hover:text-[#171717]'
            }`}
          >
            <span>{tab.label}</span>
            <span className="font-mono opacity-80 tabular-nums">
              {counts[tab.id]}
            </span>
          </button>
        ))}
      </div>

      {visibleBookings.length === 0 ? (
        <div className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-14 text-center">
          <CalendarCheck className="mx-auto h-8 w-8 text-[#737373]/50" />
          <p className="mt-3 text-base font-semibold text-[#171717]">
            No {activeTab === 'ALL' ? '' : activeTab.toLowerCase()}{' '}
            sessions found
          </p>
          <p className="mt-1 text-sm text-[#737373]">
            Sessions you book as a learner or teach as a mentor will appear here.
          </p>
          <Link
            to="/marketplace"
            className="mt-4 inline-flex items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#171717] transition-colors hover:bg-[#F8F9FA]"
          >
            Explore Skill Marketplace
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs font-medium text-[#737373]">
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Skill</th>
                  <th className="px-4 py-3">Mentor</th>
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Credits</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {visibleBookings.map((booking) => {
                  const isLearner = booking.learnerId === currentMember.id;
                  const existingRating = ratingByBookingId.get(booking.id);

                  return (
                    <tr
                      key={booking.id}
                      className="transition-colors hover:bg-[#F8F9FA]/70"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-medium text-[#172554] whitespace-nowrap tabular-nums">
                        {booking.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#171717]">
                          {booking.skillTitle}
                        </p>
                        <p className="text-xs text-[#737373]">
                          Role: {isLearner ? 'Learner' : 'Mentor'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#171717] whitespace-nowrap">
                        {memberNameMap.get(booking.mentorId) ?? 'Mentor'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#171717] whitespace-nowrap">
                        {memberNameMap.get(booking.learnerId) ?? 'Learner'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#171717] whitespace-nowrap tabular-nums">
                        <p>{formatDateDisplay(booking.date)}</p>
                        <p className="text-[#737373]">
                          {formatTimeDisplay(booking.startTime)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#737373] whitespace-nowrap tabular-nums">
                        {booking.duration} min
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#171717] whitespace-nowrap tabular-nums">
                        {booking.credits} cr
                        {booking.status === 'CANCELLED' &&
                          typeof booking.refundAmount === 'number' && (
                            <span className="block font-sans text-[11px] font-normal text-[#16A34A]">
                              +{booking.refundAmount} refunded
                            </span>
                          )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {booking.status === 'BOOKED' && isLearner && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(booking)}
                            className="rounded-md border border-[#DC2626]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#DC2626] transition-colors hover:bg-[#DC2626]/5"
                          >
                            Cancel
                          </button>
                        )}

                        {booking.status === 'BOOKED' && !isLearner && (
                          <Link
                            to="/mentor-desk"
                            className="text-xs font-medium text-[#6366F1] hover:text-[#4338CA]"
                          >
                            Manage in Desk
                          </Link>
                        )}

                        {booking.status === 'COMPLETED' && isLearner && (
                          <>
                            {existingRating ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#171717] tabular-nums">
                                <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                                Rated {existingRating}/5
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenRating(booking)}
                                className="rounded-md bg-[#172554] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1e3a8a]"
                              >
                                Rate Session
                              </button>
                            )}
                          </>
                        )}

                        {booking.status === 'COMPLETED' && !isLearner && (
                          <span className="text-xs text-[#737373]">
                            {existingRating
                              ? `Learner rated ${existingRating}/5`
                              : 'Awaiting rating'}
                          </span>
                        )}

                        {booking.status === 'CANCELLED' && (
                          <span className="text-xs text-[#737373]">Closed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Booked Session"
        subtitle={cancelTarget?.skillTitle}
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#171717] hover:bg-[#F8F9FA]"
            >
              Keep Booking
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              className="rounded-md bg-[#DC2626] px-4 py-2 text-sm font-medium text-white hover:bg-[#b91c1c]"
            >
              Confirm Cancellation
            </button>
          </>
        }
      >
        {cancelTarget && cancelPreview && (
          <div className="space-y-4 text-sm">
            <p className="text-[#525252]">
              You are cancelling booking{' '}
              <span className="font-mono font-semibold text-[#171717]">
                {cancelTarget.id}
              </span>{' '}
              scheduled for{' '}
              <span className="font-medium text-[#171717]">
                {formatDateDisplay(cancelTarget.date)} at{' '}
                {formatTimeDisplay(cancelTarget.startTime)}
              </span>
              .
            </p>

            <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#737373]">
                <span>Cancellation Policy Applied</span>
                <span className="font-medium text-[#171717]">
                  {cancelPreview.isFullRefund
                    ? '2+ hours notice (100%)'
                    : 'Under 2 hours notice (50% rounded down)'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#737373]">
                <span>Original Credit Cost</span>
                <span className="font-mono tabular-nums text-[#171717]">
                  {cancelTarget.credits} credits
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2 text-sm font-semibold">
                <span className="text-[#171717]">Refund to Wallet</span>
                <span className="font-mono text-[#16A34A] tabular-nums">
                  +{cancelPreview.refundAmount} credit
                  {cancelPreview.refundAmount === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#737373]">
              The original time slot will immediately reopen in the marketplace for other learners.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(ratingTarget)}
        onClose={() => setRatingTarget(null)}
        title="Rate Completed Session"
        subtitle={ratingTarget?.skillTitle}
        footer={
          <>
            <button
              type="button"
              onClick={() => setRatingTarget(null)}
              className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#171717] hover:bg-[#F8F9FA]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmitRating}
              className="rounded-md bg-[#172554] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e3a8a]"
            >
              Submit Rating
            </button>
          </>
        }
      >
        {ratingTarget && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-[#737373]">
                Mentor: {memberNameMap.get(ratingTarget.mentorId)}
              </p>
              <p className="mt-3 text-sm font-medium text-[#171717]">
                How was your learning session?
              </p>
              <div className="mt-2 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= selectedStars;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSelectedStars(star)}
                      aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                      className={`flex h-10 w-10 items-center justify-center rounded-md border transition-colors ${
                        active
                          ? 'border-[#D97706] bg-[#D97706]/10'
                          : 'border-[#E5E7EB] bg-white hover:bg-[#F8F9FA]'
                      }`}
                    >
                      <Star
                        className={`h-5 w-5 ${
                          active
                            ? 'fill-[#D97706] text-[#D97706]'
                            : 'text-[#737373]'
                        }`}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 font-mono text-sm font-semibold text-[#171717] tabular-nums">
                  {selectedStars}.0 / 5.0
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="rating-comment"
                className="block text-xs font-medium text-[#171717]"
              >
                Written Feedback (Optional)
              </label>
              <textarea
                id="rating-comment"
                rows={3}
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder="Share what helped you most in this session..."
                className="mt-1.5 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] p-3 text-sm text-[#171717] placeholder:text-[#737373] focus:border-[#6366F1] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
