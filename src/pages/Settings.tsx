import React, { useEffect, useRef, useState } from 'react';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import { useMutation } from '@tanstack/react-query';
import { updateMe, updateNotifications } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT, useLangPref, setLangPref, useTr } from '../i18n';
import { selectionHaptic, tapHaptic } from '../utils/haptics';
import { ArrowLeft, ChevronRight, Gauge, User, Bell, Check, Loader2, Mic, Volume2, VolumeX, Square, Globe } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { notifyHaptic } from '../utils/haptics';
import {
  getSoundSettings,
  isSoundEnabled,
  playConfirmSound,
  playNotificationSound,
  playPartnerJoinedSound,
  playTapSound,
  updateSoundSettings,
} from '../utils/audio';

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
  sound: 'Sound Effects',
  mic: 'Microphone Test',
};

export default function Settings() {
  const { user, setUser, navigate, screenParams, setMicErrorModal } = useAppStore();
  const t = useT();
  const tr = useTr();
  const langPref = useLangPref();

  useTelegramBackButton(() => back());

  const initialSection = (screenParams?.section as any) || 'menu';
  const [section, setSection] = useState<'menu' | 'level' | 'gender' | 'notifications' | 'sound' | 'mic'>(initialSection);
  const [micStatus, setMicStatus] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
  const [micBars, setMicBars] = useState<number[]>(() => new Array(16).fill(0));
  const [soundCfg, setSoundCfg] = useState(() => getSoundSettings());
  const soundOn = isSoundEnabled();
  const [saveError, setSaveError] = useState<string | null>(null);

  const prevUserRef = useRef(user);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const stopTimerRef = useRef<number | null>(null);

  const level = user?.level || 1;
  const gender = user?.gender || null;
  const reminders = user?.remindersEnabled !== false;

  // Mutation for updating profile details
  const updateProfileMutation = useMutation({
    mutationFn: (patch: Record<string, any>) => updateMe(patch),
    onSuccess: (data) => {
      setSaveError(null);
      if (data?.user) setUser(data.user);
    },
    onError: () => {
      if (prevUserRef.current) setUser(prevUserRef.current);
      setSaveError('Failed to save changes. Please try again.');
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
      setSaveError('Failed to update notification settings. Please try again.');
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

  const notifSummary = reminders ? t('settings.notifAllOn') : t('settings.notifNone');

  return (
    <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text-primary)]">
      {/* Topbar */}
      <div className="flex items-center justify-between px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top,0px))] border-b border-[var(--border)] shrink-0 bg-[var(--chrome-bg)] backdrop-blur-md z-10">
        <Button variant="ghost" size="icon" aria-label={tr("Back", "Orqaga")} className="w-11 h-11 rounded-full text-[var(--text-primary)] active:bg-[var(--surface-2)]" onClick={back}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-base font-bold text-[var(--text-primary)]">{t(TITLES[section])}</h1>
        <div className="w-11" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-[calc(40px+env(safe-area-inset-bottom,0px))]">
        {saveError && (
          <div className="p-3 rounded-xl bg-[var(--danger-bg)] border border-[var(--danger-border)] text-xs text-[var(--danger-text)] font-medium text-center">
            {saveError}
          </div>
        )}
        {/* Main Menu */}
        {section === 'menu' && (
          <div className="space-y-3">
            <Card
              as="button"
              type="button"
              className="w-full text-left p-4 cursor-pointer hover:bg-[var(--surface-2)] transition-all active:scale-[0.99] border-[var(--border)] bg-[var(--surface)] shadow-md rounded-2xl"
              onClick={() => { selectionHaptic(); setSection('level'); }}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[rgba(124,58,237,0.22)] text-[#A78BFA] flex items-center justify-center shrink-0">
                  <Gauge className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)]">{t('settings.levelTitle')}</div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    {t(`level.${level}`)} · {t(`levelName.${level}`)}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#64748B]" />
              </div>
            </Card>

            <Card
              as="button"
              type="button"
              className="w-full text-left p-4 cursor-pointer hover:bg-[var(--surface-2)] transition-all active:scale-[0.99] border-[var(--border)] bg-[var(--surface)] shadow-md rounded-2xl"
              onClick={() => { selectionHaptic(); setSection('gender'); }}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[rgba(6,182,212,0.22)] text-[#38BDF8] flex items-center justify-center shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)]">{t('settings.genderTitle')}</div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    {gender ? t(`gender.${gender}`) : t('settings.genderNotSet')}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#64748B]" />
              </div>
            </Card>

            <Card
              as="button"
              type="button"
              className="w-full text-left p-4 cursor-pointer hover:bg-[var(--surface-2)] transition-all active:scale-[0.99] border-[var(--border)] bg-[var(--surface)] shadow-md rounded-2xl"
              onClick={() => { selectionHaptic(); setSection('notifications'); }}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[rgba(16,185,129,0.22)] text-[#34D399] flex items-center justify-center shrink-0">
                  <Bell className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)]">{t('settings.notifTitle')}</div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">{notifSummary}</div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#64748B]" />
              </div>
            </Card>

            <Card
              as="button"
              type="button"
              className="w-full text-left p-4 cursor-pointer hover:bg-[var(--surface-2)] transition-all active:scale-[0.99] border-[var(--border)] bg-[var(--surface)] shadow-md rounded-2xl"
              onClick={() => {
                tapHaptic('light');
                playTapSound();
                setSection('sound');
              }}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[rgba(245,158,11,0.22)] text-[#FBBF24] flex items-center justify-center shrink-0">
                  {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5 text-slate-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    {t('settings.soundTitle')}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    {soundOn
                      ? `Volume ${Math.round(soundCfg.masterVolume * 100)}% · UI, Calls, Alerts`
                      : t('settings.soundDisabled')}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#64748B]" />
              </div>
            </Card>

            {/* Ilova tili: avto (darajaga qarab) yoki qo'lda. i18n/index.ts ga qara. */}
            <Card className="w-full p-4 border-[var(--border)] bg-[var(--surface)] shadow-md rounded-2xl">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-[rgba(124,58,237,0.22)] text-[#A78BFA]">
                  <Globe className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)]">{t('settings.langTitle')}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{t('settings.langSub')}</div>
                </div>
              </div>
              <div role="radiogroup" aria-label={t('settings.langTitle')} className="grid grid-cols-3 gap-2 mt-3">
                {([['auto', t('settings.langAuto')], ['uz', "O'zbekcha"], ['en', 'English']] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={langPref === value}
                    onClick={() => {
                      tapHaptic('light');
                      setLangPref(value);
                    }}
                    className={`min-h-[40px] rounded-xl text-xs font-bold border transition-colors ${
                      langPref === value
                        ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                        : 'bg-[var(--surface-2)] text-[var(--text-primary)] border-[var(--border)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Card>

            <Card
              as="button"
              type="button"
              className="w-full text-left p-4 cursor-pointer hover:bg-[var(--surface-2)] transition-all active:scale-[0.99] border-[var(--border)] bg-[var(--surface)] shadow-md rounded-2xl"
              onClick={() => {
                tapHaptic('light');
                setSection('mic');
              }}
            >
              <div className="flex items-center gap-3.5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  micStatus === 'ok'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : micStatus === 'fail'
                    ? 'bg-rose-500/20 text-rose-400'
                    : 'bg-[rgba(124,58,237,0.22)] text-[#A78BFA]'
                }`}>
                  {micStatus === 'testing' ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : micStatus === 'ok' ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <Mic className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    {micStatus === 'ok'
                      ? 'Microphone Ready!'
                      : micStatus === 'testing'
                      ? 'Testing Microphone…'
                      : micStatus === 'fail'
                      ? 'Permission Needed'
                      : 'Microphone Test'}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    {micStatus === 'ok'
                      ? 'Access granted and working'
                      : micStatus === 'fail'
                      ? 'Tap to review permission guide'
                      : 'Tap to test and verify microphone access'}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#64748B]" />
              </div>
            </Card>
          </div>
        )}


        {/* Level Section */}
        {section === 'level' && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--text-secondary)] px-1">{t('settings.levelSub')}</p>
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
                    className={`w-full text-left p-4 cursor-pointer transition-all active:scale-[0.98] border rounded-2xl ${
                      selected
                        ? 'border-[var(--primary)] bg-[var(--primary-subtle)] shadow-md ring-1 ring-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-[var(--primary)] bg-[var(--surface-2)] border border-[var(--border)] font-mono shrink-0">
                        {t(`level.${lv.value}`)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-[var(--text-primary)]">{t(`levelName.${lv.value}`)}</div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">{t(`ob.level${lv.value}.sub`)}</div>
                      </div>
                      <div
                        className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          selected
                            ? 'bg-[#7C3AED] border-[#7C3AED] text-[#FFFFFF]'
                            : 'border-[var(--border-strong)]'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" strokeWidth={3} />}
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
            <p className="text-xs text-[var(--text-secondary)] px-1">{t('settings.genderSub')}</p>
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
                    className={`w-full text-left p-4 cursor-pointer transition-all active:scale-[0.98] border rounded-2xl ${
                      selected
                        ? 'border-[var(--primary)] bg-[var(--primary-subtle)] shadow-md ring-1 ring-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-[var(--text-primary)]">{t(g.key)}</div>
                      </div>
                      <div
                        className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          selected
                            ? 'bg-[#7C3AED] border-[#7C3AED] text-[#FFFFFF]'
                            : 'border-[var(--border-strong)]'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" strokeWidth={3} />}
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
            <p className="text-xs text-[var(--text-secondary)] px-1">{t('settings.notifSub')}</p>
            <Card className="p-4 border-[var(--border)] bg-[var(--surface)] rounded-2xl shadow-md">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-[var(--text-primary)]">{t('settings.notifReminders')}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{t('settings.notifRemindersSub')}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reminders}
                  onClick={() => toggleNotif('remindersEnabled', !reminders)}
                  disabled={updateNotifMutation.isPending}
                  className={`w-12 h-7 rounded-full transition-colors relative p-0.5 ${
                    reminders ? 'bg-[#7C3AED]' : 'bg-[var(--surface-3)]'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 rounded-full bg-white transition-transform shadow-md ${
                      reminders ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </Card>
          </div>
        )}

        {/* Microphone Test Section */}
        {section === 'mic' && (
          <div className="space-y-4">
            <p className="text-xs text-[var(--text-secondary)] px-1">
              {tr("Verify your microphone permissions and audio clarity before starting calls.", "Qo'ng'iroqdan oldin mikrofon ruxsati va ovoz sifatini tekshiring.")}
            </p>

            <Card className="p-6 border-[var(--border)] bg-[var(--surface)] rounded-2xl shadow-lg text-center flex flex-col items-center gap-4">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                micStatus === 'ok'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : micStatus === 'fail'
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-[rgba(124,58,237,0.22)] text-[#A78BFA]'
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
                <h3 className="font-bold text-base text-[var(--text-primary)]">
                  {micStatus === 'ok'
                    ? 'Microphone Working Great!'
                    : micStatus === 'testing'
                    ? 'Listening… Speak into your phone'
                    : micStatus === 'fail'
                    ? 'Microphone Permission Denied'
                    : 'Test Your Microphone'}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-[260px]">
                  {micStatus === 'ok'
                    ? 'Your microphone is detected and ready for voice calls.'
                    : micStatus === 'testing'
                    ? 'Speak normally to watch the audio bars react in real time.'
                    : micStatus === 'fail'
                    ? 'Please grant microphone access in Telegram / device settings.'
                    : 'Tap below to capture live audio levels from your microphone.'}
                </p>
              </div>

              {micStatus === 'testing' && (
                <div
                  className="w-full max-w-[240px] h-12 px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-end justify-center gap-1 py-2"
                  aria-label={tr("Live microphone input level", "Mikrofon ovoz darajasi")}
                >
                  {micBars.map((levelPct, idx) => (
                    <span
                      key={idx}
                      className="flex-1 rounded-full bg-gradient-to-t from-[#7C3AED] to-[#00B2FE] transition-[height] duration-75"
                      style={{ height: `${Math.max(14, levelPct)}%` }}
                    />
                  ))}
                </div>
              )}

              <Button
                type="button"
                className="w-full font-bold mt-1 bg-gradient-to-r from-[#7C3AED] to-[#00B2FE] text-white hover:opacity-95"
                onClick={testMic}
              >
                {micStatus === 'testing' ? (
                  <>
                    <Square className="w-3.5 h-3.5 mr-2 fill-current" />
                    {tr("Stop Test", "Testni to'xtatish")}
                  </>
                ) : micStatus === 'ok' ? (
                  'Test Again'
                ) : (
                  'Start Mic Test'
                )}
              </Button>
            </Card>
          </div>
        )}

        {/* Sound & Audio Section */}
        {section === 'sound' && (
          <div className="space-y-3 animate-in fade-in duration-200">
            <Card className="p-4 border-[var(--border)] bg-[var(--surface)] rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--text-primary)]">{tr("Master Volume", "Umumiy ovoz")}</span>
                <span className="text-xs font-extrabold text-[var(--primary)] num">
                  {Math.round(soundCfg.masterVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(soundCfg.masterVolume * 100)}
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  setSoundCfg(updateSoundSettings({ masterVolume: v }));
                }}
                className="w-full accent-[#7C3AED] cursor-pointer"
                aria-label={tr("Master volume", "Umumiy ovoz")}
              />
            </Card>

            {[
              {
                key: 'uiSounds' as const,
                title: 'Sound Effects',
                desc: 'Button taps, modals, and confirmations',
                test: playConfirmSound,
              },
              {
                key: 'callSounds' as const,
                title: 'Call Sounds',
                desc: 'Ringtones, mic mute/unmute, and call end',
                test: playPartnerJoinedSound,
              },
              {
                key: 'notificationSounds' as const,
                title: 'Notification Sounds',
                desc: 'Incoming messages and friend requests',
                test: playNotificationSound,
              },
            ].map((item) => {
              const enabled = soundCfg[item.key];
              return (
                <Card
                  key={item.key}
                  as="button"
                  type="button"
                  className="w-full text-left p-4 cursor-pointer hover:bg-[var(--surface-2)] transition-all active:scale-[0.99] border-[var(--border)] bg-[var(--surface)] rounded-2xl"
                  onClick={() => {
                    selectionHaptic();
                    const next = updateSoundSettings({ [item.key]: !enabled });
                    setSoundCfg(next);
                    if (!enabled) item.test();
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--text-primary)]">{item.title}</div>
                      <div className="text-xs text-[var(--text-secondary)]">{item.desc}</div>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 shrink-0 ${
                        enabled ? 'bg-[var(--primary)]' : 'bg-[var(--surface-3)]'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                          enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </div>
                  </div>
                </Card>
              );
            })}

            <Button
              type="button"
              className="w-full font-bold bg-[var(--primary)] text-white rounded-2xl h-11"
              onClick={() => {
                tapHaptic('light');
                playConfirmSound();
              }}
            >
              {tr("Test Sound", "Ovozni sinash")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
