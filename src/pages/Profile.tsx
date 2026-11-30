import { useEffect, useState } from 'react';
import { getMe, getMyRatings, getMyReview, submitReview, updateMe } from '../api/endpoints';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import useAppStore from '../store/useAppStore';
import { useT, useTr } from '../i18n';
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

function formatPracticeTime(minutes: number, tr: (en: string, uz: string) => string): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hs = tr('h', ' soat');
  const ms = tr('m', ' daq');
  if (h === 0) return `${m}${ms}`;
  if (m === 0) return `${h}${hs}`;
  return `${h}${hs} ${m}${ms}`;
}

function Chevron() {
  return <ChevronRight size={14} className="profile__chev" />;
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
  const tr = useTr();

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
      setAppError(tr('Could not send. Try again.', "Yuborib bo'lmadi. Qayta urinib ko'ring."));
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
  const avgScore = Number(stats.avg_rating || 0);
  const positivePct = ratingCount > 0 && avgScore > 0 ? Math.round((avgScore / 5) * 100) : null;
  const uniquePartners = stats.unique_partners || 0;
  const totalMinutes = stats.total_minutes || 0;
  const streakCount = stats?.streakCount || user?.streakCount || 0;
  const longestStreak = stats?.longestStreak || stats?.longest_streak || streakCount;

  if (viewMode === 'review') {
    return (
      <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text-primary)]">
        <div className="flex items-center justify-between p-4 pt-[calc(14px+env(safe-area-inset-top,0px))] border-b border-[var(--border)] shrink-0 bg-[var(--chrome-bg)] backdrop-blur-md z-10">
          <button
            type="button"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--text-primary)] active:bg-[var(--surface-2)] transition-colors"
            onClick={() => { tapHaptic('light'); setViewMode('profile'); }}
            aria-label={tr('Back to profile', 'Profilga qaytish')}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-base font-bold">{tr('Rate Tiloch', "Tiloch'ni baholang")}</h1>
          <div className="w-11" />
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-[calc(110px+env(safe-area-inset-bottom,0px))]">
          {reviewSent ? (
            <div className="text-center py-16 space-y-2">
              <Check size={40} className="mx-auto text-[var(--success)]" />
              <p className="font-bold text-base">{tr('Thank you!', 'Rahmat!')}</p>
              <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto leading-relaxed">
                {tr('Your review will appear after a quick check.', "Sharhingiz tekshiruvdan so'ng chiqadi.")}
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm text-[var(--text-secondary)] text-center">
                {tr('How do you like Tiloch?', 'Tiloch sizga qanchalik yoqdi?')}
              </p>
              <div className="flex justify-center gap-2" role="radiogroup" aria-label={tr('Rating', 'Baho')}>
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
                    <Star size={30} className="text-amber-400" fill={n <= reviewRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                maxLength={500}
                rows={4}
                placeholder={tr('What do you like? What can be better?', "Nima yoqdi? Nimani yaxshilash kerak?")}
                className="w-full rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)] resize-none"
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
      <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text-primary)]">
        {/* Top bar with back button */}
        <div className="flex items-center justify-between p-4 pt-[calc(14px+env(safe-area-inset-top,0px))] border-b border-[var(--border)] shrink-0 bg-[var(--chrome-bg)] backdrop-blur-md z-10">
          <button
            type="button"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--text-primary)] active:bg-[var(--surface-2)] transition-colors"
            onClick={() => {
              tapHaptic('light');
              setViewMode('profile');
            }}
            aria-label={tr("Back to profile", "Profilga qaytish")}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-base font-bold">{t('profile.ratingsModalTitle')}</h1>
          <div className="w-11" />
        </div>

        {/* Scrollable list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-[calc(110px+env(safe-area-inset-bottom,0px))]">
          {loadingRatings ? (
            <div className="text-center py-16 text-[var(--text-secondary)] text-sm">
              {tr('Loading ratings…', 'Baholar yuklanmoqda…')}
            </div>
          ) : ratingsList.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              {ratingsList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3.5 p-3.5 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl shadow-sm"
                >
                  <Avatar name={item.rater_name || undefined} avatarUrl={item.rater_avatar_url || undefined} size={42} />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate text-[var(--text-primary)]">
                      {item.rater_name || t('common.anonymous')}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">{formatDate(item.created_at)}</div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      item.score >= 4
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {item.score >= 4 ? tr('👍 Good', '👍 Yaxshi') : tr('👎 Bad', '👎 Yomon')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 text-[var(--text-secondary)] space-y-2">
              <Star size={40} className="mx-auto opacity-35 text-amber-400" />
              <p className="font-bold text-base text-[var(--text-primary)]">{t('profile.noRatingsYet')}</p>
              <p className="text-xs max-w-xs mx-auto leading-relaxed">
                {tr("Talk 1-on-1 with partners to get ratings.", "Baho olish uchun sheriklar bilan 1-ga-1 suhbat qiling.")}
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
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--primary)] w-full max-w-[260px]">
                <input
                  type="text"
                  maxLength={80}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveBio(); }}
                  placeholder={tr('Favourite topics?', 'Sevimli mavzularingiz?')}
                  className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-[var(--text-primary)] outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  disabled={savingBio}
                  onClick={saveBio}
                  className="px-2 py-1 rounded-lg bg-[var(--brand)] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Check size={12} />
                  <span>{tr("Save", "Saqlash")}</span>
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
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] active:scale-95 transition-transform"
              >
                <span className="truncate max-w-[190px]">{user?.bio || tr('Favourite topics?', 'Sevimli mavzularingiz?')}</span>
                <span className="text-[var(--primary)] font-bold inline-flex items-center gap-0.5 text-[11px]">
                  <Pencil size={11} />
                  <span>{tr("Edit", "Tahrirlash")}</span>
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
              <span>{positivePct !== null ? `👍 ${positivePct}%` : tr('👍 New', '👍 Yangi')}</span>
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
                <Crown size={12} className="profile__crown-icon" />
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
                <Crown size={12} className="text-amber-400" />
                <span>{isUnlimited ? t('home.getPremium') : `${t('home.getPremium')} • ${availableMinutes}${tr('m', ' daq')}`}</span>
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
            <span className="profile__stat-value">{formatPracticeTime(totalMinutes, tr)}</span>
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
                ? tr(`Days in a row (best ${longestStreak})`, `Kun ketma-ket (rekord ${longestStreak})`)
                : tr('Days in a row', 'Kun ketma-ket')}
            </span>
          </div>
        </div>

        {/* Information (SpeakPal-style profile info card) */}
        <div className="profile__section-header">
          <UserIcon size={13} className="text-[var(--primary)]" />
          <span>{tr("Information", "Ma'lumot")}</span>
        </div>
        <div className="profile__card">
          <button
            type="button"
            className="profile__row"
            onClick={() => { tapHaptic('light'); navigate('settings', { from: 'profile', section: 'level' }); }}
          >
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--cyan">
              <BarChart2 size={18} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-sub">{tr("English level", "Ingliz tili darajasi")}</span>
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
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--amber">
              <UserIcon size={18} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-sub">{tr("Gender", "Jins")}</span>
              <span className="profile__row-title">
                {user?.gender === 'male' ? t('gender.male') : user?.gender === 'female' ? t('gender.female') : t('settings.genderNotSet')}
              </span>
            </div>
            <Chevron />
          </button>
        </div>

        {/* Section 1: Activity & Progress */}
        <div className="profile__section-header">
          <BarChart2 size={13} className="text-[var(--primary)]" />
          <span>{tr('Progress', 'Natijalar')}</span>
        </div>
        <div className="profile__card">
          <button
            type="button"
            className="profile__row"
            onClick={openRatings}
          >
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--amber">
              <Star size={18} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-title">{tr("My ratings", "Mening baholarim")}</span>
              <span className="profile__row-sub">{tr(`${ratingCount} ratings from partners`, `Sheriklardan ${ratingCount} ta baho`)}</span>
            </div>
            <span className="profile__row-val">{positivePct !== null ? `👍 ${positivePct}%` : tr('New', 'Yangi')}</span>
            <Chevron />
          </button>

        </div>

        {/* Section 2: Community & Invites */}
        <div className="profile__section-header">
          <Users size={13} className="text-[#38BDF8]" />
          <span>{tr('Premium and friends', "Premium va do'stlar")}</span>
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
            <span className="profile__row-icon-wrapper" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B' }}>
              <Crown size={18} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-title">{tr('Plans & Premium', 'Tariflar va Premium')}</span>
              <span className="profile__row-sub">{isPremium ? tr('Unlimited Premium Active', 'Cheksiz Premium faol') : tr('Unlimited Speaking (26,000 UZS)', "Cheksiz suhbat (26 000 so'm)")}</span>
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
              <Gift size={18} />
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
          <SlidersHorizontal size={13} className="text-[#94A3B8]" />
          <span>{tr('Settings and help', 'Sozlamalar va yordam')}</span>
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
              <SlidersHorizontal size={18} />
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
              <MessageSquare size={18} />
            </span>
            <div className="profile__row-text">
              <span className="profile__row-title">{tr('Rate Tiloch', "Tiloch'ni baholang")}</span>
              <span className="profile__row-sub">{tr('Tell us what you think', 'Fikringizni yozing')}</span>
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
            <span className="profile__row-icon-wrapper profile__row-icon-wrapper--rose">
              <LifeBuoy size={18} />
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
          padding: calc(12px + env(safe-area-inset-top, 0px)) 16px calc(115px + env(safe-area-inset-bottom, 0px));
          display: flex; flex-direction: column; gap: 14px;
        }

        .profile__hero {
          display: flex; flex-direction: column; align-items: center; gap: 7px;
          padding: 8px 0 4px;
          flex-shrink: 0;
        }
        .profile__avatar-wrap {
          position: relative;
          display: inline-block;
          margin-bottom: 2px;
        }
        .profile__avatar-ring {
          padding: 3px;
          border-radius: 50%;
          background: linear-gradient(135deg, rgba(var(--primary-rgb), 0.7), rgba(0, 178, 254, 0.7));
          box-shadow: 0 8px 24px rgba(var(--primary-rgb), 0.25);
        }

        .profile__name {
          font-size: 21px;
          font-weight: 800;
          letter-spacing: -0.4px;
          text-align: center;
          color: var(--text-primary);
        }
        .profile__username {
          font-size: 13px;
          color: var(--text-secondary);
          margin-top: -4px;
          font-weight: 500;
        }
        .profile__pills-row {
          display: flex; align-items: center; gap: 8px; margin-top: 4px;
          flex-wrap: wrap; justify-content: center;
        }
        .profile__level-badge {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 5px 12px; border-radius: 9999px;
          background: var(--primary-subtle);
          border: 1px solid var(--border-strong);
          color: var(--primary); font-size: 12px; font-weight: 600;
          cursor: pointer; transition: transform 0.15s ease, background-color 0.15s ease;
        }
        .profile__level-badge:active { transform: scale(0.96); opacity: 0.85; }
        .profile__level-icon { color: var(--primary); }

        .profile__status-badge {
          padding: 5px 12px; border-radius: 9999px;
          background: rgba(0, 178, 254, 0.1);
          border: 1px solid rgba(0, 178, 254, 0.35);
          color: var(--text-primary);
          font-size: 12px; font-weight: 600;
          display: inline-flex; align-items: center; gap: 6px;
          cursor: pointer;
          transition: transform 0.15s ease, opacity 0.15s ease;
        }
        .profile__status-badge:active { transform: scale(0.96); opacity: 0.85; }
        .profile__status-badge--premium {
          background: var(--vip-bg);
          border-color: var(--vip-border);
          color: var(--vip-text);
          cursor: pointer;
        }
        .profile__crown-icon { color: #F59E0B; }

        .profile__stats-grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 4px;
          flex-shrink: 0;
        }
        .profile__stat-box {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 12px 6px;
          display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
          gap: 4px;
          box-shadow: var(--shadow-sm);
          transition: transform 0.15s, border-color 0.15s;
          box-sizing: border-box;
        }
        .profile__stat-box--clickable { cursor: pointer; }
        .profile__stat-box--clickable:active {
          transform: scale(0.95);
          border-color: var(--primary);
          background: var(--surface-2);
        }
        .profile__stat-icon {
          width: 28px; height: 28px; border-radius: 8px;
          display: flex; align-items: center; justify-content: center; margin-bottom: 2px;
        }
        .profile__stat-icon--time  { background: var(--primary-subtle); color: var(--primary); }
        .profile__stat-icon--users { background: var(--soft-cyan); color: var(--accent-cyan); }
        .profile__stat-icon--flame { background: rgba(239, 68, 68, 0.18); color: #F97316; }

        .profile__stat-value {
          font-size: 15px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.3px; line-height: 1.1;
        }
        .profile__stat-label {
          font-size: 9px; color: var(--text-secondary); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; line-height: 1.1;
        }

        .profile__section-header {
          font-size: 12px; font-weight: 700;
          color: var(--primary); letter-spacing: 0.02em;
          padding: 6px 2px 0;
          display: flex; align-items: center; gap: 6px;
          flex-shrink: 0;
        }

        .profile__card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 18px;
          box-shadow: var(--shadow-sm);
          display: flex; flex-direction: column;
          flex-shrink: 0;
          width: 100%;
          box-sizing: border-box;
          overflow: hidden;
        }
        .profile__row {
          display: flex; align-items: center; gap: 13px;
          width: 100%; min-height: 58px;
          box-sizing: border-box;
          text-align: left;
          padding: 13px 15px;
          border-bottom: 1px solid var(--border);
          transition: background-color 0.15s;
          border-top: none; border-left: none; border-right: none;
          background: transparent; cursor: pointer;
          flex-shrink: 0;
          -webkit-appearance: none;
          appearance: none;
        }
        .profile__row:last-child {
          border-bottom: none;
        }
        .profile__row:active {
          background: var(--surface-2);
        }

        .profile__row-icon-wrapper {
          width: 36px; height: 36px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .profile__row-icon-wrapper--purple { background: var(--primary-subtle); color: var(--primary); }
        .profile__row-icon-wrapper--amber  { background: rgba(245, 158, 11, 0.18); color: #F59E0B; }
        .profile__row-icon-wrapper--cyan   { background: var(--soft-cyan); color: var(--accent-cyan); }
        .profile__row-icon-wrapper--green  { background: var(--soft-green); color: var(--success); }
        .profile__row-icon-wrapper--violet { background: rgba(168, 85, 247, 0.18); color: #C084FC; }
        .profile__row-icon-wrapper--slate  { background: var(--surface-2); color: var(--text-secondary); }
        .profile__row-icon-wrapper--rose   { background: rgba(244, 63, 94, 0.18); color: #FB7185; }

        .profile__row-text { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .profile__row-title { font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .profile__row-sub { font-size: 12px; color: var(--text-secondary); line-height: 1.35; }
        .profile__row-val {
          font-size: 12px; font-weight: 700; color: var(--primary);
          white-space: nowrap; flex-shrink: 0; margin-right: 4px;
        }
        .profile__chev { color: var(--text-tertiary); flex-shrink: 0; }
        .profile__footer { padding-bottom: calc(92px + env(safe-area-inset-bottom, 0px)); flex-shrink: 0; }
      `}</style>
    </div>
  );
}
