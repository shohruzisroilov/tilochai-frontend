import { useCallback, useEffect, useState } from 'react';
import { getInvite } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import { useT } from '../i18n';
import { notifyHaptic, tapHaptic } from '../utils/haptics';
import { ArrowLeft, Check, Copy, Gift, RotateCcw, Send } from 'lucide-react';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';

export default function Invite() {
  const t = useT();
  const { invite, setInvite, navigate, screenParams, setUser } = useAppStore();

  useTelegramBackButton(() => navigate(screenParams?.from || 'profile'));
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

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

  function handleCopy() {
    if (!link) return;
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(link).catch(() => { });
      }
    } catch (e) { }
    notifyHaptic('success');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col h-full bg-bg text-content overflow-hidden">
      {/* Top bar */}
      <div className="app-bar">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          onClick={() => { tapHaptic('light'); navigate(screenParams?.from || 'profile'); }}
          aria-label={t('common.goBack')}
        >
          <ArrowLeft size={24} />
        </Button>
        <span className="app-bar__title">{t('im.title')}</span>
        <div className="app-bar__spacer" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 pt-3">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-2 py-2">
          <div className="w-14 h-14 rounded-2xl bg-vip-soft text-vip flex items-center justify-center">
            <Gift size={28} />
          </div>
          <h1 className="text-lg font-extrabold tracking-tight text-content">{t('im.title')}</h1>
          <p className="text-sm text-content-secondary max-w-[300px] leading-relaxed">{t('im.subtitle')}</p>
        </div>

        {error && !loaded ? (
          <div className="p-4 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text text-center flex flex-col items-center gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => { tapHaptic('light'); loadInvite(); }}
              className="chip"
            >
              <RotateCcw size={16} />
              <span>{"Retry"}</span>
            </button>
          </div>
        ) : (
          <>
            {/* Stats */}
            <Card className="p-4 flex items-center justify-around text-center">
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-2xl font-extrabold text-content tabular-nums">{loaded ? count : '-'}</span>
                <span className="text-xs text-content-secondary">{t('im.invited')}</span>
              </div>
              <div className="w-px h-8 bg-border" />
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-2xl font-extrabold text-success tabular-nums">{loaded ? `+${invite?.bonusMinutes ?? count * 15}${'m'}` : '-'}</span>
                <span className="text-xs text-content-secondary">{t('im.daysEarned')}</span>
              </div>
            </Card>

            {/* Link Box */}
            {loaded && link && (
              <Card
                onClick={handleCopy}
                className="p-3.5 border-dashed border-primary bg-surface flex items-center justify-between gap-2 cursor-pointer hover:bg-surface-2 transition-colors rounded-2xl"
              >
                <span className="text-sm text-primary truncate flex-1">{link}</span>
                <Button size="sm" type="button" className="shrink-0">
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copied ? t('im.copied') : t('im.copy')}</span>
                </Button>
              </Card>
            )}

          </>
        )}
      </div>

      {/* CTA */}
      <div className="p-4 pb-[calc(16px+env(safe-area-inset-bottom,0px))] border-t border-border bg-chrome shrink-0">
        <Button onClick={handleShare} disabled={!loaded || !link} className="w-full" size="lg">
          <Send size={20} />
          <span>{t('im.share')}</span>
        </Button>
      </div>
    </div>
  );
}
