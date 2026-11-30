import { useMemo, useSyncExternalStore } from 'react';
import { TRANSLATIONS, DEFAULT_LANG } from './translations';
import useAppStore from '../store/useAppStore';

/**
 * Interfeys tili darajaga qarab (egasi qarori, docs/qarorlar.md):
 *   - sozlamada qo'lda tanlangan til ('uz' yoki 'en') har doim ustun;
 *   - 'auto' (standart): A1–A2 → o'zbekcha, B1 va undan yuqori → inglizcha.
 *     Boshlang'ich o'quvchi tugma va ko'rsatmalarni tushunsin; yuqori darajada esa
 *     interfeysning o'zi til mashqining bir qismi bo'lib qoladi.
 *   - daraja hali noma'lum (kirishdan oldin, onboarding) → o'zbekcha: auditoriya o'zbek.
 * O'zbekcha lug'atda yo'q kalit inglizcha matnga qaytadi.
 */
export type UiLang = 'uz' | 'en';
export type LangPref = 'auto' | UiLang;

const PREF_KEY = 'tiloch.uiLang';
const listeners = new Set<() => void>();

function readPref(): LangPref {
  try {
    const v = localStorage.getItem(PREF_KEY);
    if (v === 'uz' || v === 'en' || v === 'auto') return v;
  } catch {
    // Saqlash yopiq (maxfiy rejim) — 'auto' ishlaydi.
  }
  return 'auto';
}

let currentPref: LangPref = readPref();

export function getLangPref(): LangPref {
  return currentPref;
}

export function setLangPref(pref: LangPref): void {
  currentPref = pref;
  try {
    localStorage.setItem(PREF_KEY, pref);
  } catch {
    // ahamiyatsiz: sessiya davomida baribir ishlaydi
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useLangPref(): LangPref {
  return useSyncExternalStore(subscribe, getLangPref, getLangPref);
}

export function resolveLang(pref: LangPref, level: number | null | undefined): UiLang {
  if (pref === 'uz' || pref === 'en') return pref;
  if (!level) return 'uz';
  return level <= 2 ? 'uz' : 'en';
}

function interpolate(str: string, params?: Record<string, any>): string {
  if (!params) return str;
  return str.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? String(params[k]) : m));
}

/**
 * Tarjima. `lang` berilmasa (React tashqarisi, masalan useAuth'dagi xato matnlari) joriy
 * sozlama va saqlangan darajadan aniqlanadi.
 */
export function translate(lang: string | undefined, key: string, params?: Record<string, any>): string {
  const l = lang || resolveLang(currentPref, useAppStore.getState().user?.level);
  const value = TRANSLATIONS[l]?.[key] ?? TRANSLATIONS[DEFAULT_LANG][key] ?? key;
  return interpolate(value, params);
}

export function useLang(): UiLang {
  const pref = useLangPref();
  const level = useAppStore((s) => s.user?.level);
  return resolveLang(pref, level);
}

export function useT() {
  const lang = useLang();
  return useMemo(() => (key: string, params?: Record<string, any>) => translate(lang, key, params), [lang]);
}

/**
 * Bir joyda ishlatiladigan matnlar uchun: kalit o'ylab topish o'rniga ikkala til yonma-yon,
 * `tr('No one is free right now', "Hozir hech kim bo'sh emas")`. Bir nechta joyda
 * takrorlanadigan matnlar uchun translations.ts dagi kalitlardan foydalaning.
 */
export function useTr() {
  const lang = useLang();
  return useMemo(() => (en: string, uz: string) => (lang === 'uz' ? uz : en), [lang]);
}

/** Hook ishlatib bo'lmaydigan joylar uchun (klass komponentlar): joriy sozlama va darajadan. */
export function trNow(en: string, uz: string): string {
  return resolveLang(currentPref, useAppStore.getState().user?.level) === 'uz' ? uz : en;
}

/** Joriy interfeys tili, React tashqarisida (hook'larda emas). */
export function getUiLang(): UiLang {
  return resolveLang(currentPref, useAppStore.getState().user?.level);
}
