import { useEffect, useMemo, useState } from 'react';
import {
  getMe,
  getLobby,
  connectLobbyPartner,
  trackEvent,
} from '../api/endpoints';
import { useShallow } from 'zustand/react/shallow';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';
import { ensureMicPermission } from '../hooks/useMatch';
import {
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
  Phone,
  Users,
} from 'lucide-react';

import HomeHeader from '../components/HomeHeader';
import Modal from '../components/Modal';
import DailyLimitPrompt from '../components/DailyLimitPrompt';
import LobbyPartnerRow from '../components/LobbyPartnerRow';
import PartnerPreviewSheet from '../components/PartnerPreviewSheet';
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
    partnerPref,
    setPartnerPref,
    setAppError,
    screen,
    stats,
  } = useAppStore(
    useShallow((s) => ({
      user: s.user,
      setStats: s.setStats,
      setRecentSessions: s.setRecentSessions,
      setUser: s.setUser,
      navigate: s.navigate,
      homeLoaded: s.homeLoaded,
      setHomeLoaded: s.setHomeLoaded,
      partnerPref: s.partnerPref,
      setPartnerPref: s.setPartnerPref,
      setAppError: s.setAppError,
      screen: s.screen,
      stats: s.stats,
    }))
  );
  const t = useT();

  const isFemale = user?.gender === 'female';
  const womenOnly = isFemale && partnerPref === 'female';
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [lobby, setLobby] = useState<{ readyNow: LobbyPartner[]; onlinePartners: LobbyPartner[] }>({
    readyNow: [],
    onlinePartners: [],
  });
  const [lobbyRefreshing, setLobbyRefreshing] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ partner: LobbyPartner; ready: boolean } | null>(null);

  // The server can list the same person in both arrays (searching and online); show
  // them once, as "ready", because that is the faster way to reach them.
  const lobbyPartners = useMemo(() => {
    const readyIds = new Set(lobby.readyNow.map((p) => p.id));
    return [
      ...lobby.readyNow.map((partner) => ({ partner, ready: true })),
      ...lobby.onlinePartners.filter((p) => !readyIds.has(p.id)).map((partner) => ({ partner, ready: false })),
    ];
  }, [lobby]);

  const { dailyLimit, isUnlimited, availableMinutes: availableMins } = getDailyQuota(user);

  useEffect(() => {
    if (screen !== 'home') return;
    let cancelled = false;

    // useAuth already fetches /me on initial boot and populates user + stats; avoid duplicating it on first mount.
    if (!homeLoaded && stats != null) {
      setHomeLoaded(true);
    } else {
      getMe()
        .then((d) => {
          if (cancelled) return;
          setStats(d.stats);
          setRecentSessions(d.recentSessions);
          if (d.user) setUser(d.user);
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

  useEffect(() => {
    if (screen !== 'home') return;
    const fetchLobby = () => {
      getLobby()
        .then((res) => {
          if (res) {
            setLobby({
              readyNow: res.readyNow || [],
              onlinePartners: res.onlinePartners || [],
            });
          }
        })
        .catch(() => { });
    };
    fetchLobby();
    window.addEventListener('tiloch:refresh_lobby', fetchLobby);
    return () => window.removeEventListener('tiloch:refresh_lobby', fetchLobby);
  }, [screen]);

  async function refreshLobby() {
    tapHaptic('light');
    setLobbyRefreshing(true);
    try {
      const res = await getLobby();
      if (res) {
        setLobby({
          readyNow: res.readyNow || [],
          onlinePartners: res.onlinePartners || [],
        });
      }
    } catch { } finally {
      setLobbyRefreshing(false);
    }
  }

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
      refreshLobby();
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
        <section className="rounded-2xl bg-surface border border-border p-5 flex flex-col gap-4">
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
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-content-secondary">{t('home.dailyQuota')}</span>
                <span className="font-semibold text-content tabular-nums">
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
              {lobbyPartners.length > 0 && (
                <span className="ml-1.5 text-content-tertiary font-bold">{lobbyPartners.length}</span>
              )}
            </h2>
            <button
              type="button"
              onClick={refreshLobby}
              className="btn-icon border border-border bg-surface-2"
              aria-label={"Refresh list"}
            >
              <RefreshCw size={20} className={lobbyRefreshing ? 'animate-spin' : ''} aria-hidden="true" />
            </button>
          </div>

          {/* Filter chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                tapHaptic('light');
                if (!isUnlimited && availableMins <= 0) {
                  setLimitModalOpen(true);
                } else {
                  navigate('matching', { openSettings: true });
                }
              }}
              className="shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-4 rounded-full bg-surface-2 border border-border text-sm font-semibold text-content-secondary active:scale-[0.98] transition-transform"
            >
              <SlidersHorizontal size={16} className="text-primary" aria-hidden="true" />
              <span>{"Filter"}</span>
            </button>
            {isFemale && (
              <button
                type="button"
                onClick={() => {
                  selectionHaptic();
                  setPartnerPref(womenOnly ? 'any' : 'female');
                }}
                aria-pressed={womenOnly}
                className={`shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-4 rounded-full text-sm font-semibold transition-colors ${
                  womenOnly ? 'bg-brand text-on-brand' : 'bg-surface-2 border border-border text-content-secondary'
                }`}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                <span>{t('match.pref.womenOnly')}</span>
              </button>
            )}
          </div>

          {lobbyPartners.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <Users size={20} aria-hidden="true" />
              </div>
              <p className="empty-state__title">
                {"No one is free right now"}
              </p>
              <p className="empty-state__text">
                {'Tap “Find a partner” and wait a little. We connect you when someone at your level joins. Evenings are the busiest.'}
              </p>
              {/* Yangi foydalanuvchi uchun: bo'sh ro'yxat "ilova ishlamayapti" deb o'qilmasin,
                  birinchi suhbat qanday o'tishini qisqa aytamiz (docs/dizayn/audit.md). */}
              {(stats?.total_sessions || 0) === 0 && (
                <ol className="text-left text-sm text-content-secondary leading-relaxed space-y-1 pt-1 max-w-[300px]">
                  <li><b className="text-content">1.</b> {"Voice only. No camera."}</li>
                  <li><b className="text-content">2.</b> {"Questions on the screen help you start."}</li>
                  <li><b className="text-content">3.</b> {"Mistakes are OK. Everyone here is learning."}</li>
                </ol>
              )}
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {lobbyPartners.map(({ partner, ready }) => (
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
        <h3 className="sheet-title">{"Connecting"}</h3>
        <p className="sheet-desc">
          {'Tip: say “Hi!” first and smile.'}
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
          height: 100%;
          overflow: hidden;
          background: var(--bg);
          position: relative;
        }
        .lobby-scroll {
          flex: 1;
          overflow-y: auto;
          padding: var(--space-4) var(--space-4) calc(96px + env(safe-area-inset-bottom, 0px));
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
      `}</style>
    </div>
  );
}
