import { NavLink } from 'react-router-dom';
import {
  Briefcase,
  CalendarCheck,
  Clock,
  Compass,
  LayoutDashboard,
  RotateCcw,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onRequestReset: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/marketplace', label: 'Skill Marketplace', icon: Compass, end: false },
  { to: '/wallet', label: 'Credit Wallet', icon: Wallet, end: false },
  { to: '/sessions', label: 'My Sessions', icon: CalendarCheck, end: false },
  { to: '/mentor-desk', label: 'Mentor Desk', icon: Briefcase, end: false },
];

export function Sidebar({
  mobileOpen,
  onCloseMobile,
  onRequestReset,
}: SidebarProps) {
  const { state, currentMember, wallet, advanceDemoClock } = useApp();

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-[#E5E7EB]">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-5">
          <NavLink
            to="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="28" height="28" rx="7" fill="#172554" />
              <path
                d="M8.5 11.5H18.5L15.5 8.5"
                stroke="#FFFFFF"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M19.5 16.5H9.5L12.5 19.5"
                stroke="#818CF8"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-display text-lg font-bold tracking-tight text-[#172554]">
              SkillSwap
            </span>
          </NavLink>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-[#737373] hover:bg-[#F8F9FA] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Primary Navigation" className="space-y-1 px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#172554] text-white'
                    : 'text-[#525252] hover:bg-[#F8F9FA] hover:text-[#171717]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#E5E7EB] p-4">
        <div className="rounded-md border border-[#E5E7EB] bg-[#F8F9FA] p-3">
          <div className="flex items-center justify-between text-xs text-[#737373]">
            <span>Available Credits</span>
            <span className="font-mono font-semibold text-[#172554] tabular-nums">
              {wallet.currentBalance} cr
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2.5 pt-2 border-t border-[#E5E7EB]">
            <img
              src={currentMember.avatarUrl}
              alt={currentMember.name}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full border border-[#E5E7EB] object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#171717]">
                {currentMember.name}
              </p>
              <p className="truncate text-[11px] text-[#737373]">
                {currentMember.role}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => advanceDemoClock(60)}
            className="flex w-full items-center justify-between rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#525252] transition-colors hover:bg-[#F8F9FA] hover:text-[#171717]"
            title="Advance simulated time by 1 hour to test post-start session completion"
          >
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#6366F1]" />
              <span>Simulate +1 hr</span>
            </span>
            {state.timeOffsetMinutes > 0 && (
              <span className="font-mono text-[11px] text-[#6366F1] tabular-nums">
                +{Math.round(state.timeOffsetMinutes / 60)}h
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onRequestReset}
            className="flex w-full items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#525252] transition-colors hover:border-[#DC2626]/30 hover:bg-[#DC2626]/5 hover:text-[#DC2626]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[250px]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#172554]/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 w-[260px] max-w-[85vw] h-full">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-[#E5E7EB] bg-white px-1 lg:hidden"
    >
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
              isActive ? 'text-[#172554]' : 'text-[#737373]'
            }`
          }
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          <span className="truncate max-w-[60px]">{label.split(' ')[0]}</span>
        </NavLink>
      ))}
    </nav>
  );
}
