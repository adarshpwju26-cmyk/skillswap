import { createInitialDemoState, STORAGE_KEY } from '../data/demoData';
import { AppState } from '../types';

function isValidAppState(candidate: unknown): candidate is AppState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<AppState>;
  if (obj.version !== STORAGE_KEY) return false;
  if (typeof obj.currentMemberId !== 'string') return false;
  if (!Array.isArray(obj.members) || obj.members.length === 0) return false;
  if (!Array.isArray(obj.offers)) return false;
  if (!Array.isArray(obj.slots)) return false;
  if (!Array.isArray(obj.bookings)) return false;
  if (!Array.isArray(obj.transactions)) return false;
  if (!Array.isArray(obj.ratings)) return false;
  if (!Array.isArray(obj.notifications)) return false;
  if (typeof obj.timeOffsetMinutes !== 'number') return false;

  const memberExists = obj.members.some((m) => m && m.id === obj.currentMemberId);
  if (!memberExists) return false;

  return true;
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDemoState();
      saveAppState(initial);
      return initial;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidAppState(parsed)) {
      const fallback = createInitialDemoState();
      saveAppState(fallback);
      return fallback;
    }
    const migrated: AppState = {
      ...parsed,
      members: parsed.members.map((m) =>
        m.name === 'Aditi Sharma' ? { ...m, name: 'Adarsh Sharma' } : m
      ),
      notifications: parsed.notifications.map((n) => ({
        ...n,
        message: n.message.replaceAll('Aditi Sharma', 'Adarsh Sharma'),
      })),
    };
    return migrated;
  } catch {
    const fallback = createInitialDemoState();
    saveAppState(fallback);
    return fallback;
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function resetAppState(): AppState {
  const fresh = createInitialDemoState();
  saveAppState(fresh);
  return fresh;
}
