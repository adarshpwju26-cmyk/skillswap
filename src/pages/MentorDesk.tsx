import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Archive,
  CalendarPlus,
  CheckCircle2,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  SessionDuration,
  SkillCategory,
  SkillLevel,
  SkillOffer,
} from '../types';
import {
  formatDateDisplay,
  formatTimeDisplay,
  isFutureSlot,
  parseSlotStartMs,
} from '../utils/validation';

function getTomorrowLocalDate(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function MentorDesk() {
  const {
    state,
    currentMember,
    nowMs,
    createOffer,
    updateOffer,
    addSlotToOffer,
    toggleArchiveOffer,
    completeSession,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'offers' | 'bookings'>('offers');
  const [showArchived, setShowArchived] = useState(false);

  // Create Offer Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState<SkillCategory>('Web Development');
  const [newLevel, setNewLevel] = useState<SkillLevel>('Intermediate');
  const [newDuration, setNewDuration] = useState<SessionDuration>(60);
  const [newCost, setNewCost] = useState<number>(3);
  const [newSlots, setNewSlots] = useState<Array<{ date: string; startTime: string }>>([
    { date: getTomorrowLocalDate(), startTime: '15:00' },
  ]);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit Offer Modal State
  const [editTarget, setEditTarget] = useState<SkillOffer | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState<SkillCategory>('Web Development');
  const [editLevel, setEditLevel] = useState<SkillLevel>('Intermediate');
  const [editDuration, setEditDuration] = useState<SessionDuration>(60);
  const [editCost, setEditCost] = useState<number>(3);
  const [editError, setEditError] = useState<string | null>(null);

  // Add Slot Modal State
  const [slotModalOffer, setSlotModalOffer] = useState<SkillOffer | null>(null);
  const [slotDate, setSlotDate] = useState(getTomorrowLocalDate());
  const [slotTime, setSlotTime] = useState('16:00');
  const [slotError, setSlotError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setCreateModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const myOffers = useMemo(() => {
    return state.offers.filter(
      (o) => o.mentorId === currentMember.id && (showArchived || !o.isArchived)
    );
  }, [state.offers, currentMember.id, showArchived]);

  const myIncomingBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.mentorId === currentMember.id)
      .sort(
        (a, b) =>
          parseSlotStartMs(a.date, a.startTime) -
          parseSlotStartMs(b.date, b.startTime)
      );
  }, [state.bookings, currentMember.id]);

  const memberNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of state.members) {
      map.set(m.id, m.name);
    }
    return map;
  }, [state.members]);

  const handleOpenCreateModal = () => {
    setNewTitle('');
    setNewDescription('');
    setNewCategory('Web Development');
    setNewLevel('Intermediate');
    setNewDuration(60);
    setNewCost(3);
    setNewSlots([{ date: getTomorrowLocalDate(), startTime: '15:00' }]);
    setCreateError(null);
    setCreateModalOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createOffer({
      title: newTitle,
      description: newDescription,
      category: newCategory,
      level: newLevel,
      duration: newDuration,
      creditCost: newCost,
      slots: newSlots,
    });
    if (!res.success) {
      setCreateError(res.error ?? 'Failed to publish skill offer.');
      return;
    }
    setCreateModalOpen(false);
  };

  const handleOpenEditModal = (offer: SkillOffer) => {
    setEditTarget(offer);
    setEditTitle(offer.title);
    setEditDescription(offer.description);
    setEditCategory(offer.category);
    setEditLevel(offer.level);
    setEditDuration(offer.duration);
    setEditCost(offer.creditCost);
    setEditError(null);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const res = updateOffer({
      offerId: editTarget.id,
      title: editTitle,
      description: editDescription,
      category: editCategory,
      level: editLevel,
      duration: editDuration,
      creditCost: editCost,
    });
    if (!res.success) {
      setEditError(res.error ?? 'Failed to update offer.');
      return;
    }
    setEditTarget(null);
  };

  const handleAddSlotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotModalOffer) return;
    const res = addSlotToOffer(slotModalOffer.id, slotDate, slotTime);
    if (!res.success) {
      setSlotError(res.error ?? 'Invalid time slot.');
      return;
    }
    setSlotError(null);
  };

  const modalOfferSlots = useMemo(() => {
    if (!slotModalOffer) return [];
    return state.slots
      .filter((s) => s.offerId === slotModalOffer.id)
      .sort(
        (a, b) =>
          parseSlotStartMs(a.date, a.startTime) -
          parseSlotStartMs(b.date, b.startTime)
      );
  }, [slotModalOffer, state.slots]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#171717]">
            Mentor Desk
          </h2>
          <p className="mt-0.5 text-sm text-[#737373]">
            Publish skill offers, manage open time slots, and complete learner sessions to earn credits.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-md bg-[#172554] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1e3a8a] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Create Skill Offer</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white p-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('offers')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'offers'
                ? 'bg-[#172554] text-white'
                : 'text-[#737373] hover:bg-[#F8F9FA] hover:text-[#171717]'
            }`}
          >
            <span>My Skill Offers</span>
            <span className="font-mono opacity-80 tabular-nums">
              {state.offers.filter((o) => o.mentorId === currentMember.id && !o.isArchived).length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'bookings'
                ? 'bg-[#172554] text-white'
                : 'text-[#737373] hover:bg-[#F8F9FA] hover:text-[#171717]'
            }`}
          >
            <span>Incoming Bookings</span>
            <span className="font-mono opacity-80 tabular-nums">
              {myIncomingBookings.length}
            </span>
          </button>
        </div>

        {activeTab === 'offers' && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#525252]">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="h-4 w-4 rounded border-[#E5E7EB] accent-[#172554]"
            />
            <span>Show archived offers</span>
          </label>
        )}
      </div>

      {activeTab === 'offers' ? (
        myOffers.length === 0 ? (
          <div className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-14 text-center">
            <p className="text-base font-semibold text-[#171717]">
              No active skill offers yet
            </p>
            <p className="mt-1 text-sm text-[#737373]">
              Create your first skill offer and add future time slots to start earning credits.
            </p>
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#172554] px-4 py-2 text-xs font-medium text-white hover:bg-[#1e3a8a]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Skill Offer</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {myOffers.map((offer) => {
              const offerSlots = state.slots.filter(
                (s) => s.offerId === offer.id
              );
              const openSlots = offerSlots.filter(
                (s) => !s.isBooked && isFutureSlot(s, nowMs)
              );

              return (
                <div
                  key={offer.id}
                  className="rounded-lg border border-[#E5E7EB] bg-white p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#737373]">
                        <span className="font-medium text-[#172554]">
                          {offer.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{offer.level}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{offer.duration} min</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-[#171717] tabular-nums">
                          {offer.creditCost} credits
                        </span>
                        {offer.isArchived && <StatusBadge status="ARCHIVED" />}
                        {!offer.isArchived && openSlots.length === 0 && (
                          <StatusBadge status="FULLY_BOOKED" />
                        )}
                      </div>

                      <h3 className="text-base font-semibold text-[#171717]">
                        {offer.title}
                      </h3>
                      <p className="max-w-3xl text-sm text-[#737373]">
                        {offer.description}
                      </p>

                      <div className="pt-1 text-xs text-[#737373] tabular-nums">
                        Open future slots:{' '}
                        <strong className="font-semibold text-[#171717]">
                          {openSlots.length}
                        </strong>{' '}
                        · Total slots configured: {offerSlots.length}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSlotError(null);
                          setSlotModalOffer(offer);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#171717] transition-colors hover:bg-[#F8F9FA]"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 text-[#6366F1]" />
                        <span>Slots ({openSlots.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(offer)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#171717] transition-colors hover:bg-[#F8F9FA]"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#737373]" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleArchiveOffer(offer.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#525252] transition-colors hover:bg-[#F8F9FA]"
                      >
                        {offer.isArchived ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5 text-[#16A34A]" />
                            <span>Restore</span>
                          </>
                        ) : (
                          <>
                            <Archive className="h-3.5 w-3.5 text-[#737373]" />
                            <span>Archive</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : myIncomingBookings.length === 0 ? (
        <div className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-14 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[#737373]/50" />
          <p className="mt-3 text-base font-semibold text-[#171717]">
            No incoming bookings yet
          </p>
          <p className="mt-1 text-sm text-[#737373]">
            When peers book your skill offers, their sessions will appear here sorted by start time.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs font-medium text-[#737373]">
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Skill</th>
                  <th className="px-4 py-3">Session Date</th>
                  <th className="px-4 py-3">Start Time</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {myIncomingBookings.map((booking) => {
                  const startMs = parseSlotStartMs(booking.date, booking.startTime);
                  const canCompleteNow =
                    booking.status === 'BOOKED' && nowMs >= startMs;

                  return (
                    <tr
                      key={booking.id}
                      className="transition-colors hover:bg-[#F8F9FA]/70"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-medium text-[#172554] whitespace-nowrap tabular-nums">
                        {booking.id}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#171717] whitespace-nowrap">
                        {memberNameMap.get(booking.learnerId) ?? 'Student'}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-[#171717]">
                        {booking.skillTitle}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#171717] whitespace-nowrap tabular-nums">
                        {formatDateDisplay(booking.date)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#737373] whitespace-nowrap tabular-nums">
                        {formatTimeDisplay(booking.startTime)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#737373] whitespace-nowrap tabular-nums">
                        {booking.duration} min · {booking.credits} cr
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {booking.status === 'BOOKED' ? (
                          <button
                            type="button"
                            onClick={() => completeSession(booking.id)}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                              canCompleteNow
                                ? 'bg-[#16A34A] text-white hover:bg-[#15803D]'
                                : 'border border-[#E5E7EB] bg-[#F8F9FA] text-[#737373] hover:text-[#171717]'
                            }`}
                            title={
                              canCompleteNow
                                ? 'Mark session completed and receive credits'
                                : 'Early completion blocked until session start time'
                            }
                          >
                            Mark Completed
                          </button>
                        ) : booking.status === 'COMPLETED' ? (
                          <span className="font-mono text-xs font-medium text-[#16A34A] tabular-nums">
                            +{booking.credits} cr earned
                          </span>
                        ) : (
                          <span className="text-xs text-[#737373]">Cancelled</span>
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
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create New Skill Offer"
        subtitle="Publish a peer learning session with at least one future time slot."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#171717] hover:bg-[#F8F9FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-offer-form"
              className="rounded-md bg-[#172554] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e3a8a]"
            >
              Publish Offer
            </button>
          </>
        }
      >
        <form
          id="create-offer-form"
          onSubmit={handleCreateSubmit}
          className="space-y-4"
        >
          {createError && (
            <div className="rounded-md border border-[#DC2626]/25 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs text-[#B91C1C]">
              {createError}
            </div>
          )}

          <div>
            <label
              htmlFor="offer-title"
              className="block text-xs font-medium text-[#171717]"
            >
              Skill Title
            </label>
            <input
              id="offer-title"
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Responsive CSS Grid Layouts"
              className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717] focus:border-[#6366F1] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="offer-desc"
              className="block text-xs font-medium text-[#171717]"
            >
              Description
            </label>
            <textarea
              id="offer-desc"
              rows={3}
              required
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Outline what learners will build or practice during the session..."
              className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] p-3 text-sm text-[#171717] focus:border-[#6366F1] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="offer-cat"
                className="block text-xs font-medium text-[#171717]"
              >
                Category
              </label>
              <select
                id="offer-cat"
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as SkillCategory)
                }
                className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717] focus:border-[#6366F1] focus:bg-white focus:outline-none"
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="offer-lvl"
                className="block text-xs font-medium text-[#171717]"
              >
                Level
              </label>
              <select
                id="offer-lvl"
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as SkillLevel)}
                className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717] focus:border-[#6366F1] focus:bg-white focus:outline-none"
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="offer-dur"
                className="block text-xs font-medium text-[#171717]"
              >
                Duration
              </label>
              <select
                id="offer-dur"
                value={newDuration}
                onChange={(e) =>
                  setNewDuration(Number(e.target.value) as SessionDuration)
                }
                className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717] focus:border-[#6366F1] focus:bg-white focus:outline-none"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="offer-cost"
                className="block text-xs font-medium text-[#171717]"
              >
                Credit Cost (1–5)
              </label>
              <select
                id="offer-cost"
                value={newCost}
                onChange={(e) => setNewCost(Number(e.target.value))}
                className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717] focus:border-[#6366F1] focus:bg-white focus:outline-none"
              >
                {[1, 2, 3, 4, 5].map((c) => (
                  <option key={c} value={c}>
                    {c} {c === 1 ? 'credit' : 'credits'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-[#E5E7EB] pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#171717]">
                Future Available Slots
              </span>
              <button
                type="button"
                onClick={() =>
                  setNewSlots((prev) => [
                    ...prev,
                    { date: getTomorrowLocalDate(), startTime: '17:00' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6366F1] hover:text-[#4338CA]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Slot</span>
              </button>
            </div>

            <div className="mt-2.5 space-y-2">
              {newSlots.map((slot, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="date"
                    required
                    value={slot.date}
                    onChange={(e) =>
                      setNewSlots((prev) =>
                        prev.map((s, idx) =>
                          idx === index ? { ...s, date: e.target.value } : s
                        )
                      )
                    }
                    className="h-9 flex-1 rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 text-xs text-[#171717]"
                  />
                  <input
                    type="time"
                    required
                    value={slot.startTime}
                    onChange={(e) =>
                      setNewSlots((prev) =>
                        prev.map((s, idx) =>
                          idx === index
                            ? { ...s, startTime: e.target.value }
                            : s
                        )
                      )
                    }
                    className="h-9 w-32 rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 text-xs text-[#171717]"
                  />
                  {newSlots.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setNewSlots((prev) =>
                          prev.filter((_, idx) => idx !== index)
                        )
                      }
                      aria-label="Remove slot"
                      className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E7EB] text-[#737373] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Skill Offer"
        subtitle={editTarget?.title}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#171717] hover:bg-[#F8F9FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-offer-form"
              className="rounded-md bg-[#172554] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e3a8a]"
            >
              Save Changes
            </button>
          </>
        }
      >
        <form
          id="edit-offer-form"
          onSubmit={handleEditSubmit}
          className="space-y-4"
        >
          {editError && (
            <div className="rounded-md border border-[#DC2626]/25 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs text-[#B91C1C]">
              {editError}
            </div>
          )}

          <div>
            <label
              htmlFor="edit-title"
              className="block text-xs font-medium text-[#171717]"
            >
              Skill Title
            </label>
            <input
              id="edit-title"
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717]"
            />
          </div>

          <div>
            <label
              htmlFor="edit-desc"
              className="block text-xs font-medium text-[#171717]"
            >
              Description
            </label>
            <textarea
              id="edit-desc"
              rows={3}
              required
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] p-3 text-sm text-[#171717]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-cat"
                className="block text-xs font-medium text-[#171717]"
              >
                Category
              </label>
              <select
                id="edit-cat"
                value={editCategory}
                onChange={(e) =>
                  setEditCategory(e.target.value as SkillCategory)
                }
                className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717]"
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-lvl"
                className="block text-xs font-medium text-[#171717]"
              >
                Level
              </label>
              <select
                id="edit-lvl"
                value={editLevel}
                onChange={(e) => setEditLevel(e.target.value as SkillLevel)}
                className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717]"
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-dur"
                className="block text-xs font-medium text-[#171717]"
              >
                Duration
              </label>
              <select
                id="edit-dur"
                value={editDuration}
                onChange={(e) =>
                  setEditDuration(Number(e.target.value) as SessionDuration)
                }
                className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717]"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-cost"
                className="block text-xs font-medium text-[#171717]"
              >
                Credit Cost (1–5)
              </label>
              <select
                id="edit-cost"
                value={editCost}
                onChange={(e) => setEditCost(Number(e.target.value))}
                className="mt-1 h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717]"
              >
                {[1, 2, 3, 4, 5].map((c) => (
                  <option key={c} value={c}>
                    {c} {c === 1 ? 'credit' : 'credits'}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(slotModalOffer)}
        onClose={() => setSlotModalOffer(null)}
        title="Manage Available Slots"
        subtitle={slotModalOffer?.title}
        maxWidthClass="max-w-lg"
        footer={
          <button
            type="button"
            onClick={() => setSlotModalOffer(null)}
            className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#171717] hover:bg-[#F8F9FA]"
          >
            Done
          </button>
        }
      >
        <div className="space-y-5">
          <form onSubmit={handleAddSlotSubmit} className="space-y-3">
            <p className="text-xs font-semibold text-[#171717]">
              Add New Future Slot
            </p>
            {slotError && (
              <div className="rounded-md border border-[#DC2626]/25 bg-[#DC2626]/5 px-3 py-2 text-xs text-[#B91C1C]">
                {slotError}
              </div>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="date"
                required
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                aria-label="Slot date"
                className="h-9 flex-1 rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 text-xs text-[#171717]"
              />
              <input
                type="time"
                required
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                aria-label="Slot start time"
                className="h-9 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 text-xs text-[#171717] sm:w-32"
              />
              <button
                type="submit"
                className="h-9 rounded-md bg-[#172554] px-3.5 text-xs font-medium text-white hover:bg-[#1e3a8a] whitespace-nowrap"
              >
                Add Slot
              </button>
            </div>
          </form>

          <div className="border-t border-[#E5E7EB] pt-4">
            <p className="text-xs font-semibold text-[#171717]">
              Configured Slots ({modalOfferSlots.length})
            </p>
            {modalOfferSlots.length === 0 ? (
              <p className="mt-2 text-xs text-[#737373]">
                No slots added yet. Add a future slot above to open bookings.
              </p>
            ) : (
              <div className="mt-2.5 divide-y divide-[#E5E7EB] rounded-md border border-[#E5E7EB]">
                {modalOfferSlots.map((slot) => {
                  const future = isFutureSlot(slot, nowMs);
                  return (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#171717]">
                          {formatDateDisplay(slot.date)}
                        </p>
                        <p className="text-[#737373] tabular-nums">
                          {formatTimeDisplay(slot.startTime)}
                        </p>
                      </div>
                      {slot.isBooked ? (
                        <StatusBadge status="BOOKED" />
                      ) : future ? (
                        <StatusBadge status="AVAILABLE" />
                      ) : (
                        <span className="text-xs text-[#737373]">Elapsed</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
