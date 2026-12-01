import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { updateMe, trackEvent } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import { Button } from '../components/ui/button';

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
      {/* Top Bar with brand and Skip */}
      <div className="app-bar justify-between pl-4">
        <div className="inline-flex items-baseline select-none">
          <svg width="22" height="19" viewBox="0 2 52 46" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path
              d="M 6 5 H 26 Q 29 5 29 8 V 44 Q 29 48 25 48 H 20 Q 16 48 16 44 V 19.5 Q 16 17 13.5 17 H 6 Q 2 17 2 13 V 9 Q 2 5 6 5 Z"
              fill="currentColor"
            />
            <path
              d="M 35 5 H 46 Q 49 5 49 8 V 16 Q 49 19 46 19 H 38.5 L 33.2 24.2 Q 32 25.2 32 23.6 V 8 Q 32 5 35 5 Z"
              fill="var(--accent-cyan)"
            />
          </svg>
          <span className="font-extrabold text-lg leading-none tracking-[-0.045em] -ml-0.5 text-content">iloch.</span>
        </div>

        <button
          type="button"
          onClick={() => handleFinish(3)}
          disabled={loading}
          className="btn-ghost"
        >
          {t('common.skip')}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        <div className="space-y-1.5 animate-in fade-in duration-200">
          <h1 id="ob-level-heading" className="text-xl font-extrabold tracking-tight leading-tight text-content">
            {t('ob.chooseLevel')}
          </h1>
          <p className="text-sm text-content-secondary">
            {t('ob.welcome.sub')}
          </p>
          <p className="text-sm font-semibold text-primary">
            {"Voice only. Mistakes are OK. Everyone here is learning."}
          </p>
        </div>

        <div className="space-y-2" role="radiogroup" aria-labelledby="ob-level-heading">
          {LEVELS.map((n) => {
            const active = level === n;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => pickLevel(n)}
                className={`select-card ${active ? 'select-card--active' : ''}`}
              >
                  <span className="select-card__code">
                    {t(`level.${n}`)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold truncate text-content">{t(`levelName.${n}`)}</div>
                    <div className="text-xs text-content-secondary truncate">{t(`ob.level${n}.sub`)}</div>
                  </div>
                  <div className="select-card__check">
                    {active && <Check size={14} strokeWidth={3} />}
                  </div>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-danger-soft border border-danger-border text-sm text-danger-text text-center">
            {error}
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div className="p-4 pb-[calc(16px+env(safe-area-inset-bottom,0px))] border-t border-border shrink-0 bg-chrome">
        <Button
          onClick={() => handleFinish(level)}
          disabled={loading}
          className="w-full"
          size="lg"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          {loading ? t('ob.saving') : t('ob.start')}
        </Button>
      </div>
    </div>
  );
}
