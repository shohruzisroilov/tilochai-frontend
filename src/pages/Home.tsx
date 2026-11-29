import { useEffect, useState } from 'react';
import {
  getMe,
  getAiStatus,
  getFriends,
  sendFriendRequest,
  getLobby,
  connectLobbyPartner,
} from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';
import { ensureMicPermission } from '../hooks/useMatch';
import {
  ShieldCheck,
  ChevronRight,
  Bot,
  PhoneCall,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';

import HomeHeader from '../components/HomeHeader';
import Avatar from '../components/Avatar';
import SessionRow from '../components/SessionRow';
import SkeletonRow from '../components/SkeletonRow';
import Modal from '../components/Modal';
import DailyLimitPrompt from '../components/DailyLimitPrompt';

/**
 * Home (Lobby) — SpeakPal-inspired live lobby:
 * 1) "Ready to talk now" horizontal cards (1-tap instant pair)
 * 2) "Invite online partners" list with Refresh & circular Call buttons
 * 3) Sticky bottom "Find a perfect partner" primary CTA
 */
export default function Home() {
  const {
    user,
    recentSessions,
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
    friendsRefreshKey,
    bumpFriendsRefresh,
    setAppError,
  } = useAppStore();
  const t = useT();

  const isFemale = user?.gender === 'female';
  const womenOnly = isFemale && partnerPref === 'female';
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [showAllSessions, setShowAllSessions] = useState(false);
  const [friendsSummary, setFriendsSummary] = useState<{
    friends: any[];
    incomingRequests: any[];
    outgoingRequests: any[];
  }>({ friends: [], incomingRequests: [], outgoingRequests: [] });
  const [lobby, setLobby] = useState<{ readyNow: any[]; onlinePartners: any[] }>({
    readyNow: [],
    onlinePartners: [],
  });
  const [lobbyRefreshing, setLobbyRefreshing] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);

  const screen = useAppStore((s) => s.screen);
  const stats = useAppStore((s) => s.stats);
  const { dailyLimit, isUnlimited, availableMinutes: availableMins } = getDailyQuota(user);

  useEffect(() => {
    if (screen !== 'home') return;
    getMe()
      .then((d) => {
        setStats(d.stats);
        setRecentSessions(d.recentSessions);
        if (d.user) setUser(d.user);
      })
      .catch(() => {})
      .finally(() => setHomeLoaded(true));

    getAiStatus()
      .then((res: any) => setAiEnabled(Boolean(res?.enabled)))
      .catch(() => setAiEnabled(false));
  }, [screen]);

  useEffect(() => {
    if (screen !== 'home') return;
    getFriends()
      .then((res) => {
        if (res) setFriendsSummary(res);
      })
      .catch(() => {});
    getLobby()
      .then((res) => {
        if (res) {
          setLobby({
            readyNow: res.readyNow || [],
            onlinePartners: res.onlinePartners || [],
          });
        }
      })
      .catch(() => {});
  }, [screen, friendsRefreshKey]);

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
    } catch {} finally {
      setLobbyRefreshing(false);
    }
  }

  async function handleLobbyConnect(partnerId: string) {
    tapHaptic('medium');
    if (!isUnlimited && availableMins <= 0) {
      setLimitModalOpen(true);
      return;
    }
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

  const visibleSessions = showAllSessions ? recentSessions : recentSessions.slice(0, 3);

  return (
    <div className="lobby-page">
      <HomeHeader
        user={user}
        streak={stats?.streakCount || 0}
        doneToday={stats?.hasPracticedToday || false}
      />

      <div className="lobby-scroll">
        {/* Compact Quick Pills (Women-only & AI Partner) */}
        {(isFemale || aiEnabled) && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {isFemale && (
              <button
                type="button"
                onClick={() => {
                  selectionHaptic();
                  setPartnerPref(womenOnly ? 'any' : 'female');
                }}
                aria-pressed={womenOnly}
                className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition-colors ${
                  womenOnly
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
                <span>Practice with AI</span>
              </button>
            )}
          </div>
        )}

        {/* ── READY TO TALK NOW ── */}
        {lobby.readyNow.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="text-[15px] font-extrabold text-[var(--text-primary)] tracking-tight">
              Ready to talk now
            </h2>
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {lobby.readyNow.map((p: any) => (
                <div
                  key={p.id}
                  className="shrink-0 w-[132px] rounded-2xl p-3 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-sm)] flex flex-col items-center text-center gap-2"
                >
                  <Avatar
                    name={p.displayName}
                    avatarUrl={p.avatarUrl}
                    size={50}
                    isPremium={p.isPremium}
                  />
                  <div className="w-full min-w-0 space-y-1">
                    <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                      {p.displayName}
                    </div>
                    <div className="flex items-center justify-center gap-1 text-[10.5px] font-bold text-[var(--text-secondary)]">
                      {p.talksCount === 0 ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[9.5px] font-extrabold leading-none">
                          NEW
                        </span>
                      ) : p.positivePct ? (
                        <span>👍 {p.positivePct}%</span>
                      ) : null}
                      <span>· {t(`level.${p.level || 1}`)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={connectingId === p.id}
                    onClick={() => handleLobbyConnect(p.id)}
                    className="w-full h-8 rounded-xl bg-emerald-500 text-white text-xs font-extrabold active:scale-95 transition-transform disabled:opacity-60"
                  >
                    Talk now
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── INVITE ONLINE PARTNERS ── */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-extrabold text-[var(--text-primary)] tracking-tight">
              Invite online partners
            </h2>
            <button
              type="button"
              onClick={refreshLobby}
              className="h-8 px-3 rounded-xl bg-[var(--primary)] text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              <RefreshCw size={13} className={lobbyRefreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          {lobby.onlinePartners.length === 0 ? (
            <div className="rounded-2xl p-5 bg-[var(--surface)] border border-[var(--border)] text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)] flex items-center justify-center mx-auto">
                <Users size={18} />
              </div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                No partners idle right now
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Tap <b>Find a perfect partner</b> below to match with someone automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {lobby.onlinePartners.map((p: any) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-sm)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <Avatar
                        name={p.displayName}
                        avatarUrl={p.avatarUrl}
                        size={44}
                        isPremium={p.isPremium}
                      />
                      <span className="text-[10px] font-bold text-emerald-500 leading-none">
                        • online
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[var(--text-primary)] truncate flex items-center gap-1.5">
                        <span>{p.displayName}</span>
                        {p.isFriend && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[9.5px] font-extrabold leading-none">
                            Friend
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                        {p.positivePct ? `👍 ${p.positivePct}% · ` : ''}
                        {p.gender ? `${p.gender === 'female' ? 'Female' : 'Male'} · ` : ''}
                        {t(`level.${p.level || 1}`)} · {p.talksCount} talks
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={connectingId === p.id}
                    onClick={() => handleLobbyConnect(p.id)}
                    className="flex flex-col items-center gap-1 shrink-0 active:scale-95 transition-transform disabled:opacity-55"
                    aria-label={`Call ${p.displayName}`}
                  >
                    <span className="w-10 h-10 rounded-full bg-[var(--primary)] text-white flex items-center justify-center shadow-sm">
                      <PhoneCall size={17} />
                    </span>
                    <span className="text-[9.5px] font-extrabold text-[var(--text-secondary)] tracking-wider">
                      CALL
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── RECENT PRACTICE ── */}
        {(recentSessions.length > 0 || !homeLoaded) && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                {t('home.recent')}
              </span>
              {recentSessions.length > 3 && (
                <button
                  type="button"
                  onClick={() => {
                    tapHaptic('light');
                    setShowAllSessions((v) => !v);
                  }}
                  className="text-xs font-bold text-[var(--primary)] inline-flex items-center gap-0.5"
                >
                  <span>
                    {showAllSessions
                      ? t('listings.showLess')
                      : `See all (${recentSessions.length})`}
                  </span>
                  <ChevronRight
                    size={13}
                    style={{
                      transform: showAllSessions ? 'rotate(90deg)' : undefined,
                      transition: 'transform 0.15s',
                    }}
                  />
                </button>
              )}
            </div>

            {!homeLoaded ? (
              <div className="space-y-2">
                <SkeletonRow avatar={38} />
                <SkeletonRow avatar={38} />
              </div>
            ) : (
              <div className="space-y-2">
                {visibleSessions.map((s: any) => {
                  const pid = s.partner_id;
                  const isFriend = Boolean(
                    pid && friendsSummary.friends.some((f: any) => f.userId === pid)
                  );
                  const isPending = Boolean(
                    pid &&
                      (friendsSummary.outgoingRequests.some((r: any) => r.userId === pid) ||
                        friendsSummary.incomingRequests.some((r: any) => r.userId === pid))
                  );
                  const friendState = isFriend ? 'friend' : isPending ? 'pending' : 'none';
                  return (
                    <SessionRow
                      key={s.id}
                      session={s}
                      friendState={friendState}
                      onFriendAction={
                        pid
                          ? async () => {
                              tapHaptic('light');
                              if (isFriend) {
                                navigate('friend_chat', { friendId: pid });
                                return;
                              }
                              if (isPending) {
                                navigate('friends');
                                return;
                              }
                              try {
                                const res = await sendFriendRequest({
                                  partnerId: pid,
                                  sessionId: s.id,
                                });
                                bumpFriendsRefresh();
                                setAppError(
                                  res?.status === 'accepted'
                                    ? 'Friend added!'
                                    : 'Friend request sent!'
                                );
                              } catch (err: any) {
                                setAppError(
                                  err?.response?.data?.error || 'Could not send request'
                                );
                              }
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ── COMPACT AI PRACTICE CARD (when enabled) ── */}
        {aiEnabled && (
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
            className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] active:scale-[0.99] transition-transform text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] flex items-center justify-center shrink-0">
                <Bot size={18} />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                  Practice with AI
                </div>
                <div className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                  Start an instant voice session anytime
                </div>
              </div>
            </div>
            <ChevronRight size={16} className="text-[var(--text-secondary)] shrink-0" />
          </button>
        )}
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
          <span>Find a perfect partner</span>
        </button>
      </div>

      {/* ── CONNECTING MODAL ── */}
      <Modal
        isOpen={Boolean(connectingId)}
        dismissible={false}
        label="Connecting"
        className="w-full max-w-xs mx-4 rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-6 text-center shadow-2xl space-y-2.5"
      >
        <h3 className="text-lg font-extrabold text-[var(--text-primary)]">Connecting</h3>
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
