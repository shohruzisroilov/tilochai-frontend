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
import { Check, Flag, PartyPopper, LogOut, Clock, UserPlus, Gift } from 'lucide-react';

function ThumbsVote({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const isUp = value >= 4;
  const isDown = value > 0 && value < 4;
  return (
    <div className="grid grid-cols-2 gap-3 w-full max-w-[260px] mx-auto" role="radiogroup" aria-label={'Rating'}>
      <button
        type="button"
        role="radio"
        aria-checked={isUp}
        onClick={() => { selectionHaptic(); playStarSound(5); onChange(5); }}
        className={`h-14 rounded-2xl border font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-95 ${
          isUp
            ? 'bg-success-soft border-emerald-500 text-success shadow-sm'
            : 'bg-surface-2 border-border text-content'
        }`}
      >
        <span className="text-xl leading-none">👍</span>
        <span>{'Good'}</span>
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={isDown}
        onClick={() => { selectionHaptic(); playStarSound(2); onChange(1); }}
        className={`h-14 rounded-2xl border font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-95 ${
          isDown
            ? 'bg-danger-soft border-rose-500 text-danger-text shadow-sm'
            : 'bg-surface-2 border-border text-content'
        }`}
      >
        <span className="text-xl leading-none">👎</span>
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



  return (
    <div className="end-screen">
      <div className="end-body scale-in">

        <span className="end-ico">
          {reason === 'daily_limit' ? (
            <Clock size={28} className="text-vip" />
          ) : reason === 'partner_left' ? (
            <LogOut size={26} />
          ) : (
            <PartyPopper size={26} />
          )}
        </span>

        <div className="end-head">
          <h2>
            {reason === 'daily_limit'
              ? `Daily ${dailyLimit}m Limit Reached`
              : reason === 'partner_left'
                ? t('se.partnerLeft')
                : t('se.complete')}
          </h2>
          <p>
            {reason === 'daily_limit'
              ? `Great practice! Today's ${dailyLimit} free minutes are done. New minutes come tomorrow. Want more now? Invite a friend (+15 min for both) or get Premium.`
              : reason === 'partner_left'
                ? t('se.partnerLeftDesc', { name: partnerName })
                : t('se.greatConv', { name: partnerName })}
          </p>
        </div>

        <div className="end-card">
          <div className="end-row">
            <span>{t('se.partner')}</span>
            <span className="end-row-val">{partnerName}</span>
          </div>
          {durText && (
            <div className="end-row">
              <span>{t('se.duration')}</span>
              <span className="end-row-val">{durText}</span>
            </div>
          )}
        </div>

        {/* Progress: suhbatdan keyin "nimaga erishdim?" degan savolga javob va ertaga qaytishga
            sabab (streak). Suhbat yozilgach /me dan yangi raqamlar olinadi. */}
        {progress && progress.total_sessions > 0 && (
          <div className="end-progress fade-up" aria-label={'Your progress'}>
            <div className="end-progress__title">{'Your progress'}</div>
            <div className="end-progress__row">
              {progress.streakCount > 0 && (
                <div className="end-progress__item">
                  <span className="end-progress__val">🔥 {progress.streakCount}</span>
                  <span className="end-progress__lbl">
                    {progress.streakCount === 1 ? 'day in a row' : 'days in a row'}
                  </span>
                </div>
              )}
              <div className="end-progress__item">
                <span className="end-progress__val">{progress.total_minutes}</span>
                <span className="end-progress__lbl">{'minutes spoken'}</span>
              </div>
              <div className="end-progress__item">
                <span className="end-progress__val">{progress.total_sessions}</span>
                <span className="end-progress__lbl">{'talks'}</span>
              </div>
            </div>
            <p className="end-progress__hint">
              {progress.streakCount > 0
                ? 'Come back tomorrow. Don’t lose your streak!'
                : 'Talk again tomorrow and start a streak.'}
            </p>
          </div>
        )}


        {(
          !submitted ? (
            <div className="end-rate fade-up">
              <p className="end-rate-title">{t('se.rate')}</p>
              <ThumbsVote value={rating} onChange={setRating} />
              <button className="btn-primary" onClick={handleRate} disabled={!rating || loading}>
                {loading ? t('se.submitting') : t('se.submit')}
              </button>
              <button className="end-skip" onClick={() => setSubmitted(true)}>{t('se.skip')}</button>
            </div>
          ) : (
            <div className="end-thanks fade-up space-y-2">
              <p>{t('se.thanks')}</p>
              {rating >= 4 && reason !== 'daily_limit' && (
                <button
                  type="button"
                  onClick={() => {
                    tapHaptic('light');
                    navigate('invite', { from: 'session_end' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-subtle text-primary text-xs font-bold active:scale-95 transition-transform"
                >
                  <Gift size={13} />
                  <span>{"Enjoyed it? Invite a friend (+15 min)"}</span>
                </button>
              )}
            </div>
          )
        )}

        <div className="end-actions fade-up" style={{ width: '100%', marginTop: 12 }}>
          {reason === 'daily_limit' ? (
            <DailyLimitPrompt
              dailyLimit={dailyLimit}
              onPremium={() => navigate('premium', { from: 'session_end' })}
              onInvite={() => navigate('invite', { from: 'session_end' })}
            />
          ) : (
            <button className="btn-primary" onClick={goMatch}>{t('se.findAnother')}</button>
          )}
          {sessionId && (
            <button
              type="button"
              disabled={friendStatus !== 'idle'}
              className="btn-secondary flex items-center justify-center gap-2"
              style={{ marginTop: 8 }}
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
          <button className="btn-secondary" style={{ marginTop: 8 }} onClick={handleGoHome}>{"Back home"}</button>
        </div>

        {(reportDone ? (
          <p className="end-report-done"><Check size={14} /> {reportDone}</p>
        ) : sessionId ? (
          <button className="end-report" onClick={() => { tapHaptic('light'); setReportOpen(true); }}>
            <Flag size={14} /> {t('rep.link')}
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
          padding: calc(28px + env(safe-area-inset-top, 0px)) 16px calc(32px + env(safe-area-inset-bottom, 0px));
          flex: 1; background: var(--bg);
          overflow-y: auto; overflow-x: hidden; width: 100%; position: relative;
        }
        .end-body {
          width: 100%; max-width: 340px;
          display: flex; flex-direction: column; align-items: center;
          gap: 16px; text-align: center;
        }
        .end-ico {
          width: 72px; height: 72px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          background: linear-gradient(135deg, rgba(var(--primary-rgb), 0.35), rgba(0, 178, 254, 0.35));
          border: 1.5px solid rgba(var(--primary-rgb), 0.4);
          color: var(--primary);
          box-shadow: 0 8px 24px rgba(var(--primary-rgb), 0.35);
        }
        .end-head h2 {
          font-size: var(--text-lg); font-weight: 800; letter-spacing: -0.4px; color: var(--text-primary);
        }
        .end-head p  { font-size: var(--text-sm); color: var(--text-secondary); margin-top: 4px; line-height: 1.4; }

        .end-card {
          width: 100%; background: var(--surface);
          border: 1px solid var(--border); border-radius: var(--radius-lg);
          padding: 6px 0; display: flex; flex-direction: column;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
        }
        .end-row {
          display: flex; justify-content: space-between; align-items: center;
          padding: 12px 18px;
          font-size: var(--text-sm); color: var(--text-secondary);
          border-bottom: 1px solid var(--border);
        }
        .end-row:last-child { border-bottom: none; }
        .end-row-val { font-weight: 700; color: var(--text-primary); }

        .end-rate { display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%; }
        .end-rate-title { font-size: var(--text-base); font-weight: 700; color: var(--text-primary); }
        .end-rate-label { font-size: var(--text-sm); color: var(--primary); min-height: 20px; font-weight: 600; }

        .stars { display: flex; gap: 6px; }
        .star {
          width: 48px; height: 48px;
          display: flex; align-items: center; justify-content: center;
          color: rgba(148, 163, 184, 0.35);
          transition: transform 0.15s, color 0.15s;
          background: transparent; border: none; cursor: pointer;
        }
        .star.on     { color: var(--vip-text); fill: var(--vip-text); filter: drop-shadow(0 0 6px rgba(245, 158, 11, 0.5)); }
        .star:active { transform: scale(0.88); }

        .end-skip {
          font-size: var(--text-sm); color: var(--text-tertiary);
          padding: 8px; font-weight: 600; transition: color 0.15s;
          background: transparent; border: none; cursor: pointer;
        }
        .end-skip:active { color: var(--text-secondary); }

        .end-thanks { font-size: var(--text-base); font-weight: 700; color: var(--success); }
        .end-actions { display: flex; flex-direction: column; gap: 8px; width: 100%; }

        .end-actions .btn-primary {
          background: var(--brand);
          color: #FFFFFF; border: none; font-weight: 700; border-radius: var(--radius-md);
          min-height: 48px; box-shadow: 0 4px 16px rgba(var(--primary-rgb), 0.35);
        }
        .end-actions .btn-secondary {
          background: var(--surface); color: var(--text-primary);
          border: 1px solid var(--border); border-radius: var(--radius-md);
          min-height: 48px;
        }

        /* ── Post-Session Celebration Banner ── */
        .end-progress {
          margin-top: 14px; padding: 14px 16px; border-radius: var(--radius-lg);
          background: var(--surface); border: 1px solid var(--border);
        }
        .end-progress__title { font-size: var(--text-sm); font-weight: 800; color: var(--text-secondary); margin-bottom: 10px; }
        .end-progress__row { display: flex; gap: 10px; }
        .end-progress__item { flex: 1; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px; }
        .end-progress__val { font-size: var(--text-lg); font-weight: 900; color: var(--text-primary); font-variant-numeric: tabular-nums; }
        .end-progress__lbl { font-size: var(--text-xs); font-weight: 600; color: var(--text-secondary); }
        .end-progress__hint { margin-top: 10px; font-size: var(--text-sm); color: var(--text-secondary); text-align: center; }

        .end-report {
          display: flex; align-items: center; justify-content: center; gap: 6px;
          font-size: var(--text-xs); color: var(--text-tertiary);
          padding: 8px; font-weight: 600; margin-top: 4px;
          background: transparent; border: none; cursor: pointer;
        }
        .end-report:active { color: var(--text-secondary); }
        .end-report-done {
          display: flex; align-items: center; justify-content: center; gap: 6px;
          font-size: var(--text-xs); color: var(--success);
          padding: 8px; margin-top: 4px;
        }
      `}</style>
    </div>
  );
}
