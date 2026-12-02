import { useCallback, useEffect, useRef, useState } from 'react';
import { getInvite } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import { useT } from '../i18n';
import { notifyHaptic, tapHaptic } from '../utils/haptics';
import { ArrowLeft, Check, Copy, Gift, RotateCcw, Send } from 'lucide-react';
import { Button } from '../components/ui/button';
import Skeleton from '../components/Skeleton';

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for WebViews where Clipboard API is restricted
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function Invite() {
  const t = useT();
  const { invite, setInvite, navigate, screenParams, setUser } = useAppStore();

  useTelegramBackButton(() => navigate(screenParams?.from || 'profile'));
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const loaded = invite !== null;

  const loadInvite = useCallback(() => {
    setError('');
    getInvite()
      .then((data) => {
        setInvite(data);
        const currentUser = useAppStore.getState().user;
        if (currentUser && data?.bonusMinutes != null) {
          const used = currentUser.dailyMinutes || 0;
          const limit = data.dailyFreeMinutes ?? currentUser.dailyLimit ?? 15;
          const avail = (currentUser.isPremium || limit <= 0) ? Infinity : Math.max(0, limit - used) + data.bonusMinutes;
          setUser({
            ...currentUser,
            dailyLimit: limit,
            bonusMinutes: data.bonusMinutes,
            availableMinutes: avail,
            referralCount: data.referralCount ?? currentUser.referralCount,
          });
        }
      })
      .catch(() => {
        if (!useAppStore.getState().invite) setError(t('im.error'));
      });
  }, [setInvite, setUser, t]);

  useEffect(() => {
    loadInvite();
  }, [loadInvite]);

  const link = invite?.referralLink || '';
  const count = invite?.referralCount || 0;

  function handleShare() {
    if (!link) return;
    tapHaptic('medium');
    const text = t('im.shareText');
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
    try {
      const wa = (window as any).Telegram?.WebApp;
      if (wa?.openTelegramLink) {
        wa.openTelegramLink(shareUrl);
      } else {
        window.open(shareUrl, '_blank');
      }
    } catch {
      window.open(shareUrl, '_blank');
    }
  }

  async function handleCopy() {
    if (!link) return;
    const ok = await copyText(link);
    if (!ok) {
      notifyHaptic('error');
      return;
    }
    notifyHaptic('success');
    setCopied(true);
    if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-bg text-content overflow-hidden">
      {/* Header — mockup 11._invite: round back button + large left-aligned title */}
      <header className="flex items-center gap-3 px-3 pt-[calc(14px+var(--safe-top))] pb-2 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="w-11 h-11 rounded-full bg-surface border border-border text-content shrink-0"
          onClick={() => { tapHaptic('light'); navigate(screenParams?.from || 'profile'); }}
          aria-label={t('common.goBack')}
        >
          <ArrowLeft size={20} />
        </Button>
        <h1 className="text-2xl font-bold tracking-tight text-content truncate">{'Invite friends'}</h1>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-3 pt-2.5 pb-4 flex flex-col gap-4">
        {/* Referral hero card */}
        <section className="rounded-2xl bg-surface border border-border p-4 flex flex-col items-center text-center gap-2.5">
          <div className="w-12 h-12 rounded-full bg-primary-subtle text-primary flex items-center justify-center">
            <Gift size={24} />
          </div>
          <p className="text-2xl font-bold text-content tracking-tight">{"Get +15 free minutes each!"}</p>
          <p className="text-sm text-content-secondary max-w-[300px] leading-relaxed">{t('im.subtitle')}</p>
        </section>

        {/* How it works — 3 micro-steps */}
        <section className="grid grid-cols-3 gap-2" aria-label={"How it works"}>
          {([
            ['1', 'Share link', 'Send to a friend', 'bg-primary-subtle text-primary'],
            ['2', 'Friend joins', 'Opens Tiloch bot', 'bg-surface-2 text-accent-cyan'],
            ['3', 'Get +15m', 'Added for both!', 'bg-success-soft text-success'],
          ] as const).map(([n, title, sub, tone]) => (
            <div key={n} className="rounded-lg bg-surface border border-border px-2 py-3 flex flex-col items-center text-center gap-1">
              <span className={`w-7 h-7 rounded-full text-sm font-semibold flex items-center justify-center ${tone}`}>{n}</span>
              <span className="text-sm font-semibold text-content leading-tight">{title}</span>
              <span className="text-xs text-content-secondary leading-tight">{sub}</span>
            </div>
          ))}
        </section>

        {error && !loaded ? (
          <div className="p-4 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text text-center flex flex-col items-center gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => { tapHaptic('light'); loadInvite(); }}
              className="chip"
            >
              <RotateCcw size={16} aria-hidden="true" />
              <span>{"Retry"}</span>
            </button>
          </div>
        ) : !loaded ? (
          <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading invite details">
            <div className="flex flex-col gap-2">
              <Skeleton width={110} height={12} />
              <div className="rounded-lg bg-surface border border-border py-2 pl-4 pr-2 flex items-center justify-between gap-2 min-h-[60px]">
                <Skeleton width="65%" height={14} />
                <Skeleton width={88} height={40} radius="var(--radius-full)" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-surface border border-border px-4 py-3 flex items-center justify-between gap-2">
                <Skeleton width={48} height={14} />
                <Skeleton width={56} height={16} />
              </div>
              <div className="rounded-lg bg-surface border border-border px-4 py-3 flex items-center justify-between gap-2">
                <Skeleton width={48} height={14} />
                <Skeleton width={44} height={16} />
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Link box */}
            {link && (
              <section className="flex flex-col gap-2">
                <span className="eyebrow px-1">{"Your invite link"}</span>
                <div
                  onClick={() => void handleCopy()}
                  className="rounded-lg bg-surface border border-border py-2 pl-4 pr-2 flex items-center justify-between gap-2 cursor-pointer active:bg-surface-2 transition-colors"
                >
                  <span className="text-sm text-content truncate flex-1">{link}</span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); void handleCopy(); }}
                    className={`min-h-[44px] px-4 rounded-full border text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                      copied
                        ? 'bg-success-soft border-success text-success'
                        : 'bg-primary-subtle border-primary text-primary'
                    }`}
                  >
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    <span>{copied ? t('im.copied') : t('im.copy')}</span>
                  </button>
                </div>
              </section>
            )}

            {/* Stats — 2 cells, label left, value right */}
            <section className="grid grid-cols-2 gap-2 tabular-nums">
              <div className="rounded-lg bg-surface border border-border px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 min-w-0">
                <span className="text-sm text-content-secondary truncate">{'Joined'}</span>
                <span className="text-sm sm:text-base font-semibold text-content whitespace-nowrap">{loaded ? `${count} ${count === 1 ? 'friend' : 'friends'}` : '-'}</span>
              </div>
              <div className="rounded-lg bg-surface border border-border px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 min-w-0">
                <span className="text-sm text-content-secondary truncate">{'Earned'}</span>
                <span className="text-sm sm:text-base font-semibold text-success whitespace-nowrap">{loaded ? `+${invite?.bonusMinutes ?? count * 15}${'m'}` : '-'}</span>
              </div>
            </section>

            {/* Friends who joined with this link — design-reference/11._invite */}
            {loaded && (invite?.recentReferrals?.length ?? 0) > 0 && (
              <section className="rounded-2xl bg-surface border border-border overflow-hidden">
                {(invite.recentReferrals as Array<{ name: string; minutes: number }>).map((r, i) => (
                  <div
                    key={`${r.name}-${i}`}
                    className={`px-4 py-2.5 flex items-center justify-between gap-3 ${i > 0 ? 'border-t border-border' : ''}`}
                  >
                    <span className="text-base text-content truncate">{r.name}</span>
                    <span className="text-xs font-semibold text-success tabular-nums shrink-0">{`+${r.minutes}m credited`}</span>
                  </div>
                ))}
              </section>
            )}
          </>
        )}
      </div>

      {/* CTA */}
      <div className="px-3 pt-2 pb-[calc(14px+var(--safe-bottom))] bg-bg shrink-0">
        <Button onClick={handleShare} disabled={!loaded || !link} className="w-full rounded-full" size="lg">
          <Send size={20} />
          <span>{'Share on Telegram'}</span>
        </Button>
      </div>
    </div>
  );
}
