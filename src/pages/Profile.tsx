import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { getAppReviews, getMe, getMyRatings, getMyReview, getPublicLanding, rateSession, sendFriendRequest, submitReview, updateMe } from '../api/endpoints';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic } from '../utils/haptics';
import { getDailyQuota, getLevelCode } from '../lib/utils';
import Avatar from '../components/Avatar';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  History,
  RotateCcw,
  Settings,
  Star,
  Flame,
  Crown,
  ThumbsUp,
  ThumbsDown,
  Pencil,
  UserPlus,
  X,
} from 'lucide-react';

function formatDate(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatPracticeTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hs = 'h';
  const ms = 'm';
  if (h === 0) return `${m}${ms}`;
  if (m === 0) return `${h}${hs}`;
  return `${h}${hs} ${m}${ms}`;
}

// "Today" / "Yesterday" / "Nov 28" for the recent-sessions list.
function sessionDayLabel(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// 522 → "08m 42s", as in the mockup.
function formatDuration(seconds?: number | null): string {
  const s = Math.max(0, Math.round(seconds || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`;
}

function Chevron() {
  return <ChevronRight size={16} className="profile__chev" />;
}

interface RatingItem {
  id: string;
  score: number;
  created_at: string;
  rater_name: string | null;
  rater_avatar_url: string | null;
}

export default function Profile() {
  const { user, stats, recentSessions, setStats, setRecentSessions, setUser, navigate, setHomeLoaded, setAppError, bumpFriendsRefresh } = useAppStore();
  const t = useT();
  const [busyTalkId, setBusyTalkId] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<'profile' | 'ratings' | 'review' | 'talks'>('profile');
  // Ilova haqida sharh: tasdiqlanganlari landing'da ijtimoiy dalil sifatida chiqadi
  // (GET /public/landing). Yozish oynasi bo'lmasa, sharhlar soni hech qachon o'smaydi.
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSending, setReviewSending] = useState(false);
  // Mockup 14: tasdiqlangan sharhlar lentasi va umumiy reyting (ochiq GET /public/landing).
  const [publicReviews, setPublicReviews] = useState<{
    rating: { total: number; avg: number | null };
    reviews: Array<{ rating: number; comment: string; name: string; level?: number | null }>;
  } | null>(null);
  const [reviewSent, setReviewSent] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [ratingsList, setRatingsList] = useState<RatingItem[]>([]);
  const [loadingRatings, setLoadingRatings] = useState(false);
  const [ratingsError, setRatingsError] = useState<string | null>(null);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [savingBio, setSavingBio] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  // Real app rating for the "4.9 ★ · Read & leave app review" pill (design-reference/8._profile).
  const [appRating, setAppRating] = useState<{ avg: number; total: number } | null>(null);
  useEffect(() => {
    let cancelled = false;
    getAppReviews(1)
      .then((d) => {
        const total = Number(d?.stats?.total || 0);
        if (!cancelled && total > 0) setAppRating({ avg: Number(d.stats.avg_rating || 0), total });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || uploadingAvatar) return;
    if (!file.type.startsWith('image/')) {
      setAppError('Please choose an image file.');
      return;
    }
    setUploadingAvatar(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('read failed'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('decode failed'));
          img.onload = () => {
            const size = 256;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('no canvas'));
            const minSide = Math.min(img.width, img.height);
            const sx = Math.floor((img.width - minSide) / 2);
            const sy = Math.floor((img.height - minSide) / 2);
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });
      const res = await updateMe({ avatarUrl: dataUrl });
      if (res?.user) setUser(res.user);
      tapHaptic('light');
    } catch {
      setAppError('Could not update avatar. Please try a smaller photo.');
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function saveBio() {
    if (savingBio) return;
    setSavingBio(true);
    try {
      const nextBio = bioDraft.trim();
      const res = await updateMe({ bio: nextBio || null });
      if (res?.user) setUser(res.user);
      setEditingBio(false);
      tapHaptic('light');
    } catch {
      setAppError('Could not save goal. Please try again.');
    } finally {
      setSavingBio(false);
    }
  }

  useTelegramBackButton(() => {
    tapHaptic('light');
    setViewMode('profile');
  }, viewMode !== 'profile');

  useEffect(() => {
    getMe()
      .then((d) => {
        setStats(d.stats);
        setRecentSessions(d.recentSessions);
        if (d.user) setUser(d.user);
      })
      .catch(() => {})
      .finally(() => setHomeLoaded(true));
  }, []);

  const openReview = () => {
    tapHaptic('light');
    setViewMode('review');
    setReviewSent(false);
    setReviewLoading(true);
    setReviewError(null);
    Promise.allSettled([getPublicLanding(), getMyReview()])
      .then(([landingRes, myRes]) => {
        let hadFailure = false;
        if (landingRes.status === 'fulfilled' && landingRes.value) {
          setPublicReviews({
            rating: landingRes.value.rating,
            reviews: landingRes.value.reviews ?? [],
          });
        } else {
          hadFailure = true;
        }
        if (myRes.status === 'fulfilled') {
          if (myRes.value?.review) {
            setReviewRating(myRes.value.review.rating || 0);
            setReviewComment(myRes.value.review.comment || '');
          }
        } else {
          hadFailure = true;
        }
        if (hadFailure) {
          setReviewError('Could not load all review details.');
        }
      })
      .finally(() => setReviewLoading(false));
  };

  async function handleRateTalk(sessionId: string, partnerId: string, score: number) {
    if (busyTalkId) return;
    setBusyTalkId(`rate:${sessionId}`);
    tapHaptic('light');
    try {
      await rateSession(sessionId, score);
      setRecentSessions(
        recentSessions.map((item: any) => {
          if (item.id === sessionId) {
            const wasGood = item.my_rating != null && item.my_rating >= 4;
            const wasBad = item.my_rating != null && item.my_rating < 4;
            const nowGood = score >= 4;
            let good = Number(item.partner_good_count || 0);
            let bad = Number(item.partner_bad_count || 0);
            if (item.my_rating == null) {
              if (nowGood) good += 1;
              else bad += 1;
            } else if (wasGood && !nowGood) {
              good = Math.max(0, good - 1);
              bad += 1;
            } else if (wasBad && nowGood) {
              bad = Math.max(0, bad - 1);
              good += 1;
            }
            return { ...item, my_rating: score, partner_good_count: good, partner_bad_count: bad };
          }
          return item.partner_id === partnerId ? item : item;
        })
      );
    } catch {
      setAppError('Could not save rating.');
    } finally {
      setBusyTalkId(null);
    }
  }

  async function handleAddTalkFriend(sessionId: string, partnerId: string) {
    if (busyTalkId) return;
    setBusyTalkId(`friend:${sessionId}`);
    tapHaptic('light');
    try {
      const res = await sendFriendRequest({ partnerId, sessionId });
      const nextStatus = res?.status === 'accepted' ? 'accepted' : 'pending';
      setRecentSessions(
        recentSessions.map((item: any) =>
          item.partner_id === partnerId ? { ...item, friendship_status: nextStatus } : item
        )
      );
      bumpFriendsRefresh();
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Could not send friend request.');
    } finally {
      setBusyTalkId(null);
    }
  }

  async function sendReview() {
    if (reviewSending || reviewRating < 1) return;
    setReviewSending(true);
    try {
      await submitReview(reviewRating, reviewComment.trim());
      setReviewSent(true);
      tapHaptic('light');
    } catch {
      setAppError('Could not send. Try again.');
    } finally {
      setReviewSending(false);
    }
  }

  const openRatings = () => {
    tapHaptic('light');
    setViewMode('ratings');
    setLoadingRatings(true);
    setRatingsError(null);
    getMyRatings()
      .then((d) => {
        setRatingsList(d.ratings || []);
      })
      .catch(() => {
        setRatingsError('Could not load ratings. Please try again.');
      })
      .finally(() => setLoadingRatings(false));
  };



  const { isPremium, isUnlimited, dailyLimit } = getDailyQuota(user);
  const premiumUntil = formatDate(user?.premiumUntil);

  const level = user?.level || 1;
  const ratingCount = stats.rating_count || 0;
  const goodCount = Number(stats.good_count || 0);
  const badCount = Number(stats.bad_count || 0);
  const ratingsLabel = ratingCount > 0 ? `👍 ${goodCount} · 👎 ${badCount}` : null;
  const totalMinutes = stats.total_minutes || 0;
  const streakCount = stats?.streakCount || user?.streakCount || 0;
  const totalTalks = stats.total_sessions || 0;
  const recentTalks = (recentSessions || []).filter((s: any) => s.kind !== 'ai' && s.partner_id);

  if (viewMode === 'talks') {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-bg text-content">
        <header className="flex items-center gap-3 px-3 pt-[calc(14px+var(--safe-top))] pb-2 shrink-0">
          <button
            type="button"
            className="w-11 h-11 rounded-full bg-surface border border-border text-content flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            onClick={() => { tapHaptic('light'); setViewMode('profile'); }}
            aria-label={'Back to profile'}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="flex-1 min-w-0 text-xl sm:text-2xl font-bold text-content tracking-tight truncate">
            {'Recent talks'}
          </h1>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] touch-pan-y px-3 pt-2 pb-[calc(104px+var(--safe-bottom))] flex flex-col gap-2.5">
          {recentTalks.length === 0 ? (
            <div className="empty-state mt-4">
              <div className="empty-state__icon">
                <History size={22} aria-hidden="true" />
              </div>
              <p className="empty-state__title">{'No talks yet'}</p>
              <p className="empty-state__text">{'Your recent speaking calls will appear here.'}</p>
            </div>
          ) : (
            recentTalks.map((s: any) => {
              const partnerLevelCode = s.partner_level ? getLevelCode(s.partner_level) : null;
              const genderLabel =
                s.partner_gender === 'female'
                  ? t('gender.female')
                  : s.partner_gender === 'male'
                  ? t('gender.male')
                  : null;
              const partnerGood = Number(s.partner_good_count || 0);
              const partnerBad = Number(s.partner_bad_count || 0);
              const myScore = s.my_rating != null ? Number(s.my_rating) : null;
              const ratedGood = myScore != null && myScore >= 4;
              const ratedBad = myScore != null && myScore < 4;
              const friendStatus = s.friendship_status as string | null | undefined;
              return (
                <article key={s.id} className="shrink-0 rounded-xl bg-surface border border-border p-3.5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Avatar
                        name={s.partner_name || 'Partner'}
                        avatarUrl={s.partner_avatar_url || undefined}
                        size={42}
                        isPremium={Boolean(s.partner_is_premium)}
                      />
                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <span className="text-sm sm:text-base font-semibold text-content truncate max-w-full">
                            {s.partner_name || 'Partner'}
                          </span>
                          {partnerLevelCode && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded bg-surface-2 text-accent-cyan text-[11px] font-bold leading-none">
                              {partnerLevelCode}
                            </span>
                          )}
                          {genderLabel && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded bg-surface-2 text-content-secondary text-[11px] font-semibold leading-none">
                              {genderLabel}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-content-secondary tabular-nums flex-wrap">
                          <span>{sessionDayLabel(s.ended_at || s.started_at)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-accent-cyan font-semibold">{formatDuration(s.duration_seconds)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-success">
                            <ThumbsUp size={12} aria-hidden="true" />
                            {partnerGood}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <ThumbsDown size={11} aria-hidden="true" />
                            {partnerBad}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyTalkId === `rate:${s.id}`}
                        onClick={() => handleRateTalk(s.id, s.partner_id, 5)}
                        aria-pressed={ratedGood}
                        aria-label="Rate talk good"
                        className={`min-h-[36px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 border transition-colors ${
                          ratedGood
                            ? 'bg-success-soft border-success/40 text-success'
                            : 'bg-surface-2 border-border text-content-secondary'
                        }`}
                      >
                        <ThumbsUp size={13} aria-hidden="true" />
                        <span>{ratedGood ? 'Good' : 'Rate'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyTalkId === `rate:${s.id}`}
                        onClick={() => handleRateTalk(s.id, s.partner_id, 2)}
                        aria-pressed={ratedBad}
                        aria-label="Rate talk bad"
                        className={`min-h-[36px] px-2.5 rounded-full text-xs font-semibold inline-flex items-center justify-center border transition-colors ${
                          ratedBad
                            ? 'bg-danger-soft border-danger-border text-danger-text'
                            : 'bg-surface-2 border-border text-content-secondary'
                        }`}
                      >
                        <ThumbsDown size={13} aria-hidden="true" />
                      </button>
                    </div>

                    {friendStatus === 'accepted' ? (
                      <button
                        type="button"
                        onClick={() => {
                          tapHaptic('light');
                          navigate('friends');
                        }}
                        className="min-h-[36px] px-3 rounded-full bg-success-soft text-success text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                      >
                        <Check size={13} aria-hidden="true" />
                        <span>{'Friends'}</span>
                      </button>
                    ) : friendStatus === 'pending' ? (
                      <span className="min-h-[36px] px-3 rounded-full bg-surface-2 border border-border text-content-secondary text-xs font-semibold inline-flex items-center shrink-0">
                        {'Sent'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyTalkId === `friend:${s.id}`}
                        onClick={() => handleAddTalkFriend(s.id, s.partner_id)}
                        className="min-h-[36px] px-3 rounded-full bg-primary-subtle border border-primary/40 text-primary text-xs font-semibold inline-flex items-center gap-1 shrink-0 disabled:opacity-45"
                      >
                        <UserPlus size={13} aria-hidden="true" />
                        <span>{'Add friend'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    );
  }

  if (viewMode === 'review') {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-bg text-content">
        {/* Header — mockup 14._app_reviews: round back button + large left-aligned title */}
        <header className="flex items-center gap-3 px-3 pt-[calc(14px+var(--safe-top))] pb-2 shrink-0">
          <button
            type="button"
            className="w-11 h-11 rounded-full bg-surface border border-border text-content flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            onClick={() => { tapHaptic('light'); setViewMode('profile'); }}
            aria-label={'Back to profile'}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="flex-1 min-w-0 text-xl sm:text-2xl font-bold text-content tracking-tight truncate">{'App Reviews'}</h1>
          {publicReviews?.rating.avg ? (
            <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-border text-vip text-sm font-semibold tabular-nums">
              <Star size={16} className="fill-current" aria-hidden="true" />
              {publicReviews.rating.avg.toFixed(1)} ({publicReviews.rating.total})
            </span>
          ) : null}
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] touch-pan-y px-3 pt-3 pb-[calc(104px+var(--safe-bottom))] flex flex-col gap-3">
          {reviewLoading && (
            <div className="text-center py-4 text-content-secondary text-sm">
              {'Loading reviews…'}
            </div>
          )}
          {reviewError && !reviewLoading && (
            <div className="p-3 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text flex items-center justify-between gap-3">
              <span className="truncate">{reviewError}</span>
              <button type="button" onClick={openReview} className="chip shrink-0">
                <RotateCcw size={14} aria-hidden="true" />
                <span>{'Retry'}</span>
              </button>
            </div>
          )}
          {reviewSent ? (
            <div className="rounded-2xl bg-surface border border-border p-6 text-center flex flex-col items-center gap-2">
              <span className="w-14 h-14 rounded-full bg-success-soft text-success flex items-center justify-center" aria-hidden="true">
                <Check size={28} />
              </span>
              <p className="font-bold text-lg">{'Thank you!'}</p>
              <p className="text-sm text-content-secondary max-w-xs mx-auto leading-relaxed">
                {'Your review will appear after a quick check.'}
              </p>
            </div>
          ) : (
            <section className="rounded-2xl bg-surface border border-border p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-content">{'Rate Tiloch'}</h2>
                <div className="flex items-center" role="radiogroup" aria-label={'Rating'}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={reviewRating === n}
                      aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
                      onClick={() => { tapHaptic('light'); setReviewRating(n); }}
                      className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center"
                    >
                      <Star size={22} className="text-vip" fill={n <= reviewRating ? 'currentColor' : 'none'} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="app-review-comment" className="text-xs font-medium text-content-secondary">
                    {'Your review (optional)'}
                  </label>
                  <span className="text-xs text-content-tertiary tabular-nums">
                    {`${reviewComment.length}/500`}
                  </span>
                </div>
                <textarea
                  id="app-review-comment"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  maxLength={500}
                  rows={3}
                  enterKeyHint="done"
                  placeholder={'Share how Tiloch helps your English speaking...'}
                  className="input-base resize-none bg-surface-2 rounded-lg"
                />
              </div>
              {reviewRating < 1 && (
                <p className="text-xs text-content-secondary text-center">
                  {'Tap a star above to rate Tiloch.'}
                </p>
              )}
              <button
                type="button"
                disabled={reviewRating < 1 || reviewSending}
                onClick={sendReview}
                className="btn-primary w-full disabled:opacity-50"
              >
                {reviewSending ? t('se.submitting') : 'Post review'}
              </button>
            </section>
          )}

          {publicReviews && publicReviews.reviews.length > 0 && (
            <section className="flex flex-col gap-2" aria-labelledby="recent-reviews-title">
              <h2 id="recent-reviews-title" className="text-sm font-semibold uppercase tracking-wide text-content-secondary">
                {'Recent learner reviews'}
              </h2>
              {publicReviews.reviews.map((r) => (
                <article key={r.name + r.comment.slice(0, 20)} className="rounded-2xl bg-surface border border-border p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={r.name} size={32} />
                      <span className="text-base font-semibold text-content truncate">{r.name}</span>
                      {r.level ? (
                        <span className="shrink-0 px-1.5 py-0.5 rounded bg-surface-2 text-accent-cyan text-xs font-semibold">{getLevelCode(r.level)}</span>
                      ) : null}
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-vip tabular-nums">{r.rating.toFixed(1)} ★</span>
                  </div>
                  <p className="text-sm text-content-secondary leading-relaxed text-pretty">{r.comment}</p>
                </article>
              ))}
            </section>
          )}
        </div>
      </div>
    );
  }

  if (viewMode === 'ratings') {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-bg text-content">
        {/* Top bar with back button */}
        <div className="app-bar">
          <button
            type="button"
            className="btn-icon"
            onClick={() => {
              tapHaptic('light');
              setViewMode('profile');
            }}
            aria-label={"Back to profile"}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="app-bar__title">{t('profile.ratingsModalTitle')}</h1>
          <div className="w-11" />
        </div>

        {/* Scrollable list */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-3 space-y-2.5 pb-[calc(110px+var(--safe-bottom))]">
          {loadingRatings ? (
            <div className="text-center py-16 text-content-secondary text-sm">
              {'Loading ratings…'}
            </div>
          ) : ratingsError ? (
            <div className="p-4 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text text-center flex flex-col items-center gap-3">
              <span>{ratingsError}</span>
              <button type="button" onClick={openRatings} className="chip">
                <RotateCcw size={16} aria-hidden="true" />
                <span>{'Retry'}</span>
              </button>
            </div>
          ) : ratingsList.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              {ratingsList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 bg-surface border border-border rounded-2xl"
                >
                  <Avatar name={item.rater_name || undefined} avatarUrl={item.rater_avatar_url || undefined} size={42} />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate text-content">
                      {item.rater_name || t('common.anonymous')}
                    </div>
                    <div className="text-xs text-content-secondary">{formatDate(item.created_at)}</div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      item.score >= 4
                        ? 'bg-success-soft text-success'
                        : 'bg-danger-soft text-danger-text'
                    }`}
                  >
                    {item.score >= 4 ? '👍 Good' : '👎 Bad'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 text-content-secondary space-y-2">
              <Star size={40} className="mx-auto opacity-35 text-vip" />
              <p className="font-bold text-base text-content">{t('profile.noRatingsYet')}</p>
              <p className="text-sm max-w-xs mx-auto leading-relaxed">
                {"Ratings come after your talks."}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="profile">
      <div className="profile__scroll">
        {/* Header — mockup 8._profile: big title + round settings button */}
        <header className="flex items-center justify-between gap-3 shrink-0">
          <h1 className="text-2xl font-bold text-content tracking-tight">{t('nav.profile')}</h1>
          <button
            type="button"
            onClick={() => { tapHaptic('light'); navigate('settings', { from: 'profile' }); }}
            className="w-11 h-11 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content"
            aria-label={t('settings.title')}
          >
            <Settings size={20} />
          </button>
        </header>

        {/* User card — mockup 8._profile: avatar, name + plan pill, level + gender pills, "My goal" row */}
        <section className="rounded-2xl bg-surface border border-border p-4 flex flex-col gap-3.5 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={handleAvatarChange}
              aria-label={'Upload avatar photo'}
            />
            <button
              type="button"
              onClick={() => {
                tapHaptic('light');
                avatarInputRef.current?.click();
              }}
              disabled={uploadingAvatar}
              aria-label={'Edit avatar'}
              className={`relative shrink-0 cursor-pointer disabled:opacity-60 active:scale-95 transition-transform ${isPremium ? '' : 'profile__avatar-ring'}`}
            >
              <Avatar name={user?.displayName || undefined} avatarUrl={user?.avatarUrl || undefined} size={64} isPremium={isPremium} />
              <span
                className={`absolute ${isPremium ? '-top-0.5 -right-0.5' : '-bottom-0.5 -right-0.5'} z-10 w-6 h-6 rounded-full bg-brand text-on-brand flex items-center justify-center border-2 border-surface`}
                aria-hidden="true"
              >
                <Pencil size={11} />
              </span>
            </button>
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <h2 className="text-xl font-bold text-content truncate">{user?.displayName || t('common.anonymous')}</h2>
                <button
                  type="button"
                  className={`profile__plan-pill ${isPremium ? 'profile__plan-pill--premium' : ''}`}
                  onClick={() => { tapHaptic('light'); navigate('premium', { from: 'profile' }); }}
                >
                  {isPremium ? 'VIP' : isUnlimited ? 'Free' : `Free · ${dailyLimit}m/day`}
                </button>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  className="profile__tag profile__tag--level"
                  onClick={() => { tapHaptic('light'); navigate('settings', { from: 'profile', section: 'level' }); }}
                  aria-label={"English level"}
                >
                  {t(`level.${level}`)}
                </button>
                <button
                  type="button"
                  className="profile__tag"
                  onClick={() => { tapHaptic('light'); navigate('settings', { from: 'profile', section: 'gender' }); }}
                  aria-label={"Gender"}
                >
                  {user?.gender === 'male' ? t('gender.male') : user?.gender === 'female' ? t('gender.female') : t('settings.genderNotSet')}
                </button>
              </div>
            </div>
          </div>

          {/* Personal goal (the user's bio field) */}
          <div className="pt-3 border-t border-border">
            {editingBio ? (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="profile-goal-input" className="text-xs font-medium text-content-secondary">
                    {'My goal'}
                  </label>
                  <span className="text-xs text-content-tertiary tabular-nums">
                    {`${bioDraft.length}/80`}
                  </span>
                </div>

                <div className="relative flex items-center">
                  <input
                    id="profile-goal-input"
                    type="text"
                    maxLength={80}
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveBio();
                      else if (e.key === 'Escape') setEditingBio(false);
                    }}
                    enterKeyHint="done"
                    aria-label={'My English speaking goal'}
                    placeholder={'e.g. Speak fluently, reach B2, IELTS 7.0'}
                    className="input-base w-full !min-h-[44px] !py-2 !pl-3.5 !pr-10 !rounded-xl !border-primary !outline-none focus-visible:!outline-none"
                    autoFocus
                  />
                  {bioDraft && (
                    <button
                      type="button"
                      onClick={() => setBioDraft('')}
                      aria-label={'Clear goal'}
                      className="absolute right-1 w-9 h-9 rounded-full inline-flex items-center justify-center text-content-secondary hover:text-content"
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {['Speak fluently', 'IELTS 7.0', 'Daily practice', 'Job interview'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        tapHaptic('light');
                        setBioDraft(preset);
                      }}
                      className={`shrink-0 min-h-[34px] px-3 rounded-full text-xs font-semibold border transition-colors ${
                        bioDraft.trim() === preset
                          ? 'bg-primary-subtle border-primary text-primary'
                          : 'bg-surface-2 border-border text-content-secondary'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={savingBio}
                    onClick={() => {
                      tapHaptic('light');
                      setEditingBio(false);
                    }}
                    className="min-h-[40px] px-4 rounded-full bg-surface-2 border border-border text-content-secondary text-sm font-semibold disabled:opacity-45"
                  >
                    {'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={savingBio}
                    onClick={() => {
                      tapHaptic('light');
                      saveBio();
                    }}
                    className="min-h-[40px] px-5 rounded-full bg-brand text-on-brand text-sm font-semibold disabled:opacity-45"
                  >
                    {savingBio ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => {
                    tapHaptic('light');
                    setBioDraft(user?.bio || '');
                    setEditingBio(true);
                  }}
                  className="flex flex-col gap-0.5 min-w-0 flex-1 text-left"
                >
                  <span className="text-xs text-content-secondary">{'My goal'}</span>
                  <p className={`text-sm sm:text-base leading-snug line-clamp-2 ${user?.bio ? 'text-content' : 'text-content-tertiary'}`}>
                    {user?.bio || 'Add your speaking goal…'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    tapHaptic('light');
                    setBioDraft(user?.bio || '');
                    setEditingBio(true);
                  }}
                  className="min-h-[40px] px-4 rounded-full bg-surface-2 border border-border text-primary text-sm font-semibold shrink-0"
                >
                  {user?.bio ? 'Edit' : 'Add'}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Stats — 2×2: Rating, Spoken, Talks, Streak */}
        <section className="grid grid-cols-2 gap-2 tabular-nums shrink-0" aria-label={'Profile statistics'}>
          <button type="button" className="profile__stat" onClick={openRatings}>
            <span className="profile__stat-label">{"Rating"}</span>
            {/* design-reference/8._profile: thumbs icons instead of emoji so the cell fits at 375px. */}
            {ratingsLabel ? (
              <span className="profile__stat-value inline-flex items-center gap-2" aria-label={ratingsLabel}>
                <span className="inline-flex items-center gap-1 text-success">
                  <ThumbsUp size={14} aria-hidden="true" />
                  {goodCount}
                </span>
                <span className="inline-flex items-center gap-1 text-content-secondary text-sm">
                  <ThumbsDown size={13} aria-hidden="true" />
                  {badCount}
                </span>
              </span>
            ) : (
              <span className="profile__stat-value text-success">{'New'}</span>
            )}
          </button>
          <div className="profile__stat">
            <span className="profile__stat-label">{'Spoken'}</span>
            <span className="profile__stat-value text-accent-cyan">{formatPracticeTime(totalMinutes)}</span>
          </div>
          <div className="profile__stat">
            <span className="profile__stat-label">{'Talks'}</span>
            <span className="profile__stat-value">{totalTalks}</span>
          </div>
          <div className="profile__stat">
            <span className="profile__stat-label">{'Streak'}</span>
            <span className="profile__stat-value inline-flex items-center gap-1 text-vip">
              <Flame size={16} />
              {streakCount}
            </span>
          </div>
        </section>

        {/* Tiloch VIP entry — gold hairline card */}
        <button
          type="button"
          className="rounded-2xl bg-surface border border-vip-border px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-surface-2 transition-colors shrink-0"
          onClick={() => { tapHaptic('light'); navigate('premium', { from: 'profile' }); }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-lg bg-vip-soft text-vip inline-flex items-center justify-center shrink-0">
              <Crown size={20} />
            </span>
            <div className="flex flex-col min-w-0">
              <span className="text-base font-semibold text-content">{'Tiloch VIP'}</span>
              <span className="text-sm text-content-secondary truncate">
                {isPremium
                  ? premiumUntil ? `Active until ${premiumUntil}` : 'Active'
                  : 'Unlimited calls & filters · From 26,000 UZS/mo'}
              </span>
            </div>
          </div>
          <Chevron />
        </button>

        {/* Invite banner */}
        <section className="rounded-2xl bg-surface border border-border p-3.5 sm:p-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-base font-semibold text-content">{'Invite a friend'}</span>
            <span className="text-sm text-content-secondary">{'Get +15 free minutes each'}</span>
          </div>
          <button
            type="button"
            className="min-h-[44px] px-5 rounded-full bg-brand text-on-brand text-sm font-semibold shrink-0 active:scale-[0.97] transition-transform"
            onClick={() => { tapHaptic('light'); navigate('invite', { from: 'profile' }); }}
          >
            {t('nav.invite')}
          </button>
        </section>

        {/* App review — full-width pill */}
        <button
          type="button"
          onClick={openReview}
          className="w-full min-h-[48px] rounded-full bg-surface-2 border border-border text-content text-base font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-transform shrink-0"
        >
          <Star size={18} className="text-vip fill-[var(--vip-text)]" aria-hidden="true" />
          <span className="tabular-nums">{appRating ? `${appRating.avg.toFixed(1)} ★ · Read & write a review` : 'Read or write a review'}</span>
        </button>

        {/* Recent talks entry — opens dedicated list */}
        {recentTalks.length > 0 && (
          <button
            type="button"
            onClick={() => {
              tapHaptic('light');
              setViewMode('talks');
            }}
            className="rounded-2xl bg-surface border border-border px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-surface-2 transition-colors shrink-0"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-lg bg-primary-subtle text-primary inline-flex items-center justify-center shrink-0">
                <History size={20} aria-hidden="true" />
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-base font-semibold text-content">{'Recent talks'}</span>
                <span className="text-sm text-content-secondary tabular-nums">
                  {`${recentTalks.length} ${recentTalks.length === 1 ? 'call' : 'calls'}`}
                </span>
              </div>
            </div>
            <Chevron />
          </button>
        )}

        <div className="profile__footer" />
      </div>

      <style>{`
        .profile {
          display: flex; flex-direction: column;
          flex: 1 1 0%; min-height: 0; width: 100%; overflow: hidden; background: var(--bg);
        }
        .profile__scroll {
          flex: 1 1 0%;
          min-height: 0;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          touch-action: pan-y;
          overscroll-behavior-y: contain;
          padding: calc(var(--space-3) + var(--safe-top)) var(--space-3) calc(104px + var(--safe-bottom));
          display: flex; flex-direction: column; gap: var(--space-3);
        }
        /* Avatar halqasi: bitta brend chizig'i, nur va gradientsiz. */
        .profile__avatar-ring {
          padding: 2px;
          border-radius: 50%;
          border: 2px solid var(--primary);
        }
        /* Ism yonidagi tarif belgisi (Free / Premium) — mockup 8._profile. */
        .profile__plan-pill {
          display: inline-flex; align-items: center; gap: 4px;
          padding: 2px var(--space-2); border-radius: var(--radius-full);
          font-size: var(--text-xs); font-weight: var(--weight-semi);
          background: var(--surface-2); color: var(--text-secondary);
          white-space: nowrap;
        }
        .profile__plan-pill--premium { background: var(--vip-bg); color: var(--vip-text); }
        /* Daraja va jins teglari: bosilsa sozlamalarning tegishli bo'limi ochiladi. */
        .profile__tag {
          display: inline-flex; align-items: center;
          min-height: 36px; padding: 0 12px; border-radius: var(--radius-full);
          font-size: var(--text-xs); font-weight: var(--weight-semi);
          background: var(--surface-2); color: var(--text-secondary);
        }
        .profile__tag--level { background: var(--primary-subtle); color: var(--accent-cyan); }

        /* 2×2 statistika: chapda nom, o'ngda qiymat. */
        .profile__stat {
          display: flex; align-items: center; justify-content: space-between; gap: var(--space-2);
          padding: 10px var(--space-3);
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          text-align: left; min-width: 0;
        }
        button.profile__stat:active { background: var(--surface-2); }
        .profile__stat-value {
          font-size: var(--text-base); font-weight: var(--weight-semi); color: var(--text-primary);
          white-space: nowrap;
        }
        .profile__stat-label {
          font-size: var(--text-sm); color: var(--text-secondary); font-weight: var(--weight-medium);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0;
        }

        .profile__chev { color: var(--text-tertiary); flex-shrink: 0; }
        .profile__footer { padding-bottom: 0; flex-shrink: 0; }
        html.keyboard-open .profile__footer { padding-bottom: 0; }
        @media (max-width: 359px) {
          .profile__scroll { padding-left: var(--space-3); padding-right: var(--space-3); }
          .profile__stat { padding: 10px 8px; gap: 4px; }
          .profile__stat-value { font-size: var(--text-sm); }
          .profile__stat-label { font-size: var(--text-xs); }
        }
      `}</style>
    </div>
  );
}
