import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { updateMe, trackEvent } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT, useTr } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

const LEVELS = [1, 2, 3, 4, 5, 6];

export default function Onboarding() {
  const { setUser, navigate } = useAppStore();
  const t = useT();
  const tr = useTr();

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
    <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text-primary)] overflow-hidden">
      {/* Top Bar with brand and Skip */}
      <div className="px-4 pb-4 pt-[calc(16px+env(safe-area-inset-top,0px))] border-b border-[var(--border)] shrink-0 flex items-center justify-between bg-[var(--chrome-bg)] backdrop-blur-md">
        <div className="inline-flex items-baseline select-none">
          <svg width="22" height="19" viewBox="0 2 52 46" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path
              d="M 6 5 H 26 Q 29 5 29 8 V 44 Q 29 48 25 48 H 20 Q 16 48 16 44 V 19.5 Q 16 17 13.5 17 H 6 Q 2 17 2 13 V 9 Q 2 5 6 5 Z"
              fill="currentColor"
            />
            <path
              d="M 35 5 H 46 Q 49 5 49 8 V 16 Q 49 19 46 19 H 38.5 L 33.2 24.2 Q 32 25.2 32 23.6 V 8 Q 32 5 35 5 Z"
              fill="#00B2FE"
            />
          </svg>
          <span className="font-extrabold text-[22px] leading-none tracking-[-0.045em] -ml-0.5 text-[var(--text-primary)]">iloch.</span>
        </div>

        <button
          type="button"
          onClick={() => handleFinish(3)}
          disabled={loading}
          className="min-h-[44px] px-3 flex items-center text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--surface-2)] transition-colors active:scale-95"
        >
          {t('common.skip')}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="space-y-1.5 animate-in fade-in duration-200">
          <h1 id="ob-level-heading" className="text-2xl font-black tracking-tight leading-tight text-[var(--text-primary)]">
            {t('ob.chooseLevel')}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {t('ob.welcome.sub')}
          </p>
          <p className="text-xs font-semibold text-[var(--primary)]">
            {tr("Voice only · Mistakes are welcome — everyone here is practicing.", "Faqat ovoz · Xato qilish mumkin — bu yerda hamma mashq qilyapti.")}
          </p>
        </div>

        <div className="space-y-2.5" role="radiogroup" aria-labelledby="ob-level-heading">
          {LEVELS.map((n) => {
            const active = level === n;
            return (
              <Card
                key={n}
                as="button"
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => pickLevel(n)}
                className={`w-full text-left p-4 cursor-pointer transition-all active:scale-[0.99] border rounded-2xl ${
                  active
                    ? 'border-[rgba(var(--primary-rgb),0.6)] bg-[rgba(var(--primary-rgb),0.20)] shadow-md ring-1 ring-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)]'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-[var(--primary)] bg-[var(--surface-2)] border border-[var(--border)] font-mono shrink-0">
                    {t(`level.${n}`)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold truncate text-[var(--text-primary)]">{t(`levelName.${n}`)}</div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">{t(`ob.level${n}.sub`)}</div>
                  </div>
                  <div
                    className={`h-5 w-5 rounded-full border flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-[var(--brand)] border-[var(--brand)] text-[#FFFFFF]'
                        : 'border-[var(--border)]'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" strokeWidth={3} />}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 text-center font-medium">
            {error}
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div className="p-4 pb-[calc(16px+env(safe-area-inset-bottom,0px))] border-t border-[var(--border)] shrink-0 bg-[var(--chrome-bg)] backdrop-blur-md">
        <Button
          onClick={() => handleFinish(level)}
          disabled={loading}
          className="w-full h-12 font-bold text-sm bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white rounded-xl shadow-lg shadow-purple-900/30"
          size="lg"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          {loading ? t('ob.saving') : t('ob.start')}
        </Button>
      </div>
    </div>
  );
}
