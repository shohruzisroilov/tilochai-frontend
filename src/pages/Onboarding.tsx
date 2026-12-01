import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { updateMe, trackEvent } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';

const LEVELS = [1, 2, 3, 4, 5, 6];

export default function Onboarding() {
  const { setUser, navigate } = useAppStore();
  const t = useT();

  const [level, setLevel] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function pickLevel(n: number) {
    selectionHaptic();
    setLevel(n);
  }

  async function handleFinish(chosenLevel = level) {
    tapHaptic('medium');
    setLoading(true);
    setError('');
    try {
      const result = await updateMe({ level: chosenLevel });
      setUser(result.user);
      trackEvent('onboarding_complete', { level: chosenLevel });
      navigate('home');
    } catch (e: any) {
      setError(e.response?.data?.error || t('ob.error'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-full bg-bg text-content overflow-hidden">
      <header className="flex items-center justify-between gap-3 px-5 pt-[calc(16px+env(safe-area-inset-top,0px))] pb-2 shrink-0">
        <div className="flex items-center gap-2 select-none">
          <span className="w-8 h-8 rounded-full bg-brand border border-border flex items-center justify-center text-white" aria-hidden="true">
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

        <button
          type="button"
          onClick={() => handleFinish(3)}
          disabled={loading}
          className="min-h-[36px] px-4 rounded-full text-sm font-semibold text-content-secondary active:scale-[0.98] transition-transform disabled:opacity-50"
        >
          {t('common.skip')}
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pt-4 pb-6 flex flex-col gap-6">
        <div className="flex flex-col gap-2 animate-in fade-in duration-200">
          <h1 id="ob-level-heading" className="text-[28px] font-bold tracking-tight leading-tight text-content text-balance">
            {t('ob.chooseLevel')}
          </h1>
          <p className="text-base text-content-secondary text-pretty">
            {t('ob.welcome.sub')}
          </p>
          <p className="text-sm font-semibold text-primary">
            {"Voice only. Mistakes are OK. Everyone here is learning."}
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
                    active ? 'bg-brand text-white' : 'bg-surface-2 text-content'
                  }`}
                >
                  {t(`level.${n}`)}
                </span>
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="text-base font-semibold truncate text-content">{t(`levelName.${n}`)}</span>
                  <span className="text-sm text-content-secondary truncate">{t(`ob.level${n}.sub`)}</span>
                </div>
                <span
                  className={`w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 ${
                    active ? 'bg-primary text-white' : 'border-2 border-border'
                  }`}
                  aria-hidden="true"
                >
                  {active && <Check size={14} strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text text-center">
            {error}
          </div>
        )}
      </div>

      <div className="px-5 pt-3 pb-[calc(20px+env(safe-area-inset-bottom,0px))] shrink-0 bg-bg">
        <button
          type="button"
          onClick={() => handleFinish(level)}
          disabled={loading}
          className="btn-primary w-full"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {loading ? t('ob.saving') : t('ob.start')}
        </button>
      </div>
    </div>
  );
}
