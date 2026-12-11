import { useCallback, useEffect, useRef, useState } from 'react';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import { getBlockedUsers, unblockUser, updateMe, updateNotifications } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { notifyHaptic, selectionHaptic, tapHaptic } from '../utils/haptics';
import {
  ArrowLeft,
  Ban,
  Bell,
  Check,
  ChevronRight,
  Crown,
  FileText,
  GraduationCap,
  Headphones,
  LogOut,
  RotateCcw,
  Shield,
  User,
  Users,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

const SUPPORT_HANDLE = 'Shohruz_Isroilov';
const SUPPORT_URL = `https://t.me/${SUPPORT_HANDLE}`;

/**
 * Privacy Policy va Terms — public/ dagi statik sahifalar (vercel.json /privacy, /terms).
 * Telegram ToS maxfiylik siyosatini talab qiladi va u ilova ichidan topilishi kerak.
 * openLink tashqi brauzerda ochadi: Mini App webview'i shu sahifaga o'tib ketsa, ilovaga
 * qaytish uchun uni qayta ochish kerak bo'lardi.
 */
const LEGAL_LINKS = [
  { path: '/privacy', label: 'Privacy policy', Icon: Shield },
  { path: '/terms', label: 'Terms of use', Icon: FileText },
] as const;

function openLegalPage(path: string) {
  const url = `${window.location.origin}${path}`;
  const wa = window.Telegram?.WebApp;
  if (wa?.openLink) wa.openLink(url);
  else window.open(url, '_blank', 'noopener');
}

const LEVELS = [{ value: 1 }, { value: 2 }, { value: 3 }, { value: 4 }, { value: 5 }, { value: 6 }];

const GENDERS = [
  { v: 'male', key: 'gender.male' },
  { v: 'female', key: 'gender.female' },
  { v: 'skip', key: 'gender.notSay' },
];

const TITLES: Record<'menu' | 'level' | 'gender', string> = {
  menu: 'settings.title',
  level: 'settings.levelTitle',
  gender: 'settings.genderTitle',
};

export default function Settings() {
  const { user, setUser, resetSessionState, navigate, screenParams, partnerPref, setPartnerPref, setAppError } =
    useAppStore();
  const t = useT();

  useTelegramBackButton(() => back());

  const initialSection: 'menu' | 'level' | 'gender' =
    screenParams?.section === 'level' || screenParams?.section === 'gender' ? screenParams.section : 'menu';
  const [section, setSection] = useState<'menu' | 'level' | 'gender'>(initialSection);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingNotif, setSavingNotif] = useState(false);

  // Keeps the last server-confirmed user across rapid optimistic clicks so a failure rolls
  // back to the real prior state rather than an intermediate optimistic selection.
  const prevUserRef = useRef(user);
  const profileInFlightRef = useRef(0);
  const profileSeqRef = useRef(0);

  const level = user?.level || 1;
  const gender = user?.gender || null;
  const reminders = user?.remindersEnabled !== false;

  // Blocked users moved here from the Friends page (mockup 9._settings).
  const [blockedUsers, setBlockedUsers] = useState<Array<{ userId: string; displayName: string; blockedAt?: string }>>([]);
  const [blockedLoading, setBlockedLoading] = useState(true);
  const [blockedError, setBlockedError] = useState<string | null>(null);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const loadBlockedUsers = useCallback(async () => {
    setBlockedLoading(true);
    setBlockedError(null);
    try {
      const d = await getBlockedUsers();
      setBlockedUsers(d?.blocked || []);
    } catch {
      setBlockedError('Could not load blocked users.');
    } finally {
      setBlockedLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setBlockedLoading(true);
    setBlockedError(null);
    getBlockedUsers()
      .then((d) => {
        if (!cancelled) setBlockedUsers(d?.blocked || []);
      })
      .catch(() => {
        if (!cancelled) setBlockedError('Could not load blocked users.');
      })
      .finally(() => {
        if (!cancelled) setBlockedLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleUnblock(blockedUserId: string) {
    tapHaptic('light');
    setUnblockingId(blockedUserId);
    try {
      await unblockUser(blockedUserId);
      setBlockedUsers((prev) => prev.filter((b) => b.userId !== blockedUserId));
      setAppError('User unblocked');
    } catch {
      setAppError('Could not unblock user');
    } finally {
      setUnblockingId(null);
    }
  }

  async function saveProfilePatch(patch: Record<string, any>, optimisticUpdates: Record<string, any>) {
    if (!user) return;
    if (profileInFlightRef.current === 0) {
      prevUserRef.current = user;
    }
    profileInFlightRef.current += 1;
    const reqId = ++profileSeqRef.current;

    setSaveError(null);
    setSavingProfile(true);
    setUser({ ...user, ...optimisticUpdates });

    try {
      const data = await updateMe(patch);
      if (reqId === profileSeqRef.current) {
        setSaveError(null);
        if (data?.user) {
          setUser(data.user);
          prevUserRef.current = data.user;
        }
      }
    } catch {
      if (reqId === profileSeqRef.current) {
        if (prevUserRef.current) setUser(prevUserRef.current);
        setSaveError('Could not save. Try again.');
        notifyHaptic('error');
      }
    } finally {
      profileInFlightRef.current -= 1;
      if (reqId === profileSeqRef.current) {
        setSavingProfile(false);
      }
    }
  }

  function pickLevel(v: number) {
    if (!user || v === level) return;
    selectionHaptic();
    void saveProfilePatch({ level: v }, { level: v });
  }

  function pickGender(v: string) {
    const next = v === 'skip' ? null : v;
    if (!user || next === gender) return;
    selectionHaptic();
    void saveProfilePatch({ gender: next ?? '' }, { gender: next });
  }

  async function toggleNotif(field: 'remindersEnabled', value: boolean) {
    if (savingNotif || !user) return;
    selectionHaptic();
    setSaveError(null);
    const prevUser = user;
    setUser({ ...user, [field]: value });
    setSavingNotif(true);
    try {
      const data = await updateNotifications({ [field]: value });
      setSaveError(null);
      if (data?.user) setUser(data.user);
    } catch {
      setUser(prevUser);
      setSaveError('Could not save. Try again.');
      notifyHaptic('error');
    } finally {
      setSavingNotif(false);
    }
  }

  function back() {
    tapHaptic('light');
    // If opened directly into a sub-section from another screen (e.g. from home to level)
    if (screenParams?.section && section === screenParams.section) {
      navigate(screenParams?.from || 'profile');
    } else if (section !== 'menu') {
      setSection('menu');
    } else {
      navigate(screenParams?.from || 'profile');
    }
  }


  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-bg text-content">
      {/* Topbar */}
      {/* Header — mockup 9._settings: round back button + large left-aligned title */}
      <header className="flex items-center gap-3 px-3 pt-[calc(14px+var(--safe-top))] pb-2 shrink-0">
        <Button variant="ghost" size="icon" aria-label={"Back"} className="w-11 h-11 rounded-full bg-surface border border-border text-content shrink-0" onClick={back}>
          <ArrowLeft size={20} />
        </Button>
        <h1 className="text-2xl font-bold text-content tracking-tight truncate">{t(TITLES[section])}</h1>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-3 space-y-4 pb-[calc(40px+var(--safe-bottom))]">
        {saveError && (
          <div className="p-3 rounded-xl bg-danger-soft border border-danger-border text-xs text-danger-text font-medium text-center">
            {saveError}
          </div>
        )}
        {/* Main Menu — mockup 9._settings: Speaking preferences, Alerts, Blocked users, Support. */}
        {section === 'menu' && (
          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-2">
              <h2 className="eyebrow px-1">{'Speaking preferences'}</h2>
              <div className="rounded-2xl bg-surface border border-border overflow-hidden">
                <button
                  type="button"
                  className="w-full min-h-[54px] px-3.5 py-3.5 flex items-center gap-3 text-left active:bg-surface-2 transition-colors [&:not(:first-child)]:border-t border-border"
                  onClick={() => { selectionHaptic(); setSection('level'); }}
                >
                  <GraduationCap size={20} className="text-accent-cyan shrink-0" aria-hidden="true" />
                  <span className="flex-1 text-base font-semibold text-content">{'English level'}</span>
                  <span className="text-base text-accent-cyan font-semibold">{t(`level.${level}`)}</span>
                  <ChevronRight className="h-4 w-4 text-content-tertiary shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="w-full min-h-[54px] px-3.5 py-3.5 flex items-center gap-3 text-left active:bg-surface-2 transition-colors [&:not(:first-child)]:border-t border-border"
                  onClick={() => { selectionHaptic(); setSection('gender'); }}
                >
                  <User size={20} className="text-content-secondary shrink-0" aria-hidden="true" />
                  <span className="flex-1 text-base font-semibold text-content">{'Your gender'}</span>
                  <span className="text-sm text-content-secondary">
                    {gender === 'male' ? t('gender.male') : gender === 'female' ? t('gender.female') : t('settings.genderNotSet')}
                  </span>
                  <ChevronRight className="h-4 w-4 text-content-tertiary shrink-0" aria-hidden="true" />
                </button>
                {/* Partner filter: "same gender only" (either gender). Premium-only since
                    2026-12-02 — free users see a crown and go to the paywall; the server also
                    ignores the filter for them. */}
                {gender && (
                  <button
                    type="button"
                    className="w-full min-h-[54px] px-3.5 py-3.5 flex items-center gap-3 text-left active:bg-surface-2 transition-colors [&:not(:first-child)]:border-t border-border"
                    onClick={() => {
                      selectionHaptic();
                      if (!user?.isPremium) {
                        navigate('premium', { from: 'settings' });
                        return;
                      }
                      setPartnerPref(partnerPref === gender ? 'any' : gender);
                    }}
                  >
                    <Users size={20} className="text-vip shrink-0" aria-hidden="true" />
                    <span className="flex-1 text-base font-semibold text-content">{'Partner filter'}</span>
                    {user?.isPremium ? (
                      <span className="text-sm text-content-secondary">{partnerPref === gender ? 'Same gender' : 'Any gender'}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-vip">
                        <Crown className="h-4 w-4" aria-hidden="true" />
                        {'VIP'}
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-content-tertiary shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="eyebrow px-1">{'Alerts'}</h2>
              <div className="rounded-2xl bg-surface border border-border px-3.5 py-3.5 min-h-[60px] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Bell size={20} className="text-content-secondary shrink-0" aria-hidden="true" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-base font-semibold text-content">{'Notifications'}</span>
                    <span className="text-sm text-content-secondary">{t('settings.notifRemindersSub')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reminders}
                  aria-label={'Notifications'}
                  onClick={() => toggleNotif('remindersEnabled', !reminders)}
                  disabled={savingNotif}
                  className={`switch shrink-0 ${reminders ? 'switch--on' : ''}`}
                />
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="eyebrow px-1">{`Blocked users (${blockedUsers.length})`}</h2>
              {blockedLoading ? (
                <div className="rounded-2xl bg-surface border border-border p-4 text-center text-sm text-content-secondary">
                  {'Loading blocked users…'}
                </div>
              ) : blockedError ? (
                <div className="rounded-2xl bg-danger-soft border border-danger-border p-4 text-center text-sm text-danger-text flex flex-col items-center gap-3">
                  <span>{blockedError}</span>
                  <button
                    type="button"
                    onClick={() => { tapHaptic('light'); void loadBlockedUsers(); }}
                    className="chip"
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    <span>{'Retry'}</span>
                  </button>
                </div>
              ) : blockedUsers.length === 0 ? (
                <div className="rounded-2xl bg-surface border border-border p-4 text-center text-sm text-content-secondary flex items-center justify-center gap-2">
                  <Ban size={20} className="text-content-tertiary shrink-0" aria-hidden="true" />
                  <span>{'No blocked users'}</span>
                </div>
              ) : (
                blockedUsers.map((b) => (
                  <div key={b.userId} className="rounded-2xl bg-surface border border-border p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-surface-2 border border-border flex items-center justify-center text-content-secondary shrink-0">
                        <Ban size={20} aria-hidden="true" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-base font-semibold text-content truncate">{b.displayName}</span>
                        {b.blockedAt && (
                          <span className="text-sm text-content-secondary">
                            {`Blocked ${new Date(b.blockedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={unblockingId === b.userId}
                      onClick={() => handleUnblock(b.userId)}
                      className="min-h-[44px] px-4 rounded-full bg-surface-2 border border-border text-content text-sm font-semibold shrink-0 disabled:opacity-45"
                    >
                      {'Unblock'}
                    </button>
                  </div>
                ))
              )}
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="eyebrow px-1">{'Support'}</h2>
              <button
                type="button"
                className="rounded-2xl bg-surface border border-border min-h-[54px] px-3.5 py-3.5 flex items-center justify-between gap-2 sm:gap-3 text-left active:bg-surface-2"
                onClick={() => {
                  tapHaptic('light');
                  const wa = window.Telegram?.WebApp;
                  if (wa?.openTelegramLink) wa.openTelegramLink(SUPPORT_URL);
                  else window.open(SUPPORT_URL, '_blank', 'noopener');
                }}
              >
                <span className="inline-flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <Headphones size={20} className="text-accent-cyan shrink-0" aria-hidden="true" />
                  <span className="text-sm sm:text-base font-semibold text-content truncate">{'Telegram support'}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-accent-cyan shrink-0">
                  @{SUPPORT_HANDLE}
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
              {LEGAL_LINKS.map(({ path, label, Icon }) => (
                <button
                  key={path}
                  type="button"
                  className="rounded-2xl bg-surface border border-border min-h-[54px] px-3.5 py-3.5 flex items-center justify-between gap-2 sm:gap-3 text-left active:bg-surface-2"
                  onClick={() => {
                    tapHaptic('light');
                    openLegalPage(path);
                  }}
                >
                  <span className="inline-flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <Icon size={20} className="text-content-secondary shrink-0" aria-hidden="true" />
                    <span className="text-sm sm:text-base font-semibold text-content truncate">{label}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-content-secondary shrink-0" aria-hidden="true" />
                </button>
              ))}
            </section>

            {/* Log out (design-reference/9._settings) */}
            <button
              type="button"
              onClick={() => {
                tapHaptic('medium');
                resetSessionState();
                setAppError('You have been logged out.', 'reopen');
              }}
              className="w-full min-h-[48px] rounded-full bg-surface border border-danger-border text-danger-text font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
              <span>{'Log out'}</span>
            </button>
          </div>
        )}


        {/* Level Section */}
        {section === 'level' && (
          <div className="space-y-3">
            <p className="text-sm text-content-secondary px-1">{t('settings.levelSub')}</p>
            <div className="space-y-2.5" role="radiogroup" aria-label={t('settings.levelTitle')} aria-busy={savingProfile}>
              {LEVELS.map((lv) => {
                const selected = level === lv.value;
                return (
                  <Card
                    as="button"
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    key={lv.value}
                    onClick={() => pickLevel(lv.value)}
                    className={`select-card ${selected ? 'select-card--active' : ''}`}
                  >
                    <div className="flex items-center gap-3.5 w-full min-w-0">
                      <span className="select-card__code">
                        {t(`level.${lv.value}`)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-base font-semibold text-content">{t(`levelName.${lv.value}`)}</div>
                        <div className="text-xs text-content-secondary truncate">{t(`ob.level${lv.value}.sub`)}</div>
                      </div>
                      <div
                        className="select-card__check"
                      >
                        {selected && <Check size={14} strokeWidth={3} />}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Gender Section */}
        {section === 'gender' && (
          <div className="space-y-3">
            <p className="text-sm text-content-secondary px-1">{t('settings.genderSub')}</p>
            <div className="space-y-2.5" role="radiogroup" aria-label={t('settings.genderTitle')} aria-busy={savingProfile}>
              {GENDERS.map((g) => {
                const selected = (g.v === 'skip' ? null : g.v) === gender;
                return (
                  <Card
                    as="button"
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    key={g.v}
                    onClick={() => pickGender(g.v)}
                    className={`select-card ${selected ? 'select-card--active' : ''}`}
                  >
                    <div className="flex items-center gap-3.5 w-full min-w-0">
                      <div className="flex-1 min-w-0">
                        <div className="text-base font-semibold text-content">{t(g.key)}</div>
                      </div>
                      <div
                        className="select-card__check"
                      >
                        {selected && <Check size={14} strokeWidth={3} />}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
