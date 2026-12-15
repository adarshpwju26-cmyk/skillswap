import { Star } from 'lucide-react';
import { Member, SkillOffer } from '../types';
import { StatusBadge } from './StatusBadge';

interface SkillCardProps {
  offer: SkillOffer;
  mentor: Member | undefined;
  openSlotCount: number;
  isOwnOffer: boolean;
  onSelect: (offer: SkillOffer) => void;
}

export function SkillCard({
  offer,
  mentor,
  openSlotCount,
  isOwnOffer,
  onSelect,
}: SkillCardProps) {
  const isFullyBooked = openSlotCount === 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(offer)}
      className="group flex h-full w-full flex-col justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 text-left transition-colors duration-150 hover:border-[#6366F1]/50 hover:bg-white"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-[#737373]">
          <div className="flex min-w-0 items-center gap-1.5 truncate">
            <span className="font-medium text-[#172554]">{offer.category}</span>
            <span aria-hidden="true">·</span>
            <span>{offer.level}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{offer.duration}m</span>
          </div>
          {isFullyBooked && <StatusBadge status="FULLY_BOOKED" />}
        </div>

        <h3 className="mt-2.5 text-base font-semibold leading-snug text-[#171717] group-hover:text-[#172554]">
          {offer.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#737373]">
          {offer.description}
        </p>
      </div>

      <div className="mt-5">
        <div className="flex items-center gap-2.5">
          {mentor?.avatarUrl ? (
            <img
              src={mentor.avatarUrl}
              alt={mentor.name}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-full border border-[#E5E7EB] object-cover shrink-0"
            />
          ) : (
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#172554]/10 text-xs font-semibold text-[#172554]">
              {mentor?.name.slice(0, 2).toUpperCase() ?? 'MN'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xs font-medium text-[#171717]">
                {mentor?.name ?? 'Peer Mentor'}
              </p>
              {isOwnOffer && (
                <span className="text-[11px] font-medium text-[#6366F1]">
                  (You)
                </span>
              )}
            </div>
            <p className="truncate text-xs text-[#737373]">{mentor?.role}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-3.5 text-xs">
          <div className="flex items-center gap-3 text-[#737373]">
            <span className="inline-flex items-center gap-1 font-medium text-[#171717] tabular-nums">
              <Star
                className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]"
                aria-hidden="true"
              />
              {offer.ratingCount > 0 ? offer.averageRating.toFixed(1) : 'New'}
              {offer.ratingCount > 0 && (
                <span className="font-normal text-[#737373]">
                  ({offer.ratingCount})
                </span>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={`tabular-nums ${
                isFullyBooked
                  ? 'font-medium text-[#D97706]'
                  : 'text-[#737373]'
              }`}
            >
              {isFullyBooked
                ? '0 slots'
                : `${openSlotCount} slot${openSlotCount === 1 ? '' : 's'} open`}
            </span>
          </div>

          <span className="font-mono text-xs font-semibold text-[#172554] tabular-nums">
            {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
          </span>
        </div>
      </div>
    </button>
  );
}
