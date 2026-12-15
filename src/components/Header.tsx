import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Check, ChevronDown, Menu } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateTimeDisplay } from '../utils/validation';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/marketplace': 'Skill Marketplace',
  '/wallet': 'Credit Wallet',
  '/sessions': 'My Sessions',
  '/mentor-desk': 'Mentor Desk',
};

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const {
    state,
    currentMember,
    wallet,
    switchMember,
    markNotificationsRead,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [memberMenuOpen, setMemberMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const memberMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        memberMenuRef.current &&
        !memberMenuRef.current.contains(e.target as Node)
      ) {
        setMemberMenuOpen(false);
      }
      if (
        notifMenuRef.current &&
        !notifMenuRef.current.contains(e.target as Node)
      ) {
        setNotifMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const memberNotifications = state.notifications.filter(
    (n) => n.memberId === currentMember.id
  );
  const unreadCount = memberNotifications.filter((n) => !n.read).length;

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'SkillSwap';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-4 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E7EB] text-[#171717] hover:bg-[#F8F9FA] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="hidden text-xs font-medium text-[#737373] sm:inline">
            SkillSwap
          </span>
          <span
            className="hidden text-xs text-[#E5E7EB] sm:inline"
            aria-hidden="true"
          >
            /
          </span>
          <h1 className="truncate text-base font-semibold text-[#171717]">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative" ref={notifMenuRef}>
          <button
            type="button"
            onClick={() => {
              const next = !notifMenuOpen;
              setNotifMenuOpen(next);
              setMemberMenuOpen(false);
              if (next && unreadCount > 0) {
                markNotificationsRead();
              }
            }}
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#525252] transition-colors hover:bg-[#F8F9FA] hover:text-[#171717]"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#6366F1] px-1 text-[10px] font-semibold text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifMenuOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[#E5E7EB] bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-2.5">
                <span className="text-xs font-semibold text-[#171717]">
                  Notifications
                </span>
                <span className="text-[11px] text-[#737373] tabular-nums">
                  {memberNotifications.length} total
                </span>
              </div>
              <div className="max-h-72 divide-y divide-[#E5E7EB] overflow-y-auto">
                {memberNotifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-[#737373]">
                    No notifications yet.
                  </p>
                ) : (
                  memberNotifications.slice(0, 6).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setNotifMenuOpen(false);
                        navigate(item.targetRoute);
                      }}
                      className="block w-full px-4 py-3 text-left transition-colors hover:bg-[#F8F9FA]"
                    >
                      <p className="text-xs font-semibold text-[#171717]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#737373]">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[11px] text-[#737373]/80">
                        {formatDateTimeDisplay(item.createdAt)}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative" ref={memberMenuRef}>
          <button
            type="button"
            onClick={() => {
              setMemberMenuOpen(!memberMenuOpen);
              setNotifMenuOpen(false);
            }}
            aria-label="Switch active member"
            className="flex h-9 items-center gap-2.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-left transition-colors hover:bg-[#F8F9FA]"
          >
            <img
              src={currentMember.avatarUrl}
              alt={currentMember.name}
              referrerPolicy="no-referrer"
              className="h-6 w-6 rounded-full border border-[#E5E7EB] object-cover shrink-0"
            />
            <div className="hidden sm:block leading-tight">
              <p className="text-xs font-semibold text-[#171717] whitespace-nowrap">
                {currentMember.name}
              </p>
              <p className="text-[11px] text-[#737373] font-mono tabular-nums">
                {wallet.currentBalance} credits
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-[#737373] shrink-0" />
          </button>

          {memberMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-lg border border-[#E5E7EB] bg-white p-1.5 shadow-lg">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#737373]">
                Switch Demo Member
              </div>
              {state.members.map((member) => {
                const isActive = member.id === currentMember.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => {
                      switchMember(member.id);
                      setMemberMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors ${
                      isActive ? 'bg-[#F8F9FA]' : 'hover:bg-[#F8F9FA]'
                    }`}
                  >
                    <img
                      src={member.avatarUrl}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 rounded-full border border-[#E5E7EB] object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#171717]">
                        {member.name}
                      </p>
                      <p className="truncate text-[11px] text-[#737373]">
                        {member.role}
                      </p>
                    </div>
                    {isActive && (
                      <Check className="h-3.5 w-3.5 text-[#6366F1] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
