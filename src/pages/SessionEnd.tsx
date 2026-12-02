import { useCallback, useEffect, useState } from 'react';
import { rateSession, sendFriendRequest, trackEvent, getMe } from '../api/endpoints';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import ReportSheet from '../components/ReportSheet';
import DailyLimitPrompt from '../components/DailyLimitPrompt';
import { getDailyQuota } from '../lib/utils';
import { Check, Flag, LogOut, Clock, RotateCcw, UserPlus, Flame, Phone, ThumbsUp, ThumbsDown } from 'lucide-react';
import Avatar from '../components/Avatar';

function ThumbsVote({ value, onChange, disabled = false }: { value: number; onChange: (v: number) => void; disabled?: boolean }) {
  const isUp = value >= 4;
  const isDown = value > 0 && value < 4;
  return (
    <div className="grid grid-cols-2 gap-3 w-full" role="radiogroup" aria-label={'Rating'}>
      <button
        type="button"
        role="radio"
        aria-checked={isUp}
        disabled={disabled}
        onClick={() => { selectionHaptic(); onChange(5); }}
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
        disabled={disabled}
        onClick={() => { selectionHaptic(); onChange(1); }}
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
  const sessionId = screenParams?.sessionId || session?.id;
  const partnerName = session?.partnerName || t('common.yourPartner');
  const reason = screenParams?.reason;
  const [friendStatus, setFriendStatus] = useState<'idle' | 'sending' | 'pending' | 'accepted'>('idle');
  const [progress, setProgress] = useState<{ total_sessions: number; total_minutes: number; streakCount: number } | null>(null);
  const [progressError, setProgressError] = useState(false);

  const loadProgress = useCallback(async () => {
    setProgressError(false);
    try {
      const d = await getMe();
      if (d?.stats) {
        setProgress({
          total_sessions: Number(d.stats.total_sessions) || 0,
          total_minutes: Number(d.stats.total_minutes) || 0,
          streakCount: Number(d.stats.streakCount) || 0,
        });
      }
      if (sessionId && Array.isArray(d?.recentSessions)) {
        const match = d.recentSessions.find((s: any) => String(s.id) === String(sessionId));
        if (match?.friendship_status === 'accepted' || match?.friendship_status === 'pending') {
          setFriendStatus((prev) => (prev === 'idle' ? match.friendship_status : prev));
        }
      }
    } catch {
      setProgressError(true);
    }
  }, [sessionId]);

  useEffect(() => {
    let cancelled = false;
    // Sessiya serverda yozilishiga ulgursin (session-end / bankSessionMinutes).
    const id = window.setTimeout(() => {
      if (!cancelled) void loadProgress();
    }, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [loadProgress]);

  const [rating, setRating] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportDone, setReportDone] = useState<string | null>(null);
  const setAppError = useAppStore((s) => s.setAppError);
  const bumpFriendsRefresh = useAppStore((s) => s.bumpFriendsRefresh);

  function handleGoHome() {
    tapHaptic('light');
    clearSession();
    setMatchingStatus('idle');
    navigate('home');
  }

  useTelegramBackButton(() => {
    if (reportOpen) {
      tapHaptic('light');
      setReportOpen(false);
    } else {
      handleGoHome();
    }
  });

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

  async function rateNow(value: number) {
    if (submitted || ratingBusy) return;
    tapHaptic('medium');
    setRating(value);
    setRatingError(null);
    if (!sessionId) {
      setSubmitted(true);
      return;
    }
    setRatingBusy(true);
    try {
      await rateSession(sessionId, value);
      setSubmitted(true);
    } catch {
      setRating(0);
      setSubmitted(false);
      setRatingError('Could not save rating. Please try again.');
    } finally {
      setRatingBusy(false);
    }
  }

  // This talk's length for the "Spoken" cell.
  const spokenText = dur != null && dur > 0 ? (dur < 60 ? `+${dur}s` : `+${Math.round(dur / 60)}m`) : '—';

  function goMatch() {
    tapHaptic('light');
    clearSession();
    setMatchingStatus('idle');
    navigate('matching');
  }



  const heading =
    reason === 'daily_limit'
      ? `Daily ${dailyLimit}m limit reached`
      : reason === 'partner_left'
        ? t('se.partnerLeft')
        : 'Talk completed';

  return (
    <div className="end-screen">
      <div className="end-body scale-in">

        {/* ── Summary (design-reference/5._session_end): partner ring, label, big duration ── */}
        <section className="flex flex-col items-center text-center gap-3 w-full">
          {reason === 'daily_limit' || reason === 'partner_left' ? (
            <span className={`end-ico${reason === 'daily_limit' ? ' end-ico--vip' : ' end-ico--muted'}`}>
              {reason === 'daily_limit' ? <Clock size={28} /> : <LogOut size={26} />}
            </span>
          ) : (
            <span className="end-avatar">
              <Avatar name={session?.partnerName} avatarUrl={session?.partnerAvatarUrl} size={72} />
              <span className="end-ico__check" aria-hidden="true">
                <Check size={14} strokeWidth={3} />
              </span>
            </span>
          )}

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
            {reason !== 'daily_limit' && (
              <p className="text-sm text-content-secondary leading-relaxed max-w-[320px]">
                {reason === 'partner_left'
                  ? t('se.partnerLeftDesc', { name: partnerName })
                  : `Awesome talk with ${partnerName}${session?.partnerLevel ? ` (${t(`level.${session.partnerLevel}`)})` : ''}! Every call makes you better.`}
              </p>
            )}
          </div>

          {/* Session strip: this talk's minutes, streak, total talks. Streak and talks come
              from /me once the server has written the session. */}
          <div className="w-full grid grid-cols-3 divide-x divide-border rounded-2xl bg-surface border border-border py-2.5 tabular-nums">
            <div className="flex flex-col items-center justify-center px-1">
              <span className="text-md font-bold text-accent-cyan">{spokenText}</span>
              <span className="text-xs text-content-secondary">{'Spoken'}</span>
            </div>
            <div className="flex flex-col items-center justify-center px-1">
              <span className="text-md font-bold text-vip inline-flex items-center gap-1">
                <Flame size={16} aria-hidden="true" />
                {progress ? `${progress.streakCount}d` : '—'}
              </span>
              <span className="text-xs text-content-secondary">{'Streak'}</span>
            </div>
            <div className="flex flex-col items-center justify-center px-1">
              <span className="text-md font-bold text-content">{progress ? progress.total_sessions : '—'}</span>
              <span className="text-xs text-content-secondary">{'Talks'}</span>
            </div>
          </div>
          {progressError && (
            <button
              type="button"
              onClick={() => { tapHaptic('light'); void loadProgress(); }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-secondary min-h-[36px] px-3 rounded-full bg-surface border border-border"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>{'Stats unavailable · Tap to retry'}</span>
            </button>
          )}
        </section>

        {/* ── Partner card: rating + add friend ── */}
        <section className="w-full rounded-2xl bg-surface border border-border p-4 flex flex-col gap-3">
          <div className="flex flex-col items-center gap-0.5 text-center">
            <h2 className="text-md font-bold text-content">{`How was ${partnerName}?`}</h2>
            <p className={`text-xs ${ratingError ? 'text-danger-text font-medium' : 'text-content-secondary'}`}>
              {ratingError
                ? ratingError
                : submitted
                ? t('se.thanks')
                : 'Your feedback helps everyone find great partners'}
            </p>
          </div>
          {/* A tap rates at once (no separate Send step), as in the mockup. */}
          <ThumbsVote value={rating} onChange={rateNow} disabled={submitted || ratingBusy} />

          {sessionId && (
            <button
              type="button"
              disabled={friendStatus !== 'idle'}
              className="w-full min-h-[44px] px-4 rounded-full bg-surface-2 border border-border inline-flex items-center justify-center gap-2 text-primary font-semibold active:scale-[0.98] transition-transform disabled:opacity-70"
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
                  <Check size={16} className="shrink-0" />
                  <span className="truncate">{"Friend added"}</span>
                </>
              ) : friendStatus === 'pending' ? (
                <>
                  <Check size={16} className="shrink-0" />
                  <span className="truncate">{"Request sent"}</span>
                </>
              ) : (
                <>
                  <UserPlus size={16} className="shrink-0" />
                  <span className="truncate">{friendStatus === 'sending' ? t('se.submitting') : `Add ${partnerName} as friend`}</span>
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
              onPremium={() => {
                clearSession();
                setMatchingStatus('idle');
                navigate('premium', { from: 'session_end' });
              }}
              onInvite={() => {
                clearSession();
                setMatchingStatus('idle');
                navigate('invite', { from: 'session_end' });
              }}
            />
          ) : (
            <button className="btn-primary w-full" onClick={goMatch}>
              <Phone size={20} aria-hidden="true" />
              <span>{'Find next partner'}</span>
            </button>
          )}
          <button className="btn-secondary w-full" onClick={handleGoHome}>{"Back to home"}</button>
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
          padding: calc(var(--space-5) + var(--safe-top)) var(--space-3) calc(var(--space-5) + var(--safe-bottom));
          flex: 1 1 0%; min-height: 0; background: var(--bg);
          overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; overscroll-behavior-y: contain;
          width: 100%; position: relative;
        }
        .end-body {
          width: 100%; max-width: 560px;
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
        .end-avatar {
          position: relative; display: inline-flex;
          padding: 2px; border-radius: 50%;
          border: 2px solid var(--success);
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
