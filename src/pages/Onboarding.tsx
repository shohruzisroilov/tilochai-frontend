import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Loader2, Lock, ShieldCheck, Users } from 'lucide-react';
import { updateMe, trackEvent } from '../api/endpoints';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';

const ONBOARDING_DRAFT_KEY = 'tiloch.onboardingDraft';

const LEVELS = [1, 2, 3, 4, 5, 6];

// Mockup 1._onboarding: daraja tavsiflari — beginner ham o'zini darrov topsin.
const LEVEL_DESC: Record<number, string> = {
  1: 'Just starting out. Simple words, greetings, and slow practice.',
  2: 'Short everyday talks about life, family, and hobbies.',
  3: 'Talk about travel, work, and daily life · IELTS 5.5–6.0.',
  4: 'Comfortable talks on most topics · IELTS 6.5–7.0.',
  5: 'Fluent speaking with natural idioms · IELTS 7.5+.',
  6: 'Effortless, near-native speaking and deep debates.',
};

type Gender = 'male' | 'female';

// Mockup 1b'dagi erkak/ayol siluet belgilari (lucide'da mos ikonka yo'q).
function PersonIcon({ female }: { female?: boolean }) {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="4.5" r="2.5" />
      {female ? (
        <path d="M9.5 8h5l2.5 8h-3v6h-4v-6H7l2.5-8z" />
      ) : (
        <path d="M9 8h6a2 2 0 0 1 2 2v6h-2v6h-6v-6H7v-6a2 2 0 0 1 2-2z" />
      )}
    </svg>
  );
}

function StepHeader({ step, onBack }: { step: 1 | 2; onBack?: () => void }) {
  return (
    <header className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        {step === 1 ? (
          <div className="flex items-center gap-2 select-none">
            <span className="w-8 h-8 rounded-full bg-brand border border-border flex items-center justify-center text-on-brand" aria-hidden="true">
              <svg width="16" height="14" viewBox="0 2 52 46" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M 6 5 H 26 Q 29 5 29 8 V 44 Q 29 48 25 48 H 20 Q 16 48 16 44 V 19.5 Q 16 17 13.5 17 H 6 Q 2 17 2 13 V 9 Q 2 5 6 5 Z"
                  fill="currentColor"
                />
                <path
                  d="M 35 5 H 46 Q 49 5 49 8 V 16 Q 49 19 46 19 H 38.5 L 33.2 24.2 Q 32 25.2 32 23.6 V 8 Q 32 5 35 5 Z"
                  fill="var(--accent-cyan)"
                />
              </svg>
            </span>
            <span className="font-bold text-lg tracking-tight text-content">Tiloch</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to English level"
            className="w-11 h-11 rounded-full bg-surface border border-border flex items-center justify-center text-content active:scale-95 transition-transform"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
        )}
        <span className="text-sm font-semibold text-content-secondary tabular-nums">Step {step} of 2</span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-surface-2 overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent-cyan)] transition-[width] duration-300 ${
            step === 1 ? 'w-1/2' : 'w-full'
          }`}
        />
      </div>
    </header>
  );
}

export default function Onboarding() {
  const { user, setUser, navigate, partnerPref, setPartnerPref } = useAppStore();
  const t = useT();

  const [initialDraft] = useState<{ step?: 1 | 2; level?: number; gender?: Gender | null } | null>(() => {
    try {
      const raw = sessionStorage.getItem(ONBOARDING_DRAFT_KEY);
      if (!raw) return null;
      sessionStorage.removeItem(ONBOARDING_DRAFT_KEY);
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });

  const [step, setStep] = useState<1 | 2>(initialDraft?.step === 2 ? 2 : 1);
  const [level, setLevel] = useState(
    typeof initialDraft?.level === 'number' && initialDraft.level >= 1 && initialDraft.level <= 6
      ? initialDraft.level
      : 3
  );
  const [gender, setGender] = useState<Gender | null>(
    initialDraft?.gender === 'male' || initialDraft?.gender === 'female'
      ? initialDraft.gender
      : user?.gender === 'male' || user?.gender === 'female'
      ? user.gender
      : null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useTelegramBackButton(() => {
    tapHaptic('light');
    setStep(1);
  }, step === 2);

  function pickLevel(n: number) {
    selectionHaptic();
    setLevel(n);
  }

  // "Who to match with": 'same' = faqat o'z jinsi (backend start_matching'da partnerPref = gender).
  // "Same gender" filtri faqat Premium uchun (egasi qarori; backend ham tekshiradi).
  const isPremium = Boolean(user?.isPremium);
  const [matchPref, setMatchPref] = useState<'any' | 'same'>(
    isPremium && partnerPref && partnerPref !== 'any' ? 'same' : 'any'
  );

  function pickGender(g: Gender) {
    selectionHaptic();
    setGender(g);
  }

  function pickMatchPref(p: 'any' | 'same') {
    selectionHaptic();
    if (p === 'same' && !isPremium) {
      try {
        sessionStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify({ step, level, gender }));
      } catch {}
      navigate('premium', { from: 'onboarding' });
      return;
    }
    setMatchPref(p);
  }

  async function handleFinish() {
    tapHaptic('medium');
    setLoading(true);
    setError('');
    try {
      const result = await updateMe(gender ? { level, gender } : { level });
      setUser(result.user);
      setPartnerPref(isPremium && matchPref === 'same' && gender ? gender : 'any');
      try { sessionStorage.removeItem(ONBOARDING_DRAFT_KEY); } catch {}
      trackEvent('onboarding_complete', { level });
      navigate('home');
    } catch (e: any) {
      setError(e.response?.data?.error || t('ob.error'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-bg text-content overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-3 sm:px-4 pt-[calc(16px+var(--safe-top))] pb-5 flex flex-col gap-5 sm:gap-6">
        {step === 1 ? (
          <>
            <StepHeader step={1} />
            <div className="flex flex-col gap-2 animate-in fade-in duration-200">
              <h1 id="ob-level-heading" className="text-[24px] sm:text-[28px] font-bold tracking-tight leading-tight text-content text-balance">
                {t('ob.chooseLevel')}
              </h1>
              <p className="text-base text-content-secondary text-pretty">
                {'Mistakes are 100% OK — we match you with friendly learners at your level.'}
              </p>
            </div>

            <div className="flex flex-col gap-2" role="radiogroup" aria-labelledby="ob-level-heading">
              {LEVELS.map((n) => {
                const active = level === n;
                return (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pickLevel(n)}
                    className={`w-full text-left rounded-2xl p-4 min-h-[64px] flex items-center gap-3 transition-colors ${
                      active
                        ? 'bg-surface-2 border-2 border-primary'
                        : 'bg-surface border border-border active:bg-surface-2'
                    }`}
                  >
                    <span
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 text-sm font-bold ${
                        active ? 'bg-brand text-on-brand' : 'bg-surface-2 text-content'
                      }`}
                    >
                      {t(`level.${n}`)}
                    </span>
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="text-base font-semibold text-content">{t(`levelName.${n}`)}</span>
                      <span className="text-sm text-content-secondary">{LEVEL_DESC[n]}</span>
                    </div>
                    <span
                      className={`w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 ${
                        active ? 'bg-brand text-on-brand' : 'border-2 border-border'
                      }`}
                      aria-hidden="true"
                    >
                      {active && <Check size={14} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <StepHeader step={2} onBack={() => { tapHaptic('light'); setStep(1); }} />
            <div className="flex flex-col gap-2 animate-in fade-in duration-200">
              <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight leading-tight text-content text-balance">
                {'Almost ready to talk!'}
              </h1>
              <p className="text-base text-content-secondary text-pretty">
                {'Choose your gender and who you feel most comfortable speaking with.'}
              </p>
            </div>

            <section className="flex flex-col gap-2" role="radiogroup" aria-labelledby="ob-gender-label">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="ob-gender-label" className="text-sm font-semibold uppercase tracking-wide text-content-secondary">
                  {'Your gender'}
                </h2>
                <span className="text-xs text-content-secondary">{'Visible on profile'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as Gender[]).map((g) => {
                  const active = gender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => pickGender(g)}
                      className={`relative min-h-[88px] rounded-2xl p-4 flex flex-col items-center justify-center gap-1 transition-colors ${
                        active
                          ? 'bg-surface-2 border-2 border-primary text-content'
                          : 'bg-surface border border-border text-content-secondary active:bg-surface-2'
                      }`}
                    >
                      {active && (
                        <CheckCircle2 size={18} className="absolute top-2.5 right-2.5 text-primary" aria-hidden="true" />
                      )}
                      <span className={active ? 'text-primary' : ''}>
                        <PersonIcon female={g === 'female'} />
                      </span>
                      <span className="text-base font-semibold text-content">{t(`gender.${g}`)}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-col gap-2" role="radiogroup" aria-labelledby="ob-pref-label">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="ob-pref-label" className="text-sm font-semibold uppercase tracking-wide text-content-secondary">
                  {'Who to match with'}
                </h2>
                <span className="text-xs font-semibold text-primary">{'Change anytime'}</span>
              </div>
              {([
                { v: 'any' as const, Icon: Users, title: 'Any gender', sub: 'Fastest match with all learners at your level' },
                { v: 'same' as const, Icon: ShieldCheck, title: 'Same gender only', sub: 'Talk only with people of the same gender' },
              ]).map(({ v, Icon, title, sub }) => {
                const active = matchPref === v;
                const locked = v === 'same' && !isPremium;
                const disabled = v === 'same' && !gender && isPremium;
                const displaySub = disabled ? 'Select your gender above first' : sub;
                return (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={disabled}
                    onClick={() => pickMatchPref(v)}
                    className={`w-full text-left rounded-2xl p-3 min-h-[64px] flex items-center gap-3 transition-colors disabled:opacity-50 ${
                      active
                        ? 'bg-surface-2 border-2 border-primary'
                        : 'bg-surface border border-border active:bg-surface-2'
                    }`}
                  >
                    <span
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? 'bg-primary-subtle text-primary' : 'bg-surface-2 text-content-secondary'
                      }`}
                    >
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-base font-semibold text-content">
                        {title}
                        {locked && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-vip-soft border border-vip-border text-vip text-xs font-semibold">
                            <Lock size={12} aria-hidden="true" />
                            {'VIP'}
                          </span>
                        )}
                      </span>
                      <span className="text-sm text-content-secondary">{displaySub}</span>
                    </div>
                    <span
                      className={`w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 ${
                        active ? 'bg-brand text-on-brand' : 'border-2 border-border'
                      }`}
                      aria-hidden="true"
                    >
                      {active && <Check size={14} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </section>
          </>
        )}

        {error && (
          <div className="p-3 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text text-center">
            {error}
          </div>
        )}
      </div>

      <div className="px-3 sm:px-4 pt-3 pb-[calc(18px+var(--safe-bottom))] shrink-0 bg-bg">
        {step === 1 ? (
          <button
            type="button"
            onClick={() => { tapHaptic('light'); setStep(2); }}
            className="btn-primary w-full"
          >
            {'Continue'}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? t('ob.saving') : 'Start speaking'}</span>
            {!loading && <ArrowRight size={20} aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}
