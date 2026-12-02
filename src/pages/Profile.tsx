import { useEffect, useState } from 'react';
import { getMe, getMyRatings, getMyReview, submitReview, updateMe } from '../api/endpoints';
import { BASE_URL } from '../api/client';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';
import Avatar from '../components/Avatar';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Gift,
  LifeBuoy,
  MessageSquare,
  Pencil,
  SlidersHorizontal,
  Star,
  Flame,
  Crown,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';

const SUPPORT_URL = 'https://t.me/Shohruz_Isroilov';


function openSupport() {
  const wa = window.Telegram?.WebApp;
  if (wa?.openTelegramLink) wa.openTelegramLink(SUPPORT_URL);
  else window.open(SUPPORT_URL, '_blank', 'noopener');
}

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
  const { user, stats, setStats, setRecentSessions, setUser, navigate, setHomeLoaded, setAppError } = useAppStore();
  const t = useT();

  const [viewMode, setViewMode] = useState<'profile' | 'ratings' | 'review'>('profile');
  // Ilova haqida sharh: tasdiqlanganlari landing'da ijtimoiy dalil sifatida chiqadi
  // (GET /public/landing). Yozish oynasi bo'lmasa, sharhlar soni hech qachon o'smaydi.
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSending, setReviewSending] = useState(false);
  // Mockup 14: tasdiqlangan sharhlar lentasi va umumiy reyting (ochiq GET /public/landing).
  const [publicReviews, setPublicReviews] = useState<{
    rating: { total: number; avg: number | null };
    reviews: Array<{ rating: number; comment: string; name: string }>;
  } | null>(null);
  const [reviewSent, setReviewSent] = useState(false);
  const [ratingsList, setRatingsList] = useState<RatingItem[]>([]);
  const [loadingRatings, setLoadingRatings] = useState(false);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [savingBio, setSavingBio] = useState(false);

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
      setAppError('Could not save topic. Please try again.');
    } finally {
      setSavingBio(false);
    }
  }

  useTelegramBackButton(() => {
    if (viewMode !== 'profile') {
      tapHaptic('light');
      setViewMode('profile');
    }
  });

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
    fetch(`${BASE_URL}/public/landing`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setPublicReviews({ rating: d.rating, reviews: d.reviews ?? [] }))
      .catch(() => {});
    getMyReview()
      .then((d) => {
        if (d?.review) {
          setReviewRating(d.review.rating || 0);
          setReviewComment(d.review.comment || '');
        }
      })
      .catch(() => {});
  };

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
    getMyRatings()
      .then((d) => {
        setRatingsList(d.ratings || []);
      })
      .catch(() => {})
      .finally(() => setLoadingRatings(false));
  };



  const { isPremium, isUnlimited, availableMinutes } = getDailyQuota(user);
  const premiumUntil = formatDate(user?.premiumUntil);

  const level = user?.level || 1;
  const ratingCount = stats.rating_count || 0;
  const goodCount = Number(stats.good_count || 0);
  const badCount = Number(stats.bad_count || 0);
  const ratingsLabel = ratingCount > 0 ? `👍 ${goodCount} · 👎 ${badCount}` : null;
  const uniquePartners = stats.unique_partners || 0;
  const totalMinutes = stats.total_minutes || 0;
  const streakCount = stats?.streakCount || user?.streakCount || 0;
  const longestStreak = stats?.longestStreak || stats?.longest_streak || streakCount;

  if (viewMode === 'review') {
    return (
      <div className="flex flex-col h-full bg-bg text-content">
        {/* Header — mockup 14._app_reviews: round back button + large left-aligned title */}
        <header className="flex items-center gap-3 px-4 pt-[calc(16px+env(safe-area-inset-top,0px))] pb-2 shrink-0">
          <button
            type="button"
            className="w-11 h-11 rounded-full bg-surface border border-border text-content flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            onClick={() => { tapHaptic('light'); setViewMode('profile'); }}
            aria-label={'Back to profile'}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="flex-1 min-w-0 text-2xl font-bold text-content tracking-tight truncate">{'App Reviews'}</h1>
          {publicReviews?.rating.avg ? (
            <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-border text-vip text-sm font-semibold tabular-nums">
              <Star size={16} className="fill-current" aria-hidden="true" />
              {publicReviews.rating.avg.toFixed(1)} ({publicReviews.rating.total})
            </span>
          ) : null}
        </header>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 pb-[calc(110px+env(safe-area-inset-bottom,0px))]">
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
            <section className="rounded-2xl bg-surface border border-border p-4 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-content">{'Rate Tiloch'}</h2>
              <div className="flex items-center" role="radiogroup" aria-label={'Rating'}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={reviewRating === n}
                    aria-label={`${n}`}
                    onClick={() => { tapHaptic('light'); setReviewRating(n); }}
                    className="w-9 h-11 flex items-center justify-center"
                  >
                    <Star size={22} className="text-vip" fill={n <= reviewRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
              </div>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder={'Share how Tiloch helps your English speaking...'}
                className="input-base resize-none bg-surface-2 rounded-lg"
              />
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
      <div className="flex flex-col h-full bg-bg text-content">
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
        <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-[calc(110px+env(safe-area-inset-bottom,0px))]">
          {loadingRatings ? (
            <div className="text-center py-16 text-content-secondary text-sm">
              {'Loading ratings…'}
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
            <SlidersHorizontal size={20} />
          </button>
        </header>

        {/* User card: avatar, name + plan pill, level + gender pills, then the bio row */}
        <section className="rounded-2xl bg-surface border border-border p-5 flex flex-col gap-4 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <div className="profile__avatar-ring shrink-0">
              <Avatar name={user?.displayName || undefined} avatarUrl={user?.avatarUrl || undefined} size={64} isPremium={isPremium} />
            </div>
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <h2 className="text-xl font-bold text-content truncate">{user?.displayName || t('common.anonymous')}</h2>
                {isPremium ? (
                  <button
                    type="button"
                    className="profile__plan-pill profile__plan-pill--premium"
                    onClick={() => { tapHaptic('light'); navigate('premium', { from: 'profile' }); }}
                  >
                    <Crown size={12} />
                    <span>Premium {premiumUntil ? `• ${premiumUntil}` : ''}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="profile__plan-pill"
                    onClick={() => { tapHaptic('light'); navigate('premium', { from: 'profile' }); }}
                  >
                    <span>{isUnlimited ? t('home.getPremium') : `${t('home.getPremium')} • ${availableMinutes}${'m'}`}</span>
                  </button>
                )}
              </div>
              {user?.username && <p className="text-sm text-content-secondary truncate -mt-1">@{user.username}</p>}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  className="profile__tag profile__tag--level"
                  onClick={() => { tapHaptic('light'); navigate('settings', { from: 'profile', section: 'level' }); }}
                  aria-label={"English level"}
                >
                  {`${t(`level.${level}`)} · ${t(`levelName.${level}`)}`}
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

          {/* Editable topic / status line */}
          <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
            {editingBio ? (
              <>
                <input
                  type="text"
                  maxLength={80}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveBio(); }}
                  placeholder={'Favourite topics?'}
                  className="flex-1 min-w-0 min-h-[36px] rounded-md bg-surface-2 border border-primary px-3 text-sm text-content outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  disabled={savingBio}
                  onClick={saveBio}
                  className="chip chip--active min-h-[36px] shrink-0"
                >
                  <Check size={16} />
                  <span>{"Save"}</span>
                </button>
              </>
            ) : (
              <>
                <p className={`flex-1 min-w-0 text-base truncate ${user?.bio ? 'text-content' : 'text-content-tertiary'}`}>
                  {user?.bio || 'Favourite topics?'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    tapHaptic('light');
                    setBioDraft(user?.bio || '');
                    setEditingBio(true);
                  }}
                  className="chip min-h-[36px] shrink-0 text-primary"
                >
                  <Pencil size={14} />
                  <span>{"Edit"}</span>
                </button>
              </>
            )}
          </div>
        </section>

        {/* Stats — 2×2 grid, label left, value right */}
        <section className="grid grid-cols-2 gap-2 tabular-nums shrink-0" aria-label={'Progress'}>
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
            <span className="profile__stat-label">{t('profile.timeTalked')}</span>
            <span className="profile__stat-value text-accent-cyan">{formatPracticeTime(totalMinutes)}</span>
          </div>
          <div className="profile__stat">
            <span className="profile__stat-label">{t('profile.partners')}</span>
            <span className="profile__stat-value">{uniquePartners}</span>
          </div>
          <div className="profile__stat">
            <span className="profile__stat-label">
              {longestStreak > streakCount ? `Days in a row (best ${longestStreak})` : 'Days in a row'}
            </span>
            <span className="profile__stat-value inline-flex items-center gap-1 text-vip">
              <Flame size={16} />
              {streakCount}
            </span>
          </div>
        </section>

        {/* Premium entry — gold hairline card */}
        <button
          type="button"
          className="rounded-2xl bg-surface border border-vip-border px-5 py-4 flex items-center justify-between gap-4 text-left active:bg-surface-2 transition-colors shrink-0"
          onClick={() => { tapHaptic('light'); navigate('premium', { from: 'profile' }); }}
        >
          <div className="flex items-center gap-4 min-w-0">
            <span className="w-10 h-10 rounded-lg bg-vip-soft text-vip inline-flex items-center justify-center shrink-0">
              <Crown size={20} />
            </span>
            <div className="flex flex-col min-w-0">
              <span className="text-base font-semibold text-content">{'Premium'}</span>
              <span className="text-sm text-content-secondary truncate">{isPremium ? 'Unlimited Premium Active' : 'Unlimited Speaking (26,000 UZS)'}</span>
            </div>
          </div>
          <Chevron />
        </button>

        {/* Invite banner */}
        <section className="rounded-2xl bg-surface border border-border p-5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-base font-semibold text-content inline-flex items-center gap-2">
              <Gift size={18} className="text-success" />
              {t('nav.invite')}
            </span>
            <span className="text-sm text-content-secondary">{t('profile.inviteSub')}</span>
          </div>
          <button
            type="button"
            className="min-h-[40px] px-5 rounded-full bg-brand text-on-brand text-sm font-semibold shrink-0 active:scale-[0.97] transition-transform"
            onClick={() => { tapHaptic('light'); navigate('invite', { from: 'profile' }); }}
          >
            {t('nav.invite')}
          </button>
        </section>

        {/* Rate Tiloch — full-width pill */}
        <button
          type="button"
          onClick={openReview}
          className="w-full min-h-[48px] rounded-full bg-surface-2 border border-border text-content text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-transform shrink-0"
        >
          <MessageSquare size={18} className="text-vip" />
          <span>{'Rate Tiloch'} · {'Tell us what you think'}</span>
        </button>

        {/* Settings and help */}
        <div className="profile__card">
          <button
            type="button"
            className="profile__row"
            onClick={() => {
              tapHaptic('light');
              navigate('settings', { from: 'profile' });
            }}
          >
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--slate">
              <SlidersHorizontal size={20} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-title">{t('settings.title')}</span>
              <span className="profile__row-sub">{t('profile.settingsSub')}</span>
            </div>
            <Chevron />
          </button>

          <button
            type="button"
            className="profile__row"
            onClick={() => {
              tapHaptic('light');
              openSupport();
            }}
          >
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--slate">
              <LifeBuoy size={20} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-title">{t('profile.support')}</span>
              <span className="profile__row-sub">{t('profile.supportSub')}</span>
            </div>
            <Chevron />
          </button>
        </div>

        <div className="profile__footer" />
      </div>

      <style>{`
        .profile {
          display: flex; flex-direction: column;
          height: 100%; background: var(--bg);
        }
        .profile__scroll {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          padding: calc(var(--space-3) + env(safe-area-inset-top, 0px)) var(--space-4) calc(115px + env(safe-area-inset-bottom, 0px));
          display: flex; flex-direction: column; gap: var(--space-4);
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
          min-height: 26px; padding: 0 10px; border-radius: var(--radius-full);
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

        .profile__section-header {
          font-size: var(--text-xs); font-weight: var(--weight-bold);
          color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.08em;
          padding: var(--space-1) var(--space-1) 0;
          display: flex; align-items: center; gap: var(--space-1-5);
          flex-shrink: 0;
        }
        .profile__card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          display: flex; flex-direction: column;
          flex-shrink: 0;
          width: 100%;
          overflow: hidden;
        }
        .profile__row {
          display: flex; align-items: center; gap: var(--space-3);
          width: 100%; min-height: 56px;
          text-align: left;
          padding: var(--space-3) var(--space-4);
          border-bottom: 1px solid var(--border);
          transition: background var(--t);
          flex-shrink: 0;
        }
        .profile__row:last-child { border-bottom: none; }
        .profile__row:active { background: var(--surface-2); }
        /* Ikonka foni: odatda brend; Premium — sariq; xavfli — qizil; neytral — kulrang. */
        .profile__row-icon-wrapper {
          width: 36px; height: 36px; border-radius: var(--radius-md);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          background: var(--primary-subtle); color: var(--primary);
        }
        .profile__row-icon-wrapper--amber { background: var(--vip-bg); color: var(--vip-text); }
        .profile__row-icon-wrapper--slate { background: var(--surface-2); color: var(--text-secondary); }
        .profile__row-icon-wrapper--rose { background: var(--danger-bg); color: var(--danger-text); }
        .profile__row-text { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .profile__row-title { font-size: var(--text-sm); font-weight: var(--weight-bold); color: var(--text-primary); }
        .profile__row-sub { font-size: var(--text-xs); color: var(--text-secondary); line-height: 1.35; }
        .profile__row-val {
          font-size: var(--text-xs); font-weight: var(--weight-bold); color: var(--primary);
          white-space: nowrap; flex-shrink: 0; margin-right: var(--space-1);
        }
        .profile__chev { color: var(--text-tertiary); flex-shrink: 0; }
        .profile__footer { padding-bottom: calc(92px + env(safe-area-inset-bottom, 0px)); flex-shrink: 0; }
      `}</style>
    </div>
  );
}
