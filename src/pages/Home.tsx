import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getMe,
  getLobby,
  connectLobbyPartner,
  trackEvent,
} from '../api/endpoints';
import { useShallow } from 'zustand/react/shallow';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import { getDailyQuota, getLevelCode } from '../lib/utils';
import { ensureMicPermission } from '../hooks/useMatch';
import {
  Lock,
  Phone,
} from 'lucide-react';

import HomeHeader from '../components/HomeHeader';
import Modal from '../components/Modal';
import DailyLimitPrompt from '../components/DailyLimitPrompt';
import LobbyPartnerRow from '../components/LobbyPartnerRow';
import PartnerPreviewSheet from '../components/PartnerPreviewSheet';
import SkeletonRow from '../components/SkeletonRow';
import type { LobbyPartner } from '../types';

/**
 * Home (Lobby):
 * 1) "Online now": one list — people searching right now first (green "Talk now",
 *    pairs at once), then everyone idle in the app ("Call", rings them). Tapping a
 *    row opens a short profile before calling.
 * 2) "Find a partner" sits in the hero card at the top (design-reference/2._home_lobby).
 */
export default function Home() {
  const {
    user,
    setStats,
    setRecentSessions,
    setUser,
    navigate,
    homeLoaded,
    setHomeLoaded,
    meLoaded,
    setMeLoaded,
    partnerPref,
    setPartnerPref,
    setAppError,
    screen,
    stats,
  } = useAppStore(
    useShallow((s) => {
      const store = s as typeof s & { meLoaded?: boolean; setMeLoaded?: (loaded: boolean) => void };
      return {
        user: s.user,
        setStats: s.setStats,
        setRecentSessions: s.setRecentSessions,
        setUser: s.setUser,
        navigate: s.navigate,
        homeLoaded: s.homeLoaded,
        setHomeLoaded: s.setHomeLoaded,
        meLoaded: Boolean(store.meLoaded),
        setMeLoaded: store.setMeLoaded,
        partnerPref: s.partnerPref,
        setPartnerPref: s.setPartnerPref,
        setAppError: s.setAppError,
        screen: s.screen,
        stats: s.stats,
      };
    })
  );
  const t = useT();

  // "Same gender" works for both genders (server: start_matching partnerPref = own gender).
  const isPremium = Boolean(user?.isPremium);
  const myGender = user?.gender === 'female' || user?.gender === 'male' ? user.gender : null;
  const sameGender = isPremium && Boolean(myGender) && partnerPref === myGender;
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [lobby, setLobby] = useState<{ readyNow: LobbyPartner[]; onlinePartners: LobbyPartner[] }>({
    readyNow: [],
    onlinePartners: [],
  });
  const [lobbyLoading, setLobbyLoading] = useState(true);
  const [lobbyError, setLobbyError] = useState(false);
  // Lobby chips from design-reference/2._home_lobby. They filter the list on the
  // client only, from fields the lobby already returns (level, ratings).
  const [lobbyFilter, setLobbyFilter] = useState<'mine' | 'all' | 'top'>('all');
  const myLevel = user?.level || 3;
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ partner: LobbyPartner; ready: boolean } | null>(null);

  useTelegramBackButton(() => {
    tapHaptic('light');
    if (preview) setPreview(null);
    else if (limitModalOpen) setLimitModalOpen(false);
  }, Boolean(preview || limitModalOpen));

  // The server can list the same person in both arrays (searching and online); show
  // them once, as "ready", because that is the faster way to reach them.
  const lobbyPartners = useMemo(() => {
    const readyIds = new Set(lobby.readyNow.map((p) => p.id));
    return [
      ...lobby.readyNow.map((partner) => ({ partner, ready: true })),
      ...lobby.onlinePartners.filter((p) => !readyIds.has(p.id)).map((partner) => ({ partner, ready: false })),
    ];
  }, [lobby]);

  const shownPartners = useMemo(() => {
    if (lobbyFilter === 'mine') return lobbyPartners.filter(({ partner }) => partner.level === myLevel);
    if (lobbyFilter === 'top') {
      return lobbyPartners.filter(({ partner }) => {
        const good = partner.goodCount ?? 0;
        const total = good + (partner.badCount ?? 0);
        return total > 0 && good / total >= 0.9;
      });
    }
    return lobbyPartners;
  }, [lobbyPartners, lobbyFilter, myLevel]);

  const { dailyLimit, isUnlimited, availableMinutes: availableMins } = getDailyQuota(user);

  useEffect(() => {
    if (screen !== 'home') return;
    let cancelled = false;

    // useAuth already fetches /me on initial boot and populates user + stats; avoid duplicating it on first mount.
    if (!homeLoaded && meLoaded) {
      setHomeLoaded(true);
    } else {
      getMe()
        .then((d) => {
          if (cancelled) return;
          setStats(d.stats);
          setRecentSessions(d.recentSessions);
          if (d.user) setUser(d.user);
          setMeLoaded?.(true);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setHomeLoaded(true);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [screen]);

  const fetchLobby = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setLobbyLoading(true);
      setLobbyError(false);
    }
    try {
      const res = await getLobby();
      if (res) {
        setLobby({
          readyNow: res.readyNow || [],
          onlinePartners: res.onlinePartners || [],
        });
      }
      setLobbyError(false);
    } catch {
      setLobbyError(true);
    } finally {
      setLobbyLoading(false);
    }
  }, []);

  useEffect(() => {
    if (screen !== 'home') return;
    fetchLobby(lobbyPartners.length === 0);
    const onRefresh = () => {
      void fetchLobby(false);
    };
    window.addEventListener('tiloch:refresh_lobby', onRefresh);
    return () => window.removeEventListener('tiloch:refresh_lobby', onRefresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, fetchLobby]);

  async function handleLobbyConnect(partnerId: string) {
    tapHaptic('medium');
    if (!isUnlimited && availableMins <= 0) {
      trackEvent('limit_hit', { source: 'lobby' });
      setLimitModalOpen(true);
      return;
    }
    trackEvent('lobby_call_tap');
    if (!(await ensureMicPermission())) return;
    setConnectingId(partnerId);
    try {
      const res = await connectLobbyPartner(partnerId);
      if (res?.mode === 'ringing' && res?.roomCode) {
        setConnectingId(null);
        navigate('matching', { roomCode: res.roomCode });
      }
    } catch (err: any) {
      setConnectingId(null);
      setAppError(err?.response?.data?.error || 'Partner is no longer available');
      void fetchLobby(false);
    }
  }

  return (
    <div className="lobby-page">
      <HomeHeader
        user={user}
        streak={stats?.streakCount || 0}
        doneToday={stats?.hasPracticedToday || false}
      />

      <div className="lobby-scroll">
        {/* ── HERO: quick-match card (design-reference/2._home_lobby) ── */}
        <section className="rounded-2xl bg-surface border border-border p-4 flex flex-col gap-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-sm font-semibold text-primary">{t('home.heroEyebrow')}</span>
              <h1 className="text-xl font-bold text-content leading-tight">{t('home.heroTitle')}</h1>
            </div>
            {lobbyPartners.length > 0 && (
              <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-soft text-success text-xs font-semibold tabular-nums">
                <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
                {t('home.onlineCount', { count: lobbyPartners.length })}
              </span>
            )}
          </div>

          {!isUnlimited && (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm">
                <span className="text-content-secondary inline-flex items-center flex-wrap">
                  {t('home.dailyQuota')}
                  {' · '}
                  <button
                    type="button"
                    onClick={() => { tapHaptic('light'); navigate('invite', { from: 'home' }); }}
                    className="text-primary font-semibold min-h-[36px] px-1.5 inline-flex items-center"
                  >
                    {'+15m'}
                  </button>
                  {' · '}
                  <button
                    type="button"
                    onClick={() => { tapHaptic('light'); navigate('premium', { from: 'home' }); }}
                    className="text-vip font-semibold min-h-[36px] px-1.5 inline-flex items-center"
                  >
                    {'VIP'}
                  </button>
                </span>
                <span className="font-semibold text-content tabular-nums shrink-0">
                  {t('home.minutesLeft', { left: availableMins, total: dailyLimit })}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
                <div
                  className={`h-full rounded-full ${availableMins <= 3 ? 'bg-warning' : 'bg-accent-cyan'}`}
                  style={{ width: `${Math.min(100, (availableMins / Math.max(1, dailyLimit)) * 100)}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => {
              tapHaptic('heavy');
              if (!isUnlimited && availableMins <= 0) {
                setLimitModalOpen(true);
              } else {
                navigate('matching');
              }
            }}
          >
            <Phone size={20} aria-hidden="true" />
            <span>{"Find a partner"}</span>
          </button>
        </section>

        {/* ── ONLINE NOW ──
            One list instead of the old horizontal "ready" cards plus a separate list.
            People already searching come first with a green "Talk now" (pairs at
            once); everyone else idle in the app follows with "Call" (rings them). */}
        <section className="flex flex-col gap-3" aria-labelledby="lobby-online-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="lobby-online-title" className="text-lg font-bold text-content">
              {"Online now"}
            </h2>
          </div>

          {/* Filter chips (design-reference/2._home_lobby) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label={'Filter partners'}>
            {([
              { key: 'mine', label: `My level (${getLevelCode(myLevel)})` },
              { key: 'all', label: 'All levels' },
            ] as const).map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => {
                  selectionHaptic();
                  setLobbyFilter(chip.key);
                }}
                aria-pressed={lobbyFilter === chip.key}
                className={`shrink-0 inline-flex items-center min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors ${
                  lobbyFilter === chip.key ? 'bg-brand text-on-brand' : 'bg-surface-2 border border-border text-content-secondary'
                }`}
              >
                {chip.label}
              </button>
            ))}
            {/* "Same gender" — VIP-only filter (design-reference/2._home_lobby) */}
            <button
              type="button"
              onClick={() => {
                selectionHaptic();
                if (!isPremium) {
                  navigate('premium', { from: 'home' });
                  return;
                }
                if (!myGender) {
                  navigate('settings', { from: 'home', section: 'gender' });
                  return;
                }
                setPartnerPref(sameGender ? 'any' : myGender);
              }}
              aria-pressed={sameGender}
              className={`shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full text-sm font-semibold transition-colors ${
                sameGender
                  ? 'bg-brand text-on-brand'
                  : !isPremium
                  ? 'bg-surface border border-vip-border text-content-secondary'
                  : 'bg-surface-2 border border-border text-content-secondary'
              }`}
            >
              {!isPremium && <Lock size={13} className="text-vip shrink-0" aria-hidden="true" />}
              <span>{'Same gender'}</span>
              {!isPremium && (
                <span className="px-1.5 py-0.5 rounded bg-vip-soft text-vip text-xs font-semibold leading-none">
                  {'VIP'}
                </span>
              )}
            </button>
            {/* "Top rated" — VIP-only filter (design-reference/2._home_lobby) */}
            <button
              type="button"
              onClick={() => {
                selectionHaptic();
                if (!isPremium) {
                  navigate('premium', { from: 'home' });
                  return;
                }
                setLobbyFilter(lobbyFilter === 'top' ? 'all' : 'top');
              }}
              aria-pressed={isPremium && lobbyFilter === 'top'}
              className={`shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full text-sm font-semibold transition-colors ${
                isPremium && lobbyFilter === 'top'
                  ? 'bg-brand text-on-brand'
                  : !isPremium
                  ? 'bg-surface border border-vip-border text-content-secondary'
                  : 'bg-surface-2 border border-border text-content-secondary'
              }`}
            >
              {!isPremium && <Lock size={13} className="text-vip shrink-0" aria-hidden="true" />}
              <span>{'Top rated'}</span>
              {!isPremium && (
                <span className="px-1.5 py-0.5 rounded bg-vip-soft text-vip text-xs font-semibold leading-none">
                  {'VIP'}
                </span>
              )}
            </button>
          </div>

          {lobbyLoading && lobbyPartners.length === 0 ? (
            <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading online partners">
              {[0, 1, 2].map((i) => (
                <SkeletonRow key={i} avatar={48} />
              ))}
            </div>
          ) : lobbyError && lobbyPartners.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state__title">{'Could not load online partners'}</p>
              <p className="empty-state__text">{'Check your connection and try again.'}</p>
              <button
                type="button"
                onClick={() => {
                  tapHaptic('light');
                  void fetchLobby(true);
                }}
                className="btn-secondary !w-auto min-h-[44px] px-5 mt-1"
              >
                {t('common.tryAgain')}
              </button>
            </div>
          ) : shownPartners.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-border p-4 flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <h3 className="text-base font-semibold text-content">
                  {lobbyFilter === 'mine'
                    ? `No partners at ${getLevelCode(myLevel)} right now`
                    : lobbyFilter === 'top'
                    ? 'No top-rated partners online right now'
                    : 'No partners online right now'}
                </h3>
                <p className="text-sm text-content-secondary leading-relaxed">
                  {lobbyFilter === 'mine' || lobbyFilter === 'top'
                    ? 'Tap "Find a partner" or switch to All levels. Here is how easy it is:'
                    : 'Tap "Find a partner" to start! Here is how your first talk works:'}
                </p>
              </div>
              <ol className="flex flex-col gap-3">
                {[
                  'Tap "Find a partner" — we match you in seconds.',
                  'Not sure what to say? Easy beginner questions sit right on screen.',
                  'Mistakes are OK! Rate your talk and add great partners as friends.',
                ].map((stepText, idx) => (
                  <li key={idx} className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-brand text-on-brand flex items-center justify-center text-sm font-semibold shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-sm text-content leading-snug">{stepText}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {shownPartners.map(({ partner, ready }) => (
                <LobbyPartnerRow
                  key={partner.id}
                  partner={partner}
                  variant={ready ? 'ready' : 'online'}
                  connecting={connectingId === partner.id}
                  onCall={(p) => handleLobbyConnect(p.id)}
                  onOpen={(p) => {
                    selectionHaptic();
                    setPreview({ partner: p, ready });
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      <PartnerPreviewSheet
        partner={preview?.partner ?? null}
        ready={preview?.ready ?? false}
        connecting={connectingId === preview?.partner.id}
        onClose={() => setPreview(null)}
        onCall={(p) => {
          // Close first: the connecting modal opens next and two stacked modals
          // would fight over focus.
          setPreview(null);
          handleLobbyConnect(p.id);
        }}
      />

      {/* ── CONNECTING MODAL ── */}
      <Modal
        isOpen={Boolean(connectingId)}
        dismissible={false}
        label={'Connecting'}
        className="max-w-xs text-center space-y-2"
      >
        <h3 className="sheet-title">{"Connecting your call…"}</h3>
        <p className="sheet-desc">
          {'Tip: Smile, say "Hi! How are you?" — mistakes are totally fine!'}
        </p>
        <div className="flex items-center justify-center gap-1.5 pt-2">
          <span className="w-2 h-2 rounded-full bg-primary animate-bounce" />
          <span
            className="w-2 h-2 rounded-full bg-primary animate-bounce"
            style={{ animationDelay: '0.15s' }}
          />
          <span
            className="w-2 h-2 rounded-full bg-primary animate-bounce"
            style={{ animationDelay: '0.3s' }}
          />
        </div>
      </Modal>

      {/* ── DAILY LIMIT REACHED MODAL ── */}
      <Modal
        isOpen={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        label={`Great practice! Today's ${dailyLimit} free minutes are done.`}
      >
        <div>
          <DailyLimitPrompt
            dailyLimit={dailyLimit}
            onPremium={() => {
              setLimitModalOpen(false);
              navigate('premium', { from: 'home' });
            }}
            onInvite={() => {
              setLimitModalOpen(false);
              navigate('invite', { from: 'home' });
            }}
            onDismiss={() => setLimitModalOpen(false)}
          />
        </div>
      </Modal>

      <style>{`
        .lobby-page {
          display: flex;
          flex-direction: column;
          flex: 1 1 0%;
          min-height: 0;
          width: 100%;
          overflow: hidden;
          background: var(--bg);
          position: relative;
        }
        .lobby-scroll {
          flex: 1 1 0%;
          min-height: 0;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-y: contain;
          padding: var(--space-3) var(--space-3) calc(96px + var(--safe-bottom));
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
      `}</style>
    </div>
  );
}
