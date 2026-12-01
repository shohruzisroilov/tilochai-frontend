import { useEffect, useState } from 'react';
import { rateSession, sendFriendRequest, trackEvent, getMe } from '../api/endpoints';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import { playStarSound } from '../utils/audio';
import ReportSheet from '../components/ReportSheet';
import DailyLimitPrompt from '../components/DailyLimitPrompt';
import { getDailyQuota } from '../lib/utils';
import { Check, Flag, PartyPopper, LogOut, Clock, UserPlus, Gift, Flame, Phone, ThumbsUp, ThumbsDown } from 'lucide-react';

function ThumbsVote({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const isUp = value >= 4;
  const isDown = value > 0 && value < 4;
  return (
    <div className="grid grid-cols-2 gap-3 w-full" role="radiogroup" aria-label={'Rating'}>
      <button
        type="button"
        role="radio"
        aria-checked={isUp}
        onClick={() => { selectionHaptic(); playStarSound(5); onChange(5); }}
        className={`min-h-[52px] rounded-lg border font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors active:scale-95 ${
          isUp
            ? 'bg-success-soft border-success text-success'
            : 'bg-surface-2 border-border text-content'
        }`}
      >
        <ThumbsUp size={18} className="text-success" aria-hidden="true" />
        <span>{'Good'}</span>
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={isDown}
        onClick={() => { selectionHaptic(); playStarSound(2); onChange(1); }}
        className={`min-h-[52px] rounded-lg border font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors active:scale-95 ${
          isDown
            ? 'bg-danger-soft border-danger text-danger-text'
            : 'bg-surface-2 border-border text-content'
        }`}
      >
        <ThumbsDown size={18} className="text-danger-text" aria-hidden="true" />
        <span>{'Bad'}</span>
      </button>
    </div>
  );
}

export default function SessionEnd() {
  const { user, session, screenParams, navigate, clearSession, setMatchingStatus } = useAppStore();
  const { dailyLimit } = getDailyQuota(user);
  const t = useT();
  const [progress, setProgress] = useState<{ total_sessions: number; total_minutes: number; streakCount: number } | null>(null);
  useEffect(() => {
    let cancelled = false;
    // Sessiya serverda yozilishiga ulgursin (session-end / bankSessionMinutes).
    const id = window.setTimeout(() => {
      getMe()
        .then((d) => {
          if (cancelled || !d?.stats) return;
          setProgress({
            total_sessions: Number(d.stats.total_sessions) || 0,
            total_minutes: Number(d.stats.total_minutes) || 0,
            streakCount: Number(d.stats.streakCount) || 0,
          });
        })
        .catch(() => {});
    }, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, []);
  const [rating, setRating] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportDone, setReportDone] = useState<string | null>(null);

  const sessionId = screenParams?.sessionId || session?.id;
  const partnerName = session?.partnerName || t('common.yourPartner');
  const reason = screenParams?.reason;
  const [friendStatus, setFriendStatus] = useState<'idle' | 'sending' | 'pending' | 'accepted'>('idle');
  const setAppError = useAppStore((s) => s.setAppError);
  const bumpFriendsRefresh = useAppStore((s) => s.bumpFriendsRefresh);

  function handleGoHome() {
    tapHaptic('light');
    clearSession();
    setMatchingStatus('idle');
    navigate('home');
  }

  useTelegramBackButton(handleGoHome);

  useEffect(() => {
    trackEvent('call_ended', { reason: String(reason || 'ended') });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dur = (() => {
    if (screenParams?.elapsed) return screenParams.elapsed;
    if (session?.startedAt && session?.endedAt) {
      return Math.floor((new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 1000);
    }
    if (session?.startedAt) {
      return Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000);
    }
    return null;
  })();

  const durText = dur != null && dur > 0
    ? dur < 60
      ? `${dur}s`
      : `${Math.floor(dur / 60)}m ${dur % 60 > 0 ? `${dur % 60}s` : ''}`
    : null;

  async function handleRate() {
    if (!rating) return;
    tapHaptic('medium');
    if (sessionId) {
      setLoading(true);
      try { await rateSession(sessionId, rating); } catch { }
    }
    setSubmitted(true);
    setLoading(false);
  }

  function goMatch() {
    tapHaptic('light');
    clearSession();
    setMatchingStatus('idle');
    navigate('matching');
  }



  const heading =
    reason === 'daily_limit'
      ? `Daily ${dailyLimit}m Limit Reached`
      : reason === 'partner_left'
        ? t('se.partnerLeft')
        : t('se.complete');

  return (
    <div className="end-screen">
      <div className="end-body scale-in">

        {/* ── Summary (design-reference/5._session_end): status ring, label, big duration ── */}
        <section className="flex flex-col items-center text-center gap-3 w-full">
          <span className={`end-ico${reason === 'daily_limit' ? ' end-ico--vip' : reason === 'partner_left' ? ' end-ico--muted' : ''}`}>
            {reason === 'daily_limit' ? (
              <Clock size={28} />
            ) : reason === 'partner_left' ? (
              <LogOut size={26} />
            ) : (
              <PartyPopper size={26} />
            )}
            {reason !== 'daily_limit' && reason !== 'partner_left' && (
              <span className="end-ico__check" aria-hidden="true">
                <Check size={14} strokeWidth={3} />
              </span>
            )}
          </span>

          <div className="flex flex-col gap-1">
            {durText ? (
              <>
                <span className={`end-eyebrow${reason === 'daily_limit' ? ' end-eyebrow--vip' : reason === 'partner_left' ? ' end-eyebrow--muted' : ''}`}>
                  {heading}
                </span>
                <h1 className="end-duration num" aria-label={`${t('se.duration')}: ${durText}`}>{durText}</h1>
              </>
            ) : (
              <h1 className="text-2xl font-bold text-content">{heading}</h1>
            )}
            <p className="text-sm text-content-secondary leading-relaxed max-w-[320px]">
              {reason === 'daily_limit'
                ? `Great practice! Today's ${dailyLimit} free minutes are done. New minutes come tomorrow. Want more now? Invite a friend (+15 min for both) or get Premium.`
                : reason === 'partner_left'
                  ? t('se.partnerLeftDesc', { name: partnerName })
                  : t('se.greatConv', { name: partnerName })}
            </p>
          </div>

          {/* Progress strip: suhbatdan keyin "nimaga erishdim?" degan savolga javob va ertaga
              qaytishga sabab (streak). Suhbat yozilgach /me dan yangi raqamlar olinadi. */}
          {progress && progress.total_sessions > 0 && (
            <div className="w-full fade-up flex flex-col gap-2" aria-label={'Your progress'}>
              <div className="grid grid-cols-3 divide-x divide-border rounded-2xl bg-surface border border-border py-2.5 tabular-nums">
                <div className="flex flex-col items-center justify-center px-1">
                  <span className="text-md font-bold text-accent-cyan">{progress.total_minutes}{'m'}</span>
                  <span className="text-xs text-content-secondary">{'minutes spoken'}</span>
                </div>
                <div className="flex flex-col items-center justify-center px-1">
                  <span className="text-md font-bold text-vip inline-flex items-center gap-1">
                    <Flame size={16} aria-hidden="true" />
                    {progress.streakCount}{'d'}
                  </span>
                  <span className="text-xs text-content-secondary">
                    {progress.streakCount === 1 ? 'day in a row' : 'days in a row'}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center px-1">
                  <span className="text-md font-bold text-content">{progress.total_sessions}</span>
                  <span className="text-xs text-content-secondary">{'talks'}</span>
                </div>
              </div>
              <p className="text-xs text-content-secondary">
                {progress.streakCount > 0
                  ? 'Come back tomorrow. Don’t lose your streak!'
                  : 'Talk again tomorrow and start a streak.'}
              </p>
            </div>
          )}
        </section>

        {/* ── Partner card: rating + add friend ── */}
        <section className="w-full rounded-2xl bg-surface border border-border p-4 flex flex-col gap-3">
          {!submitted ? (
            <div className="end-rate fade-up">
              <p className="text-md font-bold text-content">{t('se.rate')}</p>
              <ThumbsVote value={rating} onChange={setRating} />
              <button className="btn-primary w-full" onClick={handleRate} disabled={!rating || loading}>
                {loading ? t('se.submitting') : t('se.submit')}
              </button>
              <button className="end-skip" onClick={() => setSubmitted(true)}>{t('se.skip')}</button>
            </div>
          ) : (
            <div className="end-thanks fade-up flex flex-col items-center gap-2">
              <p>{t('se.thanks')}</p>
              {rating >= 4 && reason !== 'daily_limit' && (
                <button
                  type="button"
                  onClick={() => {
                    tapHaptic('light');
                    navigate('invite', { from: 'session_end' });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-4 rounded-full bg-surface-2 border border-border text-sm font-semibold text-content"
                >
                  <Gift size={16} className="text-primary" aria-hidden="true" />
                  <span>{"Enjoyed it? Invite a friend (+15 min)"}</span>
                </button>
              )}
            </div>
          )}

          {sessionId && (
            <button
              type="button"
              disabled={friendStatus !== 'idle'}
              className="w-full min-h-[44px] rounded-full bg-surface-2 border border-border inline-flex items-center justify-center gap-2 text-primary font-semibold active:scale-[0.98] transition-transform disabled:opacity-70"
              onClick={async () => {
                tapHaptic('light');
                setFriendStatus('sending');
                try {
                  const res = await sendFriendRequest({ sessionId });
                  bumpFriendsRefresh();
                  setFriendStatus(res?.status === 'accepted' ? 'accepted' : 'pending');
                } catch (err: any) {
                  setFriendStatus('idle');
                  setAppError(err?.response?.data?.error || 'Could not send friend request');
                }
              }}
            >
              {friendStatus === 'accepted' ? (
                <>
                  <Check size={16} />
                  <span>{"Friend added"}</span>
                </>
              ) : friendStatus === 'pending' ? (
                <>
                  <Check size={16} />
                  <span>{"Request sent"}</span>
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  <span>{friendStatus === 'sending' ? t('se.submitting') : 'Add friend'}</span>
                </>
              )}
            </button>
          )}
        </section>

        {/* ── Footer actions ── */}
        <div className="end-actions fade-up">
          {reason === 'daily_limit' ? (
            <DailyLimitPrompt
              dailyLimit={dailyLimit}
              onPremium={() => navigate('premium', { from: 'session_end' })}
              onInvite={() => navigate('invite', { from: 'session_end' })}
            />
          ) : (
            <button className="btn-primary w-full" onClick={goMatch}>
              <Phone size={20} aria-hidden="true" />
              <span>{t('se.findAnother')}</span>
            </button>
          )}
          <button className="btn-secondary w-full" onClick={handleGoHome}>{"Back home"}</button>
        </div>

        {(reportDone ? (
          <p className="end-report-done"><Check size={16} /> {reportDone}</p>
        ) : sessionId ? (
          <button className="end-report" onClick={() => { tapHaptic('light'); setReportOpen(true); }}>
            <Flag size={16} /> {t('rep.link')}
          </button>
        ) : null)}

      </div>


      {reportOpen && (
        <ReportSheet
          sessionId={sessionId}
          partnerName={partnerName}
          onClose={() => setReportOpen(false)}
          onDone={(msg: string) => { setReportDone(msg); setReportOpen(false); }}
        />
      )}

      <style>{`
        .end-screen {
          display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
          padding: calc(var(--space-6) + env(safe-area-inset-top, 0px)) var(--space-4) calc(var(--space-6) + env(safe-area-inset-bottom, 0px));
          flex: 1; background: var(--bg);
          overflow-y: auto; overflow-x: hidden; width: 100%; position: relative;
        }
        .end-body {
          width: 100%; max-width: 400px;
          display: flex; flex-direction: column; align-items: center;
          gap: var(--space-5); text-align: center;
        }
        /* Holat halqasi (design-reference/5._session_end): yashil chegara + pastki burchakda belgi. */
        .end-ico {
          position: relative;
          width: 80px; height: 80px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          background: var(--success-bg);
          border: 2px solid var(--success);
          color: var(--success);
        }
        .end-ico--vip { background: var(--vip-bg); border-color: var(--vip-text); color: var(--vip-text); }
        .end-ico--muted { background: var(--surface-2); border-color: var(--border-strong); color: var(--text-secondary); }
        .end-ico__check {
          position: absolute; right: -4px; bottom: -4px;
          width: 28px; height: 28px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          background: var(--success); color: var(--bg);
          border: 2px solid var(--bg);
        }
        .end-eyebrow {
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          text-transform: uppercase; letter-spacing: 0.06em;
          color: var(--success);
        }
        .end-eyebrow--vip { color: var(--vip-text); }
        .end-eyebrow--muted { color: var(--text-secondary); }
        .end-duration {
          font-size: 40px; line-height: 1.1; font-weight: var(--weight-heavy);
          letter-spacing: -0.02em; color: var(--text-primary);
        }

        .end-rate { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); width: 100%; }

        .end-skip {
          font-size: var(--text-sm); color: var(--text-tertiary);
          min-height: 44px; padding: 0 var(--space-3); font-weight: var(--weight-semi);
        }
        .end-skip:active { color: var(--text-secondary); }

        .end-thanks { font-size: var(--text-base); font-weight: var(--weight-bold); color: var(--success); }
        .end-actions { display: flex; flex-direction: column; gap: var(--space-2); width: 100%; }


        .end-report {
          display: flex; align-items: center; justify-content: center; gap: var(--space-1-5);
          font-size: var(--text-xs); color: var(--text-tertiary);
          min-height: 44px; padding: 0 var(--space-3); font-weight: var(--weight-semi);
        }
        .end-report:active { color: var(--text-secondary); }
        .end-report-done {
          display: flex; align-items: center; justify-content: center; gap: var(--space-1-5);
          font-size: var(--text-xs); color: var(--success);
          min-height: 44px;
        }
      `}</style>
    </div>
  );
}
