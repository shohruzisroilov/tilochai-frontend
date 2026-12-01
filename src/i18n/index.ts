import { useMemo } from 'react';
import { TRANSLATIONS } from './translations';

/**
 * Ilova faqat ingliz tilida (egasi qarori, 2026-12-01, docs/qarorlar.md).
 *
 * Ilgari interfeys darajaga qarab o'zbekcha/inglizcha edi. Endi hamma uchun inglizcha:
 * ilovaning o'zi til mashqi, matnlar esa boshlang'ich o'quvchi ham tushunadigan darajada
 * sodda (translations.ts boshidagi qoidalar). Bir joyda ishlatiladigan matnlar komponentda
 * to'g'ridan-to'g'ri yoziladi; bir nechta joyda takrorlanadiganlari translations.ts da kalit bilan.
 */

function interpolate(str: string, params?: Record<string, any>): string {
  if (!params) return str;
  return str.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? String(params[k]) : m));
}

/** Kalit bo'yicha matn (React tashqarisida ham ishlaydi). Lug'atda yo'q kalit o'zi qaytadi. */
export function translate(key: string, params?: Record<string, any>): string {
  return interpolate(TRANSLATIONS[key] ?? key, params);
}

export function useT() {
  return useMemo(() => (key: string, params?: Record<string, any>) => translate(key, params), []);
}
