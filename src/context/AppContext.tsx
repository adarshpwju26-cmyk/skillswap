import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react';
import {
  AppState,
  Member,
  ServiceResult,
  SkillOffer,
} from '../types';
import {
  executeAddSlotToOffer,
  executeBookSession,
  executeCancelBooking,
  executeCompleteSession,
  executeCreateOffer,
  executeToggleArchiveOffer,
  executeUpdateOffer,
  getEffectiveNowMs,
} from '../services/bookingService';
import { executeSubmitRating } from '../services/ratingService';
import {
  loadAppState,
  resetAppState,
  saveAppState,
} from '../services/storageService';
import { WalletSummary, getWalletSummary } from '../services/walletService';
import { NewOfferDraft } from '../utils/validation';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

type Action =
  | { type: 'SET_STATE'; payload: AppState }
  | { type: 'SWITCH_MEMBER'; memberId: string }
  | { type: 'MARK_NOTIFICATIONS_READ'; memberId: string }
  | { type: 'ADVANCE_CLOCK'; minutes: number };

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_STATE':
      return action.payload;
    case 'SWITCH_MEMBER': {
      const exists = state.members.some((m) => m.id === action.memberId);
      if (!exists) return state;
      return { ...state, currentMemberId: action.memberId };
    }
    case 'MARK_NOTIFICATIONS_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.memberId === action.memberId ? { ...n, read: true } : n
        ),
      };
    case 'ADVANCE_CLOCK':
      return {
        ...state,
        timeOffsetMinutes: state.timeOffsetMinutes + action.minutes,
      };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  currentMember: Member;
  wallet: WalletSummary;
  nowMs: number;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  switchMember: (memberId: string) => void;
  markNotificationsRead: () => void;
  advanceDemoClock: (minutes: number) => void;
  resetDemoData: () => void;
  bookSession: (offerId: string, slotId: string) => ServiceResult;
  cancelBooking: (bookingId: string) => ServiceResult<{ refundAmount: number; isFullRefund: boolean }>;
  completeSession: (bookingId: string) => ServiceResult<{ earnedCredits: number }>;
  submitRating: (bookingId: string, stars: number, comment: string) => ServiceResult;
  createOffer: (draft: NewOfferDraft) => ServiceResult<SkillOffer>;
  updateOffer: (params: {
    offerId: string;
    title: string;
    description: string;
    category: SkillOffer['category'];
    level: SkillOffer['level'];
    duration: SkillOffer['duration'];
    creditCost: number;
  }) => ServiceResult;
  addSlotToOffer: (offerId: string, date: string, startTime: string) => ServiceResult;
  toggleArchiveOffer: (offerId: string) => ServiceResult<{ isArchived: boolean }>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, loadAppState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const currentMember = useMemo(() => {
    return (
      state.members.find((m) => m.id === state.currentMemberId) ??
      state.members[0]
    );
  }, [state.members, state.currentMemberId]);

  const wallet = useMemo(() => {
    return getWalletSummary(currentMember.id, state.transactions);
  }, [currentMember.id, state.transactions]);

  const nowMs = getEffectiveNowMs(state);

  const switchMember = useCallback(
    (memberId: string) => {
      const target = state.members.find((m) => m.id === memberId);
      if (!target) return;
      dispatch({ type: 'SWITCH_MEMBER', memberId });
      pushToast({
        type: 'info',
        title: `Switched to ${target.name}`,
        description: `${target.role} · Active member view updated`,
      });
    },
    [state.members, pushToast]
  );

  const markNotificationsRead = useCallback(() => {
    dispatch({ type: 'MARK_NOTIFICATIONS_READ', memberId: currentMember.id });
  }, [currentMember.id]);

  const advanceDemoClock = useCallback(
    (minutes: number) => {
      dispatch({ type: 'ADVANCE_CLOCK', minutes });
      pushToast({
        type: 'info',
        title: `Demo clock advanced +${minutes} min`,
        description: 'Session timings updated for testing completion and refund rules.',
      });
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = resetAppState();
    dispatch({ type: 'SET_STATE', payload: fresh });
    pushToast({
      type: 'success',
      title: 'Demo data restored',
      description: 'All 4 members reset to 10 starting credits and original offers.',
    });
  }, [pushToast]);

  const bookSession = useCallback(
    (offerId: string, slotId: string): ServiceResult => {
      const result = executeBookSession(state, { offerId, slotId });
      if (!result.success || !result.data) {
        pushToast({
          type: 'error',
          title: 'Booking blocked',
          description: result.error,
        });
        return { success: false, error: result.error };
      }
      dispatch({ type: 'SET_STATE', payload: result.data.nextState });
      pushToast({
        type: 'success',
        title: `Booking confirmed (${result.data.booking.id})`,
        description: `${result.data.booking.credits} credit${result.data.booking.credits === 1 ? '' : 's'} deducted for "${result.data.booking.skillTitle}".`,
      });
      return { success: true };
    },
    [state, pushToast]
  );

  const cancelBooking = useCallback(
    (
      bookingId: string
    ): ServiceResult<{ refundAmount: number; isFullRefund: boolean }> => {
      const result = executeCancelBooking(state, { bookingId });
      if (!result.success || !result.data) {
        pushToast({
          type: 'error',
          title: 'Cancellation failed',
          description: result.error,
        });
        return { success: false, error: result.error };
      }
      dispatch({ type: 'SET_STATE', payload: result.data.nextState });
      pushToast({
        type: 'success',
        title: 'Session cancelled',
        description: `${result.data.refundAmount} credit${result.data.refundAmount === 1 ? '' : 's'} refunded (${result.data.isFullRefund ? '100% policy' : '50% rounded down'}).`,
      });
      return {
        success: true,
        data: {
          refundAmount: result.data.refundAmount,
          isFullRefund: result.data.isFullRefund,
        },
      };
    },
    [state, pushToast]
  );

  const completeSession = useCallback(
    (bookingId: string): ServiceResult<{ earnedCredits: number }> => {
      const result = executeCompleteSession(state, { bookingId });
      if (!result.success || !result.data) {
        pushToast({
          type: 'error',
          title: 'Cannot complete session',
          description: result.error,
        });
        return { success: false, error: result.error };
      }
      dispatch({ type: 'SET_STATE', payload: result.data.nextState });
      pushToast({
        type: 'success',
        title: 'Session marked completed',
        description: `+${result.data.earnedCredits} credit${result.data.earnedCredits === 1 ? '' : 's'} credited to your wallet.`,
      });
      return { success: true, data: { earnedCredits: result.data.earnedCredits } };
    },
    [state, pushToast]
  );

  const submitRating = useCallback(
    (bookingId: string, stars: number, comment: string): ServiceResult => {
      const result = executeSubmitRating(state, { bookingId, stars, comment });
      if (!result.success || !result.data) {
        pushToast({
          type: 'error',
          title: 'Rating failed',
          description: result.error,
        });
        return { success: false, error: result.error };
      }
      dispatch({ type: 'SET_STATE', payload: result.data.nextState });
      pushToast({
        type: 'success',
        title: 'Rating submitted',
        description: `Offer rating updated to ${result.data.updatedAverage.toFixed(1)} / 5.0.`,
      });
      return { success: true };
    },
    [state, pushToast]
  );

  const createOffer = useCallback(
    (draft: NewOfferDraft): ServiceResult<SkillOffer> => {
      const result = executeCreateOffer(state, draft);
      if (!result.success || !result.data) {
        pushToast({
          type: 'error',
          title: 'Could not publish offer',
          description: result.error,
        });
        return { success: false, error: result.error };
      }
      dispatch({ type: 'SET_STATE', payload: result.data.nextState });
      pushToast({
        type: 'success',
        title: 'Skill offer published',
        description: `"${result.data.offer.title}" is now live in the marketplace.`,
      });
      return { success: true, data: result.data.offer };
    },
    [state, pushToast]
  );

  const updateOffer = useCallback(
    (params: {
      offerId: string;
      title: string;
      description: string;
      category: SkillOffer['category'];
      level: SkillOffer['level'];
      duration: SkillOffer['duration'];
      creditCost: number;
    }): ServiceResult => {
      const result = executeUpdateOffer(state, params);
      if (!result.success || !result.data) {
        pushToast({
          type: 'error',
          title: 'Update failed',
          description: result.error,
        });
        return { success: false, error: result.error };
      }
      dispatch({ type: 'SET_STATE', payload: result.data.nextState });
      pushToast({
        type: 'success',
        title: 'Offer updated',
        description: `"${params.title}" details saved.`,
      });
      return { success: true };
    },
    [state, pushToast]
  );

  const addSlotToOffer = useCallback(
    (offerId: string, date: string, startTime: string): ServiceResult => {
      const result = executeAddSlotToOffer(state, { offerId, date, startTime });
      if (!result.success || !result.data) {
        pushToast({
          type: 'error',
          title: 'Invalid time slot',
          description: result.error,
        });
        return { success: false, error: result.error };
      }
      dispatch({ type: 'SET_STATE', payload: result.data.nextState });
      pushToast({
        type: 'success',
        title: 'Time slot added',
        description: 'Learners can now book this new session time.',
      });
      return { success: true };
    },
    [state, pushToast]
  );

  const toggleArchiveOffer = useCallback(
    (offerId: string): ServiceResult<{ isArchived: boolean }> => {
      const result = executeToggleArchiveOffer(state, { offerId });
      if (!result.success || !result.data) {
        pushToast({
          type: 'error',
          title: 'Action failed',
          description: result.error,
        });
        return { success: false, error: result.error };
      }
      dispatch({ type: 'SET_STATE', payload: result.data.nextState });
      pushToast({
        type: 'info',
        title: result.data.isArchived ? 'Offer archived' : 'Offer restored',
        description: result.data.isArchived
          ? 'Hidden from the marketplace.'
          : 'Visible in the marketplace again.',
      });
      return { success: true, data: { isArchived: result.data.isArchived } };
    },
    [state, pushToast]
  );

  const value: AppContextValue = {
    state,
    currentMember,
    wallet,
    nowMs,
    toasts,
    dismissToast,
    pushToast,
    switchMember,
    markNotificationsRead,
    advanceDemoClock,
    resetDemoData,
    bookSession,
    cancelBooking,
    completeSession,
    submitRating,
    createOffer,
    updateOffer,
    addSlotToOffer,
    toggleArchiveOffer,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside an AppProvider');
  }
  return ctx;
}
