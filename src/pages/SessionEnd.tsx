import { useEffect, useState } from 'react';
import { rateSession, sendFriendRequest, trackEvent, getMe } from '../api/endpoints';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import useAppStore from '../store/useAppStore';
import { useT, useTr } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import { playStarSound } from '../utils/audio';
import ReportSheet from '../components/ReportSheet';
import DailyLimitPrompt from '../components/DailyLimitPrompt';
import { getDailyQuota } from '../lib/utils';
import { Star, Check, Flag, PartyPopper, LogOut, Clock, UserPlus, Gift } from 'lucide-react';

function ThumbsVote({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const tr = useTr();
  const isUp = value >= 4;
  const isDown = value > 0 && value < 4;
  return (
    <div className="grid grid-cols-2 gap-3 w-full max-w-[260px] mx-auto" role="radiogroup" aria-label={tr('Rating', 'Baho')}>
      <button
        type="button"
        role="radio"
        aria-checked={isUp}
        onClick={() => { selectionHaptic(); playStarSound(5); onChange(5); }}
        className={`h-14 rounded-2xl border font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-95 ${
          isUp
            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-500 shadow-sm'
            : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-primary)]'
        }`}
      >
        <span className="text-xl leading-none">👍</span>
        <span>{tr('Good', 'Yaxshi')}</span>
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={isDown}
        onClick={() => { selectionHaptic(); playStarSound(2); onChange(1); }}
        className={`h-14 rounded-2xl border font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-95 ${
          isDown
            ? 'bg-rose-500/15 border-rose-500 text-rose-500 shadow-sm'
            : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-primary)]'
        }`}
      >
        <span className="text-xl leading-none">👎</span>
        <span>{tr('Bad', 'Yomon')}</span>
      </button>
    </div>
  );
}

export default function SessionEnd() {
  const { user, session, screenParams, navigate, clearSession, setMatchingStatus } = useAppStore();
  const { dailyLimit } = getDailyQuota(user);
  const t = useT();
  const tr = useTr();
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
  const LABELS = ['', t('se.rate.1'), t('se.rate.2'), t('se.rate.3'), t('se.rate.4'), t('se.rate.5')];
  const [rating, setRating] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportDone, setReportDone] = useState<string | null>(null);

  const isAi = !!screenParams?.isAi || !!session?.isAi;
  const aiStats = screenParams?.aiStats || null;
  const sessionId = screenParams?.sessionId || session?.id;
  const partnerName = isAi ? 'Tiloch AI' : (session?.partnerName || t('common.yourPartner'));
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
    trackEvent('call_ended', { isAi: Boolean(isAi), reason: String(reason || 'ended') });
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
    if (!isAi && sessionId) {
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
            <Clock size={28} className="text-amber-400" />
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
              ? tr(
                  `Your free ${dailyLimit} minutes for today are used. New minutes come tomorrow. Need more now? Invite a friend (you both get +15 min) or get Premium.`,
                  `Bugungi ${dailyLimit} daqiqalik bepul vaqtingiz tugadi. Yangi daqiqalar ertaga keladi. Hozir kerakmi? Do'st taklif qiling (ikkalangizga +15 daq) yoki Premium oling.`
                )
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
          <div className="end-progress fade-up" aria-label={tr('Your progress', 'Progressingiz')}>
            <div className="end-progress__title">{tr('Your progress', 'Progressingiz')}</div>
            <div className="end-progress__row">
              {progress.streakCount > 0 && (
                <div className="end-progress__item">
                  <span className="end-progress__val">🔥 {progress.streakCount}</span>
                  <span className="end-progress__lbl">
                    {progress.streakCount === 1 ? tr('day in a row', 'kunlik seriya') : tr('days in a row', 'kunlik seriya')}
                  </span>
                </div>
              )}
              <div className="end-progress__item">
                <span className="end-progress__val">{progress.total_minutes}</span>
                <span className="end-progress__lbl">{tr('minutes spoken', 'daqiqa gapirdingiz')}</span>
              </div>
              <div className="end-progress__item">
                <span className="end-progress__val">{progress.total_sessions}</span>
                <span className="end-progress__lbl">{tr('talks', 'suhbat')}</span>
              </div>
            </div>
            <p className="end-progress__hint">
              {progress.streakCount > 0
                ? tr('Come back tomorrow to keep your streak.', 'Seriyani uzmaslik uchun ertaga ham keling.')
                : tr('Talk again tomorrow to start a streak.', 'Ertaga ham gaplashsangiz, seriya boshlanadi.')}
            </p>
          </div>
        )}

        {/* What the AI session produced. A practice session used to end with nothing
            to show for it — no numbers, no sense that anything had been done. */}
        {isAi && aiStats && (
          <div className="end-ai-stats fade-up">
            <div className="end-ai-stat">
              <span className="end-ai-stat__value num">{aiStats.turnCount ?? 0}</span>
              <span className="end-ai-stat__label">{t('ai.endTurnsLabel')}</span>
            </div>
            <div className="end-ai-stat">
              <span className="end-ai-stat__value num">{aiStats.wordsSpoken ?? 0}</span>
              <span className="end-ai-stat__label">{t('ai.endWordsLabel')}</span>
            </div>
            {aiStats.avgWpm ? (
              <div className="end-ai-stat">
                <span className="end-ai-stat__value num">{aiStats.avgWpm}</span>
                <span className="end-ai-stat__label">{t('ai.endWpmLabel')}</span>
              </div>
            ) : null}
          </div>
        )}

        {!isAi && (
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-xs font-bold active:scale-95 transition-transform"
                >
                  <Gift size={13} />
                  <span>{tr("Enjoyed it? Invite a friend (+15m)", "Yoqdimi? Do'st taklif qiling (+15 daq)")}</span>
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
          {!isAi && sessionId && (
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
                  <span>{tr("Friend Added", "Do'st qo'shildi")}</span>
                </>
              ) : friendStatus === 'pending' ? (
                <>
                  <Check size={16} />
                  <span>{tr("Friend Request Sent", "Do'stlik so'rovi yuborildi")}</span>
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  <span>{friendStatus === 'sending' ? 'Sending...' : 'Add Friend'}</span>
                </>
              )}
            </button>
          )}
          <button className="btn-secondary" style={{ marginTop: 8 }} onClick={handleGoHome}>{tr("Back to Home", "Bosh sahifaga")}</button>
        </div>

        {!isAi && (reportDone ? (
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
          background: linear-gradient(135deg, rgba(124, 58, 237, 0.35), rgba(0, 178, 254, 0.35));
          border: 1.5px solid rgba(139, 92, 246, 0.4);
          color: var(--primary);
          box-shadow: 0 8px 24px rgba(124, 58, 237, 0.35);
        }
        .end-head h2 {
          font-size: 22px; font-weight: 800; letter-spacing: -0.4px; color: var(--text-primary);
        }
        .end-head p  { font-size: 13px; color: var(--text-secondary); margin-top: 4px; line-height: 1.4; }

        .end-card {
          width: 100%; background: var(--surface);
          border: 1px solid var(--border); border-radius: 20px;
          padding: 6px 0; display: flex; flex-direction: column;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
        }
        .end-row {
          display: flex; justify-content: space-between; align-items: center;
          padding: 12px 18px;
          font-size: 13px; color: var(--text-secondary);
          border-bottom: 1px solid var(--border);
        }
        .end-row:last-child { border-bottom: none; }
        .end-row-val { font-weight: 700; color: var(--text-primary); }

        .end-rate { display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%; }
        .end-rate-title { font-size: 15px; font-weight: 700; color: var(--text-primary); }
        .end-rate-label { font-size: 13px; color: var(--primary); min-height: 20px; font-weight: 600; }

        .stars { display: flex; gap: 6px; }
        .star {
          width: 48px; height: 48px;
          display: flex; align-items: center; justify-content: center;
          color: rgba(148, 163, 184, 0.35);
          transition: transform 0.15s, color 0.15s;
          background: transparent; border: none; cursor: pointer;
        }
        .star.on     { color: #F59E0B; fill: #F59E0B; filter: drop-shadow(0 0 6px rgba(245, 158, 11, 0.5)); }
        .star:active { transform: scale(0.88); }

        .end-skip {
          font-size: 13px; color: var(--text-tertiary);
          padding: 8px; font-weight: 600; transition: color 0.15s;
          background: transparent; border: none; cursor: pointer;
        }
        .end-skip:active { color: var(--text-secondary); }

        .end-thanks { font-size: 15px; font-weight: 700; color: #34D399; }
        .end-actions { display: flex; flex-direction: column; gap: 8px; width: 100%; }

        .end-actions .btn-primary {
          background: linear-gradient(135deg, #7C3AED, #00B2FE);
          color: #FFFFFF; border: none; font-weight: 700; border-radius: 14px;
          min-height: 48px; box-shadow: 0 4px 16px rgba(124, 58, 237, 0.35);
        }
        .end-actions .btn-secondary {
          background: var(--surface); color: var(--text-primary);
          border: 1px solid var(--border); border-radius: 14px;
          min-height: 48px;
        }

        /* ── Post-Session Celebration Banner ── */
        .end-progress {
          margin-top: 14px; padding: 14px 16px; border-radius: 18px;
          background: var(--surface); border: 1px solid var(--border);
        }
        .end-progress__title { font-size: 13px; font-weight: 800; color: var(--text-secondary); margin-bottom: 10px; }
        .end-progress__row { display: flex; gap: 10px; }
        .end-progress__item { flex: 1; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px; }
        .end-progress__val { font-size: 22px; font-weight: 900; color: var(--text-primary); font-variant-numeric: tabular-nums; }
        .end-progress__lbl { font-size: 12px; font-weight: 600; color: var(--text-secondary); }
        .end-progress__hint { margin-top: 10px; font-size: 13px; color: var(--text-secondary); text-align: center; }
        .end-ai-stats {
          display: flex; gap: 8px; width: 100%;
          margin: 8px 0;
        }
        .end-ai-stat {
          flex: 1;
          display: flex; flex-direction: column; align-items: center; gap: 3px;
          padding: 12px 6px;
          border-radius: 16px;
          border: 1px solid var(--border);
          background: var(--surface);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        .end-ai-stat__value {
          font-size: 18px; font-weight: 800;
          color: var(--text-primary); line-height: 1;
        }
        .end-ai-stat__label {
          font-size: 9px; font-weight: 700;
          text-transform: uppercase; letter-spacing: 0.06em;
          color: var(--text-secondary); text-align: center;
        }

        .end-report {
          display: flex; align-items: center; justify-content: center; gap: 6px;
          font-size: 12px; color: var(--text-tertiary);
          padding: 8px; font-weight: 600; margin-top: 4px;
          background: transparent; border: none; cursor: pointer;
        }
        .end-report:active { color: var(--text-secondary); }
        .end-report-done {
          display: flex; align-items: center; justify-content: center; gap: 6px;
          font-size: 12px; color: #34D399;
          padding: 8px; margin-top: 4px;
        }
      `}</style>
    </div>
  );
}
