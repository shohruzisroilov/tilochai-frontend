import { useEffect, useState } from 'react';
import { getMe, getMyRatings, getMyReview, submitReview, updateMe } from '../api/endpoints';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';
import Avatar from '../components/Avatar';
import {
  ArrowLeft,
  BarChart2,
  Check,
  ChevronRight,
  Clock,
  Gift,
  LifeBuoy,
  MessageSquare,
  Pencil,
  SlidersHorizontal,
  Star,
  User as UserIcon,
  Users,
  Flame,
  Crown,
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
        <div className="app-bar">
          <button
            type="button"
            className="btn-icon"
            onClick={() => { tapHaptic('light'); setViewMode('profile'); }}
            aria-label={'Back to profile'}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="app-bar__title">{'Rate Tiloch'}</h1>
          <div className="w-11" />
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-[calc(110px+env(safe-area-inset-bottom,0px))]">
          {reviewSent ? (
            <div className="text-center py-16 space-y-2">
              <Check size={40} className="mx-auto text-success" />
              <p className="font-bold text-base">{'Thank you!'}</p>
              <p className="text-sm text-content-secondary max-w-xs mx-auto leading-relaxed">
                {'Your review will appear after a quick check.'}
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm text-content-secondary text-center">
                {'How do you like Tiloch?'}
              </p>
              <div className="flex justify-center gap-2" role="radiogroup" aria-label={'Rating'}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={reviewRating === n}
                    aria-label={`${n}`}
                    onClick={() => { tapHaptic('light'); setReviewRating(n); }}
                    className="w-11 h-11 flex items-center justify-center"
                  >
                    <Star size={30} className="text-vip" fill={n <= reviewRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                maxLength={500}
                rows={4}
                placeholder={'What do you like? What can be better?'}
                className="input-base resize-none"
              />
              <button
                type="button"
                disabled={reviewRating < 1 || reviewSending}
                onClick={sendReview}
                className="btn-primary w-full disabled:opacity-50"
              >
                {reviewSending ? t('se.submitting') : t('se.submit')}
              </button>
            </>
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
        {/* User Hero Header */}
        <div className="profile__hero">
          {/* SpeakPal-style editable topic / status bubble */}
          <div className="mb-3 flex justify-center w-full">
            {editingBio ? (
              <div className="flex items-center gap-1.5 pl-3 pr-1 min-h-[40px] rounded-full bg-surface-2 border border-primary w-full max-w-[280px]">
                <input
                  type="text"
                  maxLength={80}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveBio(); }}
                  placeholder={'Favourite topics?'}
                  className="flex-1 min-w-0 bg-transparent text-sm text-content outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  disabled={savingBio}
                  onClick={saveBio}
                  className="chip chip--active min-h-[32px] shrink-0"
                >
                  <Check size={16} />
                  <span>{"Save"}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  tapHaptic('light');
                  setBioDraft(user?.bio || '');
                  setEditingBio(true);
                }}
                className="chip"
              >
                <span className="truncate max-w-[190px]">{user?.bio || 'Favourite topics?'}</span>
                <span className="text-primary font-bold inline-flex items-center gap-1 text-xs">
                  <Pencil size={16} />
                  <span>{"Edit"}</span>
                </span>
              </button>
            )}
          </div>

          <div className="profile__avatar-wrap">
            <div className="profile__avatar-ring">
              <Avatar name={user?.displayName || undefined} avatarUrl={user?.avatarUrl || undefined} size={76} isPremium={isPremium} />
            </div>
          </div>

          <h1 className="profile__name">{user?.displayName || t('common.anonymous')}</h1>
          {user?.username && <p className="profile__username">@{user.username}</p>}

          <div className="profile__pills-row">
            <span className="profile__level-badge">
              <span>{ratingsLabel ?? '👍 New'}</span>
            </span>
            {isPremium ? (
              <button
                type="button"
                className="profile__status-badge profile__status-badge--premium"
                onClick={() => {
                  tapHaptic('light');
                  navigate('premium', { from: 'profile' });
                }}
              >
                <Crown size={16} className="profile__crown-icon" />
                <span>Premium {premiumUntil ? `• ${premiumUntil}` : ''}</span>
              </button>
            ) : (
              <button
                type="button"
                className="profile__status-badge profile__status-badge--free"
                onClick={() => {
                  tapHaptic('light');
                  navigate('premium', { from: 'profile' });
                }}
              >
                <Crown size={16} className="text-vip" />
                <span>{isUnlimited ? t('home.getPremium') : `${t('home.getPremium')} • ${availableMinutes}${'m'}`}</span>
              </button>
            )}
          </div>
        </div>

        {/* 3-Item Quick Stats Grid */}
        <div className="profile__stats-grid">
          <div className="profile__stat-box">
            <span className="profile__stat-icon profile__stat-icon--time">
              <Clock size={16} />
            </span>
            <span className="profile__stat-value">{formatPracticeTime(totalMinutes)}</span>
            <span className="profile__stat-label">{t('profile.timeTalked')}</span>
          </div>

          <div className="profile__stat-box">
            <span className="profile__stat-icon profile__stat-icon--users">
              <Users size={16} />
            </span>
            <span className="profile__stat-value">{uniquePartners}</span>
            <span className="profile__stat-label">{t('profile.partners')}</span>
          </div>

          <div className="profile__stat-box">
            <span className="profile__stat-icon profile__stat-icon--flame">
              <Flame size={16} />
            </span>
            <span className="profile__stat-value">{streakCount}</span>
            <span className="profile__stat-label">
              {longestStreak > streakCount
                ? `Days in a row (best ${longestStreak})`
                : 'Days in a row'}
            </span>
          </div>
        </div>

        {/* Information (SpeakPal-style profile info card) */}
        <div className="profile__section-header">
          <UserIcon size={16} className="text-primary" />
          <span>{"Information"}</span>
        </div>
        <div className="profile__card">
          <button
            type="button"
            className="profile__row"
            onClick={() => { tapHaptic('light'); navigate('settings', { from: 'profile', section: 'level' }); }}
          >
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--cyan">
              <BarChart2 size={20} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-sub">{"English level"}</span>
              <span className="profile__row-title">
                {`${t(`level.${level}`)} (${t(`levelName.${level}`)})`}
              </span>
            </div>
            <Chevron />
          </button>
          <button
            type="button"
            className="profile__row"
            onClick={() => { tapHaptic('light'); navigate('settings', { from: 'profile', section: 'gender' }); }}
          >
            <span className="profile__row-icon-wrapper">
              <UserIcon size={20} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-sub">{"Gender"}</span>
              <span className="profile__row-title">
                {user?.gender === 'male' ? t('gender.male') : user?.gender === 'female' ? t('gender.female') : t('settings.genderNotSet')}
              </span>
            </div>
            <Chevron />
          </button>
        </div>

        {/* Section 1: Activity & Progress */}
        <div className="profile__section-header">
          <BarChart2 size={16} className="text-primary" />
          <span>{'Progress'}</span>
        </div>
        <div className="profile__card">
          <button
            type="button"
            className="profile__row"
            onClick={openRatings}
          >
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--amber">
              <Star size={20} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-title">{"My ratings"}</span>
              <span className="profile__row-sub">{`${ratingCount} ${ratingCount === 1 ? "rating" : "ratings"} from partners`}</span>
            </div>
            <span className="profile__row-val">{ratingsLabel ?? 'New'}</span>
            <Chevron />
          </button>

        </div>

        {/* Section 2: Community & Invites */}
        <div className="profile__section-header">
          <Users size={16} className="text-primary" />
          <span>{'Premium and friends'}</span>
        </div>
        <div className="profile__card">
          <button
            type="button"
            className="profile__row"
            onClick={() => {
              tapHaptic('light');
              navigate('premium', { from: 'profile' });
            }}
          >
            <span className="profile__row-icon-wrapper" style={{ background: 'rgba(245, 158, 11, 0.15)', color: 'var(--vip-text)' }}>
              <Crown size={20} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-title">{'Premium'}</span>
              <span className="profile__row-sub">{isPremium ? 'Unlimited Premium Active' : 'Unlimited Speaking (26,000 UZS)'}</span>
            </div>
            <Chevron />
          </button>

          <button
            type="button"
            className="profile__row"
            onClick={() => {
              tapHaptic('light');
              navigate('invite', { from: 'profile' });
            }}
          >
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--green">
              <Gift size={20} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-title">{t('nav.invite')}</span>
              <span className="profile__row-sub">{t('profile.inviteSub')}</span>
            </div>
            <Chevron />
          </button>
        </div>

        {/* Section 3: Preferences & Support */}
        <div className="profile__section-header">
          <SlidersHorizontal size={16} className="text-content-tertiary" />
          <span>{'Settings and help'}</span>
        </div>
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
            <span className="profile__row-val">{t(`level.${level}`)}</span>
            <Chevron />
          </button>

          <button type="button" className="profile__row" onClick={openReview}>
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--amber">
              <MessageSquare size={20} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-title">{'Rate Tiloch'}</span>
              <span className="profile__row-sub">{'Tell us what you think'}</span>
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
            <span className="profile__row-icon-wrapper">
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
        .profile__hero {
          display: flex; flex-direction: column; align-items: center; gap: var(--space-2);
          padding: var(--space-2) 0 var(--space-1);
          flex-shrink: 0;
        }
        .profile__avatar-wrap { position: relative; display: inline-block; }
        /* Avatar halqasi: bitta brend chizig'i, nur va gradientsiz. */
        .profile__avatar-ring {
          padding: 3px;
          border-radius: 50%;
          border: 2px solid var(--primary);
        }
        .profile__name {
          font-size: var(--text-lg);
          font-weight: var(--weight-heavy);
          letter-spacing: -0.01em;
          text-align: center;
          color: var(--text-primary);
        }
        .profile__username {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin-top: calc(var(--space-1) * -1);
        }
        .profile__pills-row {
          display: flex; align-items: center; gap: var(--space-2); margin-top: var(--space-1);
          flex-wrap: wrap; justify-content: center;
        }
        .profile__level-badge,
        .profile__status-badge {
          display: inline-flex; align-items: center; gap: var(--space-1-5);
          min-height: 32px; padding: 0 var(--space-3); border-radius: var(--radius-full);
          font-size: var(--text-xs); font-weight: var(--weight-semi);
          transition: transform var(--t);
        }
        .profile__level-badge:active,
        .profile__status-badge:active { transform: scale(0.97); }
        .profile__level-badge {
          background: var(--primary-subtle);
          color: var(--primary);
        }
        .profile__level-icon { color: var(--primary); }
        .profile__status-badge {
          background: var(--surface-2);
          border: 1px solid var(--border);
          color: var(--text-primary);
        }
        .profile__status-badge--premium {
          background: var(--vip-bg);
          border-color: var(--vip-border);
          color: var(--vip-text);
        }
        .profile__crown-icon { color: var(--vip-text); }

        .profile__stats-grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-2);
          flex-shrink: 0;
        }
        .profile__stat-box {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: var(--space-3) var(--space-1-5);
          display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
          gap: var(--space-1);
          transition: transform var(--t), background var(--t);
        }
        .profile__stat-box--clickable { cursor: pointer; }
        .profile__stat-box--clickable:active {
          transform: scale(0.98);
          background: var(--surface-3);
        }
        .profile__stat-icon {
          width: 28px; height: 28px; border-radius: var(--radius-sm);
          display: flex; align-items: center; justify-content: center; margin-bottom: 2px;
          background: var(--primary-subtle); color: var(--primary);
        }
        .profile__stat-icon--flame { background: var(--vip-bg); color: var(--vip-text); }
        .profile__stat-value {
          font-size: var(--text-base); font-weight: var(--weight-heavy); color: var(--text-primary); line-height: 1.1;
        }
        .profile__stat-label {
          font-size: var(--text-2xs); color: var(--text-secondary); font-weight: var(--weight-bold); text-transform: uppercase; letter-spacing: 0.06em; line-height: 1.1;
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
