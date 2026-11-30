import { useEffect, useMemo, useState } from 'react';
import {
  getMe,
  getAiStatus,
  getLobby,
  connectLobbyPartner,
  trackEvent,
} from '../api/endpoints';
import { useShallow } from 'zustand/react/shallow';
import useAppStore from '../store/useAppStore';
import { useT, useTr } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';
import { ensureMicPermission } from '../hooks/useMatch';
import {
  ShieldCheck,
  Bot,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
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
 * 2) Sticky bottom "Find a partner" primary CTA.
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
    aiEnabled,
    setAiEnabled,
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
      aiEnabled: s.aiEnabled,
      setAiEnabled: s.setAiEnabled,
      setAppError: s.setAppError,
      screen: s.screen,
      stats: s.stats,
    }))
  );
  const t = useT();
  const tr = useTr();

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

    getAiStatus()
      .then((res: any) => {
        if (!cancelled) setAiEnabled(Boolean(res?.enabled));
      })
      .catch(() => {
        if (!cancelled) setAiEnabled(false);
      });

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
        {/* Compact Quick Pills (Filter, Women-only & AI Partner) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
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
            className="shrink-0 h-9 px-3.5 rounded-full text-xs font-bold bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] inline-flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            <SlidersHorizontal size={14} className="text-[var(--primary)]" />
            <span>{tr("Filter", "Filtr")}</span>
          </button>
          {isFemale && (
            <button
              type="button"
              onClick={() => {
                selectionHaptic();
                setPartnerPref(womenOnly ? 'any' : 'female');
              }}
              aria-pressed={womenOnly}
              className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition-colors ${womenOnly
                ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                : 'bg-[var(--surface)] text-[var(--text-primary)] border-[var(--border)]'
                }`}
            >
              <ShieldCheck size={14} />
              <span>{t('match.pref.womenOnly')}</span>
            </button>
          )}
          {aiEnabled && (
            <button
              type="button"
              onClick={() => {
                tapHaptic('medium');
                navigate('ai_talk');
              }}
              className="shrink-0 h-9 px-3.5 rounded-full text-xs font-bold bg-[var(--primary-subtle)] text-[var(--primary)] border border-[var(--border-strong)] inline-flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              <Bot size={14} />
              <span>{(stats?.total_sessions || 0) === 0 ? tr('Warm up with AI', 'AI bilan qizishish') : tr('Practice with AI', 'AI bilan mashq')}</span>
            </button>
          )}
        </div>

        {/* ── ONLINE NOW ──
            One list instead of the old horizontal "ready" cards plus a separate list.
            People already searching come first with a green "Talk now" (pairs at
            once); everyone else idle in the app follows with "Call" (rings them). */}
        <section className="space-y-3" aria-labelledby="lobby-online-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="lobby-online-title" className="text-[17px] font-extrabold text-[var(--text-primary)] tracking-tight">
              {tr("Online now", "Hozir onlayn")}
              {lobbyPartners.length > 0 && (
                <span className="ml-1.5 text-[var(--text-tertiary)] font-bold">{lobbyPartners.length}</span>
              )}
            </h2>
            <button
              type="button"
              onClick={refreshLobby}
              className="w-10 h-10 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] inline-flex items-center justify-center active:scale-95 transition-transform"
              aria-label={tr("Refresh list", "Ro'yxatni yangilash")}
            >
              <RefreshCw size={17} className={lobbyRefreshing ? 'animate-spin' : ''} aria-hidden="true" />
            </button>
          </div>

          {lobbyPartners.length === 0 ? (
            <div className="rounded-2xl p-5 bg-[var(--surface)] border border-[var(--border)] text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)] flex items-center justify-center mx-auto">
                <Users size={18} aria-hidden="true" />
              </div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {tr("No one is free right now", "Hozir hech kim bo'sh emas")}
              </p>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                {tr('That is normal. Tap “Find a partner” and wait a little. We connect you as soon as someone at your level joins. Most people practice in the evening.', "Bu normal holat. “Sherik topish” ni bosing va biroz kuting. Darajangizdagi odam qo'shilishi bilan ulaymiz. Ko'pchilik kechqurun mashq qiladi.")}
              </p>
              {/* Yangi foydalanuvchi uchun: bo'sh ro'yxat "ilova ishlamayapti" deb o'qilmasin,
                  birinchi suhbat qanday o'tishini qisqa aytamiz (docs/dizayn/audit.md). */}
              {(stats?.total_sessions || 0) === 0 && (
                <ol className="text-left text-[13px] text-[var(--text-secondary)] leading-relaxed space-y-1 pt-1 max-w-[280px] mx-auto">
                  <li><b className="text-[var(--text-primary)]">1.</b> {tr("Voice only. No camera.", "Faqat ovoz. Kamera shart emas.")}</li>
                  <li><b className="text-[var(--text-primary)]">2.</b> {tr("Questions on the screen help you start.", "Ekrandagi savollar boshlashga yordam beradi.")}</li>
                  <li><b className="text-[var(--text-primary)]">3.</b> {tr("Mistakes are OK. Everyone here is practicing.", "Xato qilish mumkin. Bu yerda hamma mashq qilyapti.")}</li>
                </ol>
              )}
              {aiEnabled && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      tapHaptic('light');
                      if (!isUnlimited && availableMins <= 0) {
                        setLimitModalOpen(true);
                      } else {
                        navigate('ai_talk');
                      }
                    }}
                    className="h-10 px-4 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-[13px] font-bold inline-flex items-center gap-1.5 active:scale-95 transition-transform"
                  >
                    <Bot size={15} aria-hidden="true" />
                    <span>{tr("Practice with AI instead", "Buning o'rniga AI bilan mashq")}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <ul className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] divide-y divide-[var(--border)] overflow-hidden">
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

      {/* ── STICKY PRIMARY CTA ABOVE BOTTOM NAV ── */}
      <div className="lobby-cta-dock">
        <button
          type="button"
          className="lobby-cta-btn"
          onClick={() => {
            tapHaptic('heavy');
            if (!isUnlimited && availableMins <= 0) {
              setLimitModalOpen(true);
            } else {
              navigate('matching');
            }
          }}
        >
          <Sparkles size={17} />
          <span>{tr("Find a partner", "Sherik topish")}</span>
        </button>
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
        label="Connecting"
        className="w-full max-w-xs mx-4 rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-6 text-center shadow-2xl space-y-2.5"
      >
        <h3 className="text-lg font-extrabold text-[var(--text-primary)]">{tr("Connecting", "Ulanmoqda")}</h3>
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          Be ready to meet your partner :)
        </p>
        <div className="flex items-center justify-center gap-1.5 pt-2">
          <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-bounce" />
          <span
            className="w-2 h-2 rounded-full bg-[var(--primary)] animate-bounce"
            style={{ animationDelay: '0.15s' }}
          />
          <span
            className="w-2 h-2 rounded-full bg-[var(--primary)] animate-bounce"
            style={{ animationDelay: '0.3s' }}
          />
        </div>
      </Modal>

      {/* ── DAILY LIMIT REACHED MODAL ── */}
      <Modal
        isOpen={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        label={`Today's ${dailyLimit} mins used`}
      >
        <div className="w-full max-w-sm rounded-3xl bg-[var(--surface)] border border-[var(--border-strong)] p-6 shadow-[var(--shadow-lg)] animate-in zoom-in-95">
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
          padding: 14px 16px calc(154px + env(safe-area-inset-bottom, 0px));
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .lobby-cta-dock {
          position: fixed;
          left: 0;
          right: 0;
          bottom: calc(80px + env(safe-area-inset-bottom, 0px));
          z-index: 90;
          padding: 0 16px;
          pointer-events: none;
        }
        .lobby-cta-btn {
          pointer-events: auto;
          width: 100%;
          max-width: 440px;
          margin: 0 auto;
          height: 50px;
          border-radius: 16px;
          background: var(--primary);
          color: #FFFFFF;
          font-size: 15px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 10px 26px rgba(124, 58, 237, 0.34);
          transition: transform 0.14s var(--ease-out);
        }
        .lobby-cta-btn:active {
          transform: scale(0.98);
        }
      `}</style>
    </div>
  );
}
