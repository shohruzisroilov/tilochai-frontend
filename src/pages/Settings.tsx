import { useEffect, useRef, useState } from 'react';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import { useMutation } from '@tanstack/react-query';
import { getBlockedUsers, unblockUser, updateMe, updateNotifications } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { selectionHaptic, tapHaptic } from '../utils/haptics';
import { ArrowLeft, Ban, ChevronRight, Crown, Check, Loader2, LogOut, Mic, Square } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { notifyHaptic } from '../utils/haptics';
import {
  getSoundSettings,
  playConfirmSound,
  playNotificationSound,
  playPartnerJoinedSound,
  updateSoundSettings,
} from '../utils/audio';

const SUPPORT_HANDLE = 'Shohruz_Isroilov';
const SUPPORT_URL = `https://t.me/${SUPPORT_HANDLE}`;

const LEVELS = [{ value: 1 }, { value: 2 }, { value: 3 }, { value: 4 }, { value: 5 }, { value: 6 }];

const GENDERS = [
  { v: 'male', key: 'gender.male' },
  { v: 'female', key: 'gender.female' },
  { v: 'skip', key: 'gender.notSay' },
];

const TITLES: Record<string, string> = {
  menu: 'settings.title',
  level: 'settings.levelTitle',
  gender: 'settings.genderTitle',
  notifications: 'settings.notifTitle',
  sound: 'settings.soundTitle',
  mic: 'settings.micTitle',
};

export default function Settings() {
  const { user, setUser, setToken, clearSession, setMatchingStatus, navigate, screenParams, setMicErrorModal, partnerPref, setPartnerPref, setAppError } = useAppStore();
  const t = useT();

  useTelegramBackButton(() => back());

  const initialSection = (screenParams?.section as any) || 'menu';
  const [section, setSection] = useState<'menu' | 'level' | 'gender' | 'notifications' | 'sound' | 'mic'>(initialSection);
  const [micStatus, setMicStatus] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
  const [micBars, setMicBars] = useState<number[]>(() => new Array(16).fill(0));
  const [soundCfg, setSoundCfg] = useState(() => getSoundSettings());
  const [saveError, setSaveError] = useState<string | null>(null);

  const prevUserRef = useRef(user);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const stopTimerRef = useRef<number | null>(null);

  const level = user?.level || 1;
  const gender = user?.gender || null;
  const reminders = user?.remindersEnabled !== false;

  // Blocked users moved here from the Friends page (mockup 9._settings).
  const [blockedUsers, setBlockedUsers] = useState<Array<{ userId: string; displayName: string; blockedAt?: string }>>([]);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    getBlockedUsers()
      .then((d) => { if (!cancelled) setBlockedUsers(d?.blocked || []); })
      .catch(() => {});
    return () => { cancelled = true; };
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

  // Mutation for updating profile details
  const updateProfileMutation = useMutation({
    mutationFn: (patch: Record<string, any>) => updateMe(patch),
    onSuccess: (data) => {
      setSaveError(null);
      if (data?.user) setUser(data.user);
    },
    onError: () => {
      if (prevUserRef.current) setUser(prevUserRef.current);
      setSaveError('Could not save. Try again.');
      notifyHaptic('error');
    },
  });

  // Mutation for updating notifications
  const updateNotifMutation = useMutation({
    mutationFn: (prefs: Record<string, any>) => updateNotifications(prefs),
    onSuccess: (data) => {
      setSaveError(null);
      if (data?.user) setUser(data.user);
    },
    onError: () => {
      setSaveError('Could not save. Try again.');
      notifyHaptic('error');
    },
  });

  function pickLevel(v: number) {
    if (!user || v === level) return;
    selectionHaptic();
    setSaveError(null);
    prevUserRef.current = user;
    setUser({ ...user, level: v }); // optimistic update
    updateProfileMutation.mutate({ level: v });
  }

  function pickGender(v: string) {
    const next = v === 'skip' ? null : v;
    if (!user || next === gender) return;
    selectionHaptic();
    setSaveError(null);
    prevUserRef.current = user;
    setUser({ ...user, gender: next }); // optimistic update
    updateProfileMutation.mutate({ gender: next ?? '' });
  }

  function toggleNotif(field: string, value: boolean) {
    if (updateNotifMutation.isPending) return;
    selectionHaptic();
    setSaveError(null);
    updateNotifMutation.mutate({ [field]: value });
  }

  function cleanupMicResources() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setMicBars(new Array(16).fill(0));
  }

  useEffect(() => {
    return () => cleanupMicResources();
  }, []);

  useEffect(() => {
    if (section !== 'mic') {
      cleanupMicResources();
      setMicStatus('idle');
    }
  }, [section]);

  function back() {
    tapHaptic('light');
    cleanupMicResources();
    // If opened directly into a sub-section from another screen (e.g. from home to level)
    if (screenParams?.section && section === screenParams.section) {
      navigate(screenParams?.from || 'profile');
    } else if (section !== 'menu') {
      setSection('menu');
    } else {
      navigate(screenParams?.from || 'profile');
    }
  }

  async function testMic() {
    if (micStatus === 'testing') {
      cleanupMicResources();
      notifyHaptic('success');
      setMicStatus('ok');
      return;
    }
    tapHaptic('light');
    cleanupMicResources();
    setMicStatus('testing');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Unsupported');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.72;
        src.connect(analyser);
        const bins = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(bins);
          const bars: number[] = [];
          for (let i = 0; i < 16; i++) {
            const val = bins[Math.min(i + 1, bins.length - 1)] || 0;
            bars.push(Math.min(100, Math.round((val / 180) * 100)));
          }
          setMicBars(bars);
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }

      stopTimerRef.current = window.setTimeout(() => {
        cleanupMicResources();
        notifyHaptic('success');
        setMicStatus('ok');
      }, 4500);
    } catch {
      cleanupMicResources();
      notifyHaptic('error');
      setMicStatus('fail');
      setMicErrorModal({
        isOpen: true,
        errorMsg: 'Microphone access is needed for live calls. Please grant permission in your device/Telegram settings.',
      });
    }
  }


  return (
    <div className="flex flex-col h-full bg-bg text-content">
      {/* Topbar */}
      {/* Header — mockup 9._settings: round back button + large left-aligned title */}
      <header className="flex items-center gap-3 px-4 pt-[calc(16px+env(safe-area-inset-top,0px))] pb-2 shrink-0">
        <Button variant="ghost" size="icon" aria-label={"Back"} className="w-11 h-11 rounded-full bg-surface border border-border text-content shrink-0" onClick={back}>
          <ArrowLeft size={20} />
        </Button>
        <h1 className="text-2xl font-bold text-content tracking-tight truncate">{t(TITLES[section])}</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-[calc(40px+env(safe-area-inset-bottom,0px))]">
        {saveError && (
          <div className="p-3 rounded-xl bg-danger-soft border border-danger-border text-xs text-danger-text font-medium text-center">
            {saveError}
          </div>
        )}
        {/* Main Menu — mockup 9._settings: Speaking preferences, Alerts, Blocked users, Support.
            Sound and microphone-test sections are not in the mockup, so the menu no longer
            links to them (their code below is kept in case they come back). */}
        {section === 'menu' && (
          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-2">
              <h2 className="eyebrow px-1">{'Speaking preferences'}</h2>
              <div className="rounded-2xl bg-surface border border-border overflow-hidden">
                <button
                  type="button"
                  className="w-full min-h-[56px] px-5 py-4 flex items-center gap-3 text-left active:bg-surface-2 transition-colors [&:not(:first-child)]:border-t border-border"
                  onClick={() => { selectionHaptic(); setSection('level'); }}
                >
                  <span className="flex-1 text-base font-semibold text-content">{'English Level'}</span>
                  <span className="text-base text-accent-cyan font-semibold">{t(`level.${level}`)}</span>
                  <ChevronRight className="h-4 w-4 text-content-tertiary shrink-0" />
                </button>
                <button
                  type="button"
                  className="w-full min-h-[56px] px-5 py-4 flex items-center gap-3 text-left active:bg-surface-2 transition-colors [&:not(:first-child)]:border-t border-border"
                  onClick={() => { selectionHaptic(); setSection('gender'); }}
                >
                  <span className="flex-1 text-base font-semibold text-content">{'Your Gender'}</span>
                  <span className="text-sm text-content-secondary">
                    {gender === 'male' ? t('gender.male') : gender === 'female' ? t('gender.female') : t('settings.genderNotSet')}
                  </span>
                  <ChevronRight className="h-4 w-4 text-content-tertiary shrink-0" />
                </button>
                {/* Partner filter: "same gender only" (either gender). Premium-only since
                    2026-12-02 — free users see a crown and go to the paywall; the server also
                    ignores the filter for them. */}
                {gender && (
                  <button
                    type="button"
                    className="w-full min-h-[56px] px-5 py-4 flex items-center gap-3 text-left active:bg-surface-2 transition-colors [&:not(:first-child)]:border-t border-border"
                    onClick={() => {
                      selectionHaptic();
                      if (!user?.isPremium) {
                        navigate('premium', { from: 'settings' });
                        return;
                      }
                      setPartnerPref(partnerPref === gender ? 'any' : gender);
                    }}
                  >
                    <span className="flex-1 text-base font-semibold text-content">{'Partner Filter'}</span>
                    {user?.isPremium ? (
                      <span className="text-sm text-content-secondary">{partnerPref === gender ? 'Same gender' : 'Any gender'}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-vip">
                        <Crown className="h-4 w-4" />
                        {'VIP'}
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-content-tertiary shrink-0" />
                  </button>
                )}
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="eyebrow px-1">{'Alerts'}</h2>
              <div className="rounded-2xl bg-surface border border-border px-5 py-4 min-h-[60px] flex items-center justify-between gap-4">
                <div className="flex flex-col min-w-0">
                  <span className="text-base font-semibold text-content">{'Notifications'}</span>
                  <span className="text-sm text-content-secondary">{t('settings.notifRemindersSub')}</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reminders}
                  aria-label={'Notifications'}
                  onClick={() => toggleNotif('remindersEnabled', !reminders)}
                  disabled={updateNotifMutation.isPending}
                  className={`switch shrink-0 ${reminders ? 'switch--on' : ''}`}
                />
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="eyebrow px-1">{`Blocked users (${blockedUsers.length})`}</h2>
              {blockedUsers.length === 0 ? (
                <div className="rounded-2xl bg-surface border border-border p-4 text-center text-sm text-content-secondary">
                  {'No blocked users'}
                </div>
              ) : (
                blockedUsers.map((b) => (
                  <div key={b.userId} className="rounded-2xl bg-surface border border-border p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-surface-2 border border-border flex items-center justify-center text-content-secondary shrink-0">
                        <Ban className="h-5 w-5" />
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
                      className="min-h-[36px] px-4 rounded-full bg-surface-2 border border-border text-content text-sm font-semibold shrink-0 disabled:opacity-45"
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
                className="rounded-2xl bg-surface border border-border min-h-[56px] px-5 py-4 flex items-center justify-between gap-4 text-left active:bg-surface-2"
                onClick={() => {
                  tapHaptic('light');
                  const wa = window.Telegram?.WebApp;
                  if (wa?.openTelegramLink) wa.openTelegramLink(SUPPORT_URL);
                  else window.open(SUPPORT_URL, '_blank', 'noopener');
                }}
              >
                <span className="text-base font-semibold text-content">{'Telegram Support'}</span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-accent-cyan">
                  @{SUPPORT_HANDLE}
                  <ChevronRight className="h-4 w-4" />
                </span>
              </button>
            </section>

            {/* Log out (design-reference/9._settings) */}
            <button
              type="button"
              onClick={() => {
                tapHaptic('medium');
                try {
                  localStorage.removeItem('tiloch.partnerPref');
                } catch {}
                clearSession();
                setMatchingStatus('idle');
                setToken(null);
                setUser(null);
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
            <div className="space-y-2.5" role="radiogroup" aria-label={t('settings.levelTitle')}>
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
                    <div className="flex items-center gap-3.5">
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
            <div className="space-y-2.5" role="radiogroup" aria-label={t('settings.genderTitle')}>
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
                    <div className="flex items-center gap-3.5">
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

        {/* Notifications Section */}
        {section === 'notifications' && (
          <div className="space-y-3">
            <p className="text-sm text-content-secondary px-1">{t('settings.notifSub')}</p>
            <Card className="px-5 py-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-base font-semibold text-content">{t('settings.notifReminders')}</div>
                  <div className="text-sm text-content-secondary">{t('settings.notifRemindersSub')}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reminders}
                  onClick={() => toggleNotif('remindersEnabled', !reminders)}
                  disabled={updateNotifMutation.isPending}
                  className={`switch ${reminders ? 'switch--on' : ''}`}
                >
                </button>
              </div>
            </Card>
          </div>
        )}

        {/* Microphone Test Section */}
        {section === 'mic' && (
          <div className="space-y-4">
            <p className="text-sm text-content-secondary px-1">
              {"Check your microphone and sound before a call."}
            </p>

            <Card className="p-6 text-center flex flex-col items-center gap-4">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                micStatus === 'ok'
                  ? 'bg-success-soft text-success'
                  : micStatus === 'fail'
                  ? 'bg-danger-soft text-danger-text'
                  : 'bg-primary-subtle text-primary'
              }`}>
                {micStatus === 'testing' ? (
                  <Loader2 className="w-8 h-8 animate-spin" />
                ) : micStatus === 'ok' ? (
                  <Check className="w-8 h-8" />
                ) : (
                  <Mic className="w-8 h-8" />
                )}
              </div>

              <div>
                <h3 className="font-bold text-base text-content">
                  {micStatus === 'ok'
                    ? 'Your microphone works'
                    : micStatus === 'testing'
                    ? 'Listening… Say something'
                    : micStatus === 'fail'
                    ? 'No microphone access'
                    : 'Check your microphone'}
                </h3>
                <p className="text-xs text-content-secondary mt-1 max-w-[260px]">
                  {micStatus === 'ok'
                    ? 'It is ready for voice calls.'
                    : micStatus === 'testing'
                    ? 'Speak normally. The bars move with your voice.'
                    : micStatus === 'fail'
                    ? 'Allow microphone access in Telegram or phone settings.'
                    : 'Tap the button below and say something.'}
                </p>
              </div>

              {micStatus === 'testing' && (
                <div
                  className="w-full max-w-[240px] h-12 px-3 rounded-xl bg-surface-2 border border-border flex items-end justify-center gap-1 py-2"
                  aria-label={"Live microphone input level"}
                >
                  {micBars.map((levelPct, idx) => (
                    <span
                      key={idx}
                      className="flex-1 rounded-full bg-gradient-to-t from-[var(--brand)] to-[var(--accent-cyan)] transition-[height] duration-75"
                      style={{ height: `${Math.max(14, levelPct)}%` }}
                    />
                  ))}
                </div>
              )}

              <Button
                type="button"
                className="w-full font-bold mt-1 bg-brand hover:bg-brand-hover text-on-brand hover:opacity-95"
                onClick={testMic}
              >
                {micStatus === 'testing' ? (
                  <>
                    <Square className="w-3.5 h-3.5 mr-2 fill-current" />
                    {"Stop test"}
                  </>
                ) : micStatus === 'ok' ? (
                  'Test again'
                ) : (
                  'Start test'
                )}
              </Button>
            </Card>
          </div>
        )}

        {/* Sound & Audio Section */}
        {section === 'sound' && (
          <div className="space-y-3 animate-in fade-in duration-200">
            {[
              {
                key: 'uiSounds' as const,
                title: 'Button sounds',
                desc: 'Taps and confirmations',
                test: playConfirmSound,
              },
              {
                key: 'callSounds' as const,
                title: 'Call sounds',
                desc: 'Ringing, mute and call end',
                test: playPartnerJoinedSound,
              },
              {
                key: 'notificationSounds' as const,
                title: 'Notification sounds',
                desc: 'New messages and friend requests',
                test: playNotificationSound,
              },
            ].map((item) => {
              const enabled = soundCfg[item.key];
              return (
                <Card
                  key={item.key}
                  as="button"
                  type="button"
                  className="w-full text-left p-4 cursor-pointer hover:bg-surface-2 transition-all active:scale-[0.99] border-border bg-surface rounded-2xl"
                  onClick={() => {
                    selectionHaptic();
                    const next = updateSoundSettings({ [item.key]: !enabled });
                    setSoundCfg(next);
                    if (!enabled) item.test();
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-content">{item.title}</div>
                      <div className="text-xs text-content-secondary">{item.desc}</div>
                    </div>
                    <div className={`switch ${enabled ? 'switch--on' : ''}`} aria-hidden="true" />
                  </div>
                </Card>
              );
            })}

          </div>
        )}
      </div>
    </div>
  );
}
