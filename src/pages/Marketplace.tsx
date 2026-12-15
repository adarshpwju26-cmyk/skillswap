import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { OfferDetailModal } from '../components/OfferDetailModal';
import { SkillCard } from '../components/SkillCard';
import { useApp } from '../context/AppContext';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  SkillCategory,
  SkillLevel,
  SkillOffer,
} from '../types';
import { isFutureSlot } from '../utils/validation';

type SortOption = 'rating_desc' | 'cost_asc' | 'cost_desc';

export function Marketplace() {
  const { state, currentMember, nowMs } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | SkillCategory>('ALL');
  const [selectedLevel, setSelectedLevel] = useState<'ALL' | SkillLevel>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('rating_desc');
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);

  const openSlotsByOffer = useMemo(() => {
    const counts = new Map<string, number>();
    for (const slot of state.slots) {
      if (!slot.isBooked && isFutureSlot(slot, nowMs)) {
        counts.set(slot.offerId, (counts.get(slot.offerId) ?? 0) + 1);
      }
    }
    return counts;
  }, [state.slots, nowMs]);

  const mentorMap = useMemo(() => {
    const map = new Map<string, (typeof state.members)[number]>();
    for (const m of state.members) {
      map.set(m.id, m);
    }
    return map;
  }, [state.members]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return state.offers
      .filter((offer) => {
        if (offer.isArchived) return false;
        if (selectedCategory !== 'ALL' && offer.category !== selectedCategory) {
          return false;
        }
        if (selectedLevel !== 'ALL' && offer.level !== selectedLevel) {
          return false;
        }
        if (q) {
          const mentorName = mentorMap.get(offer.mentorId)?.name.toLowerCase() ?? '';
          const titleMatch = offer.title.toLowerCase().includes(q);
          const mentorMatch = mentorName.includes(q);
          if (!titleMatch && !mentorMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'cost_asc') return a.creditCost - b.creditCost;
        if (sortBy === 'cost_desc') return b.creditCost - a.creditCost;
        return b.averageRating - a.averageRating;
      });
  }, [
    state.offers,
    selectedCategory,
    selectedLevel,
    searchQuery,
    mentorMap,
    sortBy,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'ALL' ||
    selectedLevel !== 'ALL';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSelectedLevel('ALL');
    setSortBy('rating_desc');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#171717]">
            Skill Marketplace
          </h2>
          <p className="mt-0.5 text-sm text-[#737373]">
            Discover peer-led 30 and 60 minute sessions across campus disciplines.
          </p>
        </div>
        <p className="text-xs text-[#737373] tabular-nums">
          Showing <strong className="font-semibold text-[#171717]">{filteredOffers.length}</strong>{' '}
          of {state.offers.filter((o) => !o.isArchived).length} active offers
        </p>
      </div>

      <section className="rounded-lg border border-[#E5E7EB] bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by skill title or mentor name..."
              aria-label="Search skills by title or mentor"
              className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] pl-9 pr-3 text-sm text-[#171717] placeholder:text-[#737373] focus:border-[#6366F1] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as 'ALL' | SkillCategory)
              }
              aria-label="Filter by category"
              className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717] focus:border-[#6366F1] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {SKILL_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedLevel}
              onChange={(e) =>
                setSelectedLevel(e.target.value as 'ALL' | SkillLevel)
              }
              aria-label="Filter by level"
              className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717] focus:border-[#6366F1] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Levels</option>
              {SKILL_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort offers"
              className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-sm text-[#171717] focus:border-[#6366F1] focus:bg-white focus:outline-none"
            >
              <option value="rating_desc">Sort: Highest Rating</option>
              <option value="cost_asc">Sort: Lowest Cost</option>
              <option value="cost_desc">Sort: Highest Cost</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] pt-3 text-xs">
            <span className="text-[#737373]">
              Combined filters active
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 font-medium text-[#6366F1] hover:text-[#4338CA]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset filters</span>
            </button>
          </div>
        )}
      </section>

      {filteredOffers.length === 0 ? (
        <div className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-[#171717]">
            No matching skill offers found
          </p>
          <p className="mt-1 text-sm text-[#737373]">
            Try broadening your search terms or clearing the category and level filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#172554] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1e3a8a]"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredOffers.map((offer) => (
            <SkillCard
              key={offer.id}
              offer={offer}
              mentor={mentorMap.get(offer.mentorId)}
              openSlotCount={openSlotsByOffer.get(offer.id) ?? 0}
              isOwnOffer={offer.mentorId === currentMember.id}
              onSelect={setSelectedOffer}
            />
          ))}
        </div>
      )}

      <OfferDetailModal
        offer={selectedOffer}
        onClose={() => setSelectedOffer(null)}
      />
    </div>
  );
}
