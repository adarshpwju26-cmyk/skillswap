import {
  Archive,
  CheckCircle2,
  Clock,
  Lock,
  XCircle,
} from 'lucide-react';
import { BookingStatus } from '../types';

type BadgeVariant = BookingStatus | 'FULLY_BOOKED' | 'ARCHIVED' | 'AVAILABLE';

interface StatusBadgeProps {
  status: BadgeVariant;
}

const CONFIG: Record<
  BadgeVariant,
  {
    label: string;
    classes: string;
    Icon: typeof CheckCircle2;
  }
> = {
  BOOKED: {
    label: 'Booked',
    classes: 'bg-[#6366F1]/10 text-[#4338CA] border-[#6366F1]/25',
    Icon: Clock,
  },
  COMPLETED: {
    label: 'Completed',
    classes: 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25',
    Icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'bg-[#DC2626]/10 text-[#B91C1C] border-[#DC2626]/25',
    Icon: XCircle,
  },
  FULLY_BOOKED: {
    label: 'Fully Booked',
    classes: 'bg-[#D97706]/10 text-[#B45309] border-[#D97706]/25',
    Icon: Lock,
  },
  ARCHIVED: {
    label: 'Archived',
    classes: 'bg-[#737373]/10 text-[#525252] border-[#E5E7EB]',
    Icon: Archive,
  },
  AVAILABLE: {
    label: 'Open',
    classes: 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25',
    Icon: CheckCircle2,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const { label, classes, Icon } = CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
