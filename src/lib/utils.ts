import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { User } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const LEVEL_CODES: Record<number, string> = {
  1: 'A1',
  2: 'A2',
  3: 'B1',
  4: 'B2',
  5: 'C1',
  6: 'C2',
};

export function getLevelCode(level?: number | null, fallback = 'B1'): string {
  return (level && LEVEL_CODES[level]) || fallback;
}

/** Computes a user's daily free speaking quota, treating `dailyLimit <= 0` as unlimited. */
export function getDailyQuota(user?: User | null): {
  isPremium: boolean;
  dailyLimit: number;
  isUnlimited: boolean;
  availableMinutes: number;
} {
  const isPremium = Boolean(user?.isPremium);
  const dailyLimit = user?.dailyLimit ?? 15;
  const isUnlimited = isPremium || dailyLimit <= 0;
  if (isUnlimited) {
    return { isPremium, dailyLimit, isUnlimited: true, availableMinutes: Infinity };
  }
  const computed = Math.max(0, dailyLimit - (user?.dailyMinutes || 0)) + (user?.bonusMinutes || 0);
  const availableMinutes = typeof user?.availableMinutes === 'number' ? user.availableMinutes : computed;
  return { isPremium, dailyLimit, isUnlimited: false, availableMinutes };
}

/** Formats an ISO timestamp into a short relative string using i18n keys. */
export function formatTimeAgo(dateStr: string | undefined, t: (key: string, params?: any) => string): string {
  if (!dateStr) return '';
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return t('time.justNow');
  if (diff < 3600) return t('time.minAgo', { n: Math.floor(diff / 60) });
  if (diff < 86400) return t('time.hourAgo', { n: Math.floor(diff / 3600) });
  const d = Math.floor(diff / 86400);
  if (d < 7) return t('time.dayAgo', { n: d });
  return new Date(dateStr).toLocaleDateString([], { day: 'numeric', month: 'short' });
}
