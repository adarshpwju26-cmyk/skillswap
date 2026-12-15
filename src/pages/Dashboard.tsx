import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Plus,
  Wallet,
} from 'lucide-react';
import { OfferDetailModal } from '../components/OfferDetailModal';
import { SkillCard } from '../components/SkillCard';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import { SkillOffer } from '../types';
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  formatTimeDisplay,
  isFutureSlot,
  parseSlotStartMs,
} from '../utils/validation';

export function Dashboard() {
  const { state, currentMember, wallet, nowMs } = useApp();
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);

  const memberBookings = useMemo(
    () =>
      state.bookings.filter(
        (b) =>
          b.learnerId === currentMember.id || b.mentorId === currentMember.id
      ),
    [state.bookings, currentMember.id]
  );

  const activeBookingsCount = useMemo(
    () =>
      memberBookings.filter(
        (b) => b.learnerId === currentMember.id && b.status === 'BOOKED'
      ).length,
    [memberBookings, currentMember.id]
  );

  const completedSessionsCount = useMemo(
    () => memberBookings.filter((b) => b.status === 'COMPLETED').length,
    [memberBookings]
  );

  const skillsOfferedCount = useMemo(
    () =>
      state.offers.filter(
        (o) => o.mentorId === currentMember.id && !o.isArchived
      ).length,
    [state.offers, currentMember.id]
  );

  const upcomingSessions = useMemo(
    () =>
      memberBookings
        .filter((b) => b.status === 'BOOKED')
        .sort(
          (a, b) =>
            parseSlotStartMs(a.date, a.startTime) -
            parseSlotStartMs(b.date, b.startTime)
        )
        .slice(0, 5),
    [memberBookings]
  );

  const openSlotsByOffer = useMemo(() => {
    const counts = new Map<string, number>();
    for (const slot of state.slots) {
      if (!slot.isBooked && isFutureSlot(slot, nowMs)) {
        counts.set(slot.offerId, (counts.get(slot.offerId) ?? 0) + 1);
      }
    }
    return counts;
  }, [state.slots, nowMs]);

  const recommendedOffers = useMemo(() => {
    return state.offers
      .filter(
        (o) =>
          !o.isArchived &&
          o.mentorId !== currentMember.id &&
          (openSlotsByOffer.get(o.id) ?? 0) > 0
      )
      .sort((a, b) => b.averageRating - a.averageRating)
      .slice(0, 3);
  }, [state.offers, currentMember.id, openSlotsByOffer]);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#737373]">
              <span>Peer Skill Exchange &amp; Time-Credit Platform</span>
              <span aria-hidden="true">·</span>
              <span>
                Roll No:{' '}
                <strong className="font-mono font-semibold text-[#172554] tabular-nums">
                  2601030110
                </strong>
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#171717]">
              Welcome back, {currentMember.name}
            </h2>
            <p className="text-sm text-[#737373]">
              Share What You Know. Learn What You Love.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 rounded-md bg-[#172554] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1e3a8a] whitespace-nowrap"
            >
              <Compass className="h-4 w-4" />
              <span>Explore Skills</span>
            </Link>
            <Link
              to="/mentor-desk?create=1"
              className="inline-flex items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F8F9FA] whitespace-nowrap"
            >
              <Plus className="h-4 w-4 text-[#6366F1]" />
              <span>Offer a Skill</span>
            </Link>
            <Link
              to="/wallet"
              className="inline-flex items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F8F9FA] whitespace-nowrap"
            >
              <Wallet className="h-4 w-4 text-[#737373]" />
              <span>View Wallet</span>
            </Link>
          </div>
        </div>
      </section>

      <section
        aria-label="Key Metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-medium text-[#737373]">
            Current Credit Balance
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#172554] tabular-nums">
            {wallet.currentBalance}
            <span className="ml-1.5 text-xs font-normal text-[#737373]">
              credits
            </span>
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            Started with 10 · {wallet.totalEarned} earned
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-medium text-[#737373]">
            Active Learner Bookings
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#171717] tabular-nums">
            {activeBookingsCount}
            <span className="ml-1.5 text-xs font-normal text-[#737373]">
              / 3 max
            </span>
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            Scheduled upcoming sessions
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-medium text-[#737373]">
            Sessions Completed
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#171717] tabular-nums">
            {completedSessionsCount}
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            Across learning and teaching
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-medium text-[#737373]">
            Skills Offered
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#171717] tabular-nums">
            {skillsOfferedCount}
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            Active in Skill Marketplace
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-lg border border-[#E5E7EB] bg-white lg:col-span-3">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
            <div>
              <h3 className="text-base font-semibold text-[#171717]">
                Upcoming Sessions
              </h3>
              <p className="text-xs text-[#737373]">
                Sessions you are attending or mentoring
              </p>
            </div>
            <Link
              to="/sessions"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6366F1] hover:text-[#4338CA]"
            >
              <span>All sessions</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {upcomingSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <Calendar className="h-8 w-8 text-[#737373]/50" />
              <p className="mt-3 text-sm font-medium text-[#171717]">
                No upcoming sessions booked
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#737373]">
                Browse peer-led sessions in the marketplace and book a future time slot using your credits.
              </p>
              <Link
                to="/marketplace"
                className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-medium text-[#171717] transition-colors hover:bg-[#F8F9FA]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#6366F1]" />
                <span>Browse Marketplace</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {upcomingSessions.map((session) => {
                const isMentor = session.mentorId === currentMember.id;
                const peer = state.members.find(
                  (m) => m.id === (isMentor ? session.learnerId : session.mentorId)
                );
                return (
                  <div
                    key={session.id}
                    className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#737373]">
                        <span className="font-medium text-[#172554]">
                          {isMentor ? 'Teaching' : 'Learning'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {session.id}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-sm font-medium text-[#171717]">
                        {session.skillTitle}
                      </p>
                      <p className="text-xs text-[#737373]">
                        {isMentor ? 'Learner: ' : 'Mentor: '}
                        {peer?.name ?? 'Peer'} ·{' '}
                        {formatDateDisplay(session.date)} at{' '}
                        {formatTimeDisplay(session.startTime)} ({session.duration}m)
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs font-semibold text-[#171717] tabular-nums">
                        {session.credits} cr
                      </span>
                      <StatusBadge status={session.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
            <div>
              <h3 className="text-base font-semibold text-[#171717]">
                Recent Transactions
              </h3>
              <p className="text-xs text-[#737373]">
                Time-credit ledger activity
              </p>
            </div>
            <Link
              to="/wallet"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6366F1] hover:text-[#4338CA]"
            >
              <span>Full ledger</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {wallet.memberTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <CheckCircle2 className="h-8 w-8 text-[#737373]/50" />
              <p className="mt-3 text-sm font-medium text-[#171717]">
                10 starting credits available
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#737373]">
                Booking deductions, cancellation refunds, and mentor earnings will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {wallet.memberTransactions.slice(0, 5).map((tx) => {
                const isPositive = tx.amount > 0;
                return (
                  <div
                    key={tx.id}
                    className="flex items-start justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#171717]">
                        {tx.description}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#737373]">
                        {formatDateTimeDisplay(tx.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                        isPositive ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {isPositive ? `+${tx.amount}` : tx.amount} cr
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#171717]">
              Recommended Skills
            </h3>
            <p className="text-xs text-[#737373]">
              Highest-rated peer sessions with open future slots
            </p>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#6366F1] hover:text-[#4338CA]"
          >
            <span>View all offers</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {recommendedOffers.map((offer) => (
            <SkillCard
              key={offer.id}
              offer={offer}
              mentor={state.members.find((m) => m.id === offer.mentorId)}
              openSlotCount={openSlotsByOffer.get(offer.id) ?? 0}
              isOwnOffer={offer.mentorId === currentMember.id}
              onSelect={setSelectedOffer}
            />
          ))}
        </div>
      </section>

      <OfferDetailModal
        offer={selectedOffer}
        onClose={() => setSelectedOffer(null)}
      />
    </div>
  );
}
