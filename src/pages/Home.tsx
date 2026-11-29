import { useEffect, useState } from 'react';
import { getMe, getAiStatus, getFriends, sendFriendRequest, getLobby, connectLobbyPartner } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { tapHaptic, selectionHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';
import { ensureMicPermission } from '../hooks/useMatch';
import Avatar from '../components/Avatar';
import {
  Mic,
  ShieldCheck,
  ChevronRight,
  Flame,
  Crown,
  Bot,
  Users,
  PhoneCall,
  RefreshCw,
} from 'lucide-react';

import HomeHeader from '../components/HomeHeader';
import SessionRow from '../components/SessionRow';
import SkeletonRow from '../components/SkeletonRow';
import Modal from '../components/Modal';
import DailyLimitPrompt from '../components/DailyLimitPrompt';

/**
 * Home — Focused speaking hub: primary partner matching, AI practice, daily progress, and recent sessions.
 */
export default function Home() {
  const {
    user,
    stats,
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
    unreadTotal: number;
    pendingCount: number;
  }>({ friends: [], incomingRequests: [], outgoingRequests: [], unreadTotal: 0, pendingCount: 0 });
  const [lobby, setLobby] = useState<{ readyNow: any[]; onlinePartners: any[] }>({
    readyNow: [],
    onlinePartners: [],
  });
  const [lobbyRefreshing, setLobbyRefreshing] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const screen = useAppStore((s) => s.screen);
  const { isPremium, dailyLimit, isUnlimited, availableMinutes: availableMins } = getDailyQuota(user);

  useEffect(() => {
    if (screen !== 'home') return;
    getMe()
      .then((d) => {
        setStats(d.stats);
        setRecentSessions(d.recentSessions);
        if (d.user) setUser(d.user);
      })
      .catch(() => { })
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
        if (res) setLobby({ readyNow: res.readyNow || [], onlinePartners: res.onlinePartners || [] });
      })
      .catch(() => {});
  }, [screen, friendsRefreshKey]);

  async function refreshLobby() {
    tapHaptic('light');
    setLobbyRefreshing(true);
    try {
      const res = await getLobby();
      if (res) setLobby({ readyNow: res.readyNow || [], onlinePartners: res.onlinePartners || [] });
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
        navigate('matching', { roomCode: res.roomCode });
      }
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Partner is no longer available');
      refreshLobby();
    } finally {
      setConnectingId(null);
    }
  }

  const visibleSessions = showAllSessions ? recentSessions : recentSessions.slice(0, 3);

  return (
    <div className="home">
      <HomeHeader
        user={user}
        streak={stats?.streakCount || 0}
        doneToday={stats?.hasPracticedToday || false}
      />

      <div className="home__scroll">
        {/* ── HERO FIND PARTNER CARD (Primary Focus) ── */}
        <section className="hero fade-up">
          <div className="hero__orb hero__orb--1" aria-hidden="true" />
          <div className="hero__orb hero__orb--2" aria-hidden="true" />

          <div className="hero__inner">
            <div className="hero__top-row">
              {isPremium ? (
                <span className="hero__tag hero__tag--premium">
                  <Crown size={12} className="text-amber-400" />
                  <span>Premium • 1-on-1</span>
                </span>
              ) : (
                <span className="hero__tag">
                  <span className="hero__live-dot" />
                  <span>{isUnlimited ? 'Unlimited free • 1-on-1' : `${dailyLimit}m free daily • 1-on-1`}</span>
                </span>
              )}
            </div>

            <div className="hero__content">
              <h1 className="hero__title">
                Talk to a{' '}
                <span className="hero__title-highlight">real partner</span>
              </h1>
              <p className="hero__sub">
                {t('home.ctaSub')}
              </p>
            </div>

            <button
              type="button"
              className="hero__main-btn"
              onClick={() => {
                tapHaptic('heavy');
                if (!isUnlimited && availableMins <= 0) {
                  setLimitModalOpen(true);
                } else {
                  navigate('matching');
                }
              }}
            >
              <div className="hero__mic-icon">
                <Mic size={18} strokeWidth={2.6} />
              </div>
              <span>{t('home.start')}</span>
              <ChevronRight size={17} strokeWidth={2.6} />
            </button>
          </div>
        </section>

        {/* Girls Only Safety Filter (grouped cleanly right below primary CTA) */}
        {isFemale && (
          <button
            type="button"
            className={`row${womenOnly ? ' row--on' : ''} fade-up`}
            onClick={() => { selectionHaptic(); setPartnerPref(womenOnly ? 'any' : 'female'); }}
            aria-pressed={womenOnly}
          >
            <span className={`row__ico${womenOnly ? ' row__ico--primary' : ''}`}>
              <ShieldCheck size={18} />
            </span>
            <span className="row__text">
              <span className="row__title">{t('match.pref.womenOnly')}</span>
              <span className="row__sub">{t('match.pref.womenOnlyHint')}</span>
            </span>
            <span className={`switch${womenOnly ? ' switch--on' : ''}`} />
          </button>
        )}

        {/* ── AI VOICE PARTNER CARD (Only if configured in Admin) ── */}
        {aiEnabled && (
          <button
            type="button"
            className="home__board-card fade-up"
            style={{
              background: 'var(--primary-subtle)',
              borderColor: 'var(--border-strong)',
            }}
            onClick={() => {
              tapHaptic('heavy');
              navigate('ai_talk');
            }}
          >
            <div
              className="home__board-icon"
              style={{
                background: 'var(--grad-primary)',
                color: '#FFFFFF',
                boxShadow: 'var(--primary-shadow)',
              }}
            >
              <Bot size={18} />
            </div>
            <div className="home__board-text">
              <span className="home__board-title">AI Speaking Partner</span>
              <span className="home__board-sub">Instant voice practice available 24/7</span>
            </div>
            <ChevronRight size={18} className="home__board-arrow" />
          </button>
        )}

        {/* ── SPEAKING PROGRESS CARD ── */}
        {homeLoaded && (
          <button
            type="button"
            className="home__progress-card fade-up"
            onClick={() => {
              tapHaptic('light');
              navigate('statistics', { from: 'home' });
            }}
          >
            <div className="home__progress-left">
              <div className="home__progress-icon">
                <Flame size={20} className="text-[#FF9F0A]" />
              </div>
              <div className="home__progress-text">
                <div className="home__progress-title">
                  {stats?.hasPracticedToday ? 'Practiced today!' : 'Daily Practice'}
                </div>
                <div className="home__progress-sub">
                  {(stats?.total_minutes || 0) > 0
                    ? `${stats.total_minutes} mins total • ${stats?.streakCount || 0} day streak`
                    : 'Practice 5 mins today to start your streak'}
                </div>
              </div>
            </div>
            <span className={`home__progress-badge ${stats?.hasPracticedToday ? 'done' : 'todo'}`}>
              <span>{stats?.hasPracticedToday ? 'Done' : 'Today'}</span>
              <ChevronRight size={13} strokeWidth={2.5} />
            </span>
          </button>
        )}

        {/* ── READY TO TALK NOW (Live Lobby Cards) ── */}
        {lobby.readyNow.length > 0 && (
          <section className="space-y-2 fade-up">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Ready to talk now
              </span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {lobby.readyNow.map((p: any) => (
                <div
                  key={p.id}
                  className="shrink-0 w-[136px] rounded-2xl p-3 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-sm)] flex flex-col items-center text-center gap-2"
                >
                  <Avatar name={p.displayName} avatarUrl={p.avatarUrl} size={46} isPremium={p.isPremium} />
                  <div className="w-full min-w-0">
                    <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                      {p.displayName}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[var(--text-secondary)] truncate">
                      {t(`level.${p.level || 1}`)} · {p.talksCount > 0 ? `${p.talksCount} talks` : 'New'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={connectingId === p.id}
                    onClick={() => handleLobbyConnect(p.id)}
                    className="w-full h-8 rounded-xl bg-emerald-500 text-white text-xs font-extrabold active:scale-95 transition-transform disabled:opacity-60"
                  >
                    {connectingId === p.id ? 'Connecting…' : 'Talk now'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── INVITE ONLINE PARTNERS ── */}
        {lobby.onlinePartners.length > 0 && (
          <section className="space-y-2 fade-up">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                Online partners ({lobby.onlinePartners.length})
              </span>
              <button
                type="button"
                onClick={refreshLobby}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--primary)] px-2 py-1 rounded-full bg-[var(--primary-subtle)]"
              >
                <RefreshCw size={11} className={lobbyRefreshing ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>
            <div className="space-y-2">
              {lobby.onlinePartners.slice(0, 4).map((p: any) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-sm)]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <Avatar name={p.displayName} avatarUrl={p.avatarUrl} size={40} isPremium={p.isPremium} />
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--surface)]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
                        <span>{p.displayName}</span>
                        {p.isFriend && (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[9.5px] font-extrabold leading-none">
                            Friend
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {p.positivePct ? `👍 ${p.positivePct}% · ` : ''}
                        {t(`level.${p.level || 1}`)} · {p.talksCount} talks
                        {p.bio ? ` · "${p.bio}"` : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={connectingId === p.id}
                    onClick={() => handleLobbyConnect(p.id)}
                    className="w-9 h-9 rounded-full bg-[var(--primary)] text-white flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition-transform disabled:opacity-60"
                    aria-label={`Call ${p.displayName}`}
                  >
                    <PhoneCall size={15} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── SPEAKING FRIENDS BAR ── */}
        {(() => {
          const onlineFriends = (friendsSummary.friends || []).filter((f: any) => f.online);
          const onlineCount = onlineFriends.length;
          const badgeCount = (friendsSummary.unreadTotal || 0) + (friendsSummary.pendingCount || 0);
          return (
            <button
              type="button"
              onClick={() => { tapHaptic('light'); navigate('friends'); }}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-sm)] active:scale-[0.99] transition-transform fade-up"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  onlineCount > 0 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-[var(--primary-subtle)] text-[var(--primary)]'
                }`}>
                  <Users size={17} />
                </div>
                <div className="text-left min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <span>Speaking Friends</span>
                    {onlineCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-extrabold leading-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {onlineCount} online
                      </span>
                    )}
                    {badgeCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-white text-[10px] font-extrabold leading-none">
                        {badgeCount}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate">
                    {friendsSummary.pendingCount > 0
                      ? `${friendsSummary.pendingCount} new friend request${friendsSummary.pendingCount > 1 ? 's' : ''}`
                      : onlineCount > 0
                      ? `Tap to call ${onlineFriends[0].displayName}${onlineCount > 1 ? ` +${onlineCount - 1}` : ''}`
                      : friendsSummary.friends.length > 0
                      ? `${friendsSummary.friends.length} friend${friendsSummary.friends.length > 1 ? 's' : ''} · message anytime`
                      : 'Add past partners & call when online'}
                  </div>
                </div>
              </div>
              <ChevronRight size={16} className="text-[var(--text-tertiary)] shrink-0" />
            </button>
          );
        })()}

        {/* ── RECENT PRACTICE SECTION ── */}
        <section className="home__section fade-up">
          <div className="home__section-head">
            <span className="home__section-title">{t('home.recent')}</span>
            {recentSessions.length > 3 ? (
              <button
                type="button"
                className="home__see-all-btn"
                onClick={() => { tapHaptic('light'); setShowAllSessions((v) => !v); }}
              >
                <span>{showAllSessions ? t('listings.showLess') : `See all (${recentSessions.length})`}</span>
                <ChevronRight size={14} style={{ transform: showAllSessions ? 'rotate(90deg)' : undefined, transition: 'transform 0.15s' }} />
              </button>
            ) : recentSessions.length > 0 ? (
              <button
                type="button"
                className="home__see-all-btn"
                onClick={() => { tapHaptic('light'); navigate('statistics', { from: 'home' }); }}
              >
                <span>{t('profile.stats')}</span>
                <ChevronRight size={14} />
              </button>
            ) : null}
          </div>

          {!homeLoaded ? (
            <div className="home__sessions">
              <SkeletonRow avatar={38} />
              <SkeletonRow avatar={38} />
            </div>
          ) : recentSessions.length === 0 ? (
            <div className="home__empty">
              <div className="home__empty-ico">
                <Mic size={20} />
              </div>
              <div className="home__empty-title">{t('home.noSessions')}</div>
              <div className="home__empty-sub">{t('home.noSessionsSub')}</div>
            </div>
          ) : (
            <div className="home__sessions">
              {visibleSessions.map((s: any) => {
                const pid = s.partner_id;
                const isFriend = Boolean(pid && friendsSummary.friends.some((f: any) => f.userId === pid));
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
                              navigate('friends', { friendId: pid });
                              return;
                            }
                            if (isPending) {
                              navigate('friends');
                              return;
                            }
                            try {
                              const res = await sendFriendRequest({ partnerId: pid, sessionId: s.id });
                              bumpFriendsRefresh();
                              setAppError(
                                res?.status === 'accepted'
                                  ? 'Speaking Friend added!'
                                  : 'Friend request sent!'
                              );
                            } catch (err: any) {
                              setAppError(err?.response?.data?.error || 'Could not send request');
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

        <div className="home__foot" />
      </div>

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
        /* ── Page Shell ── */
        .home { display: flex; flex-direction: column; height: 100%; overflow: hidden; background: var(--bg); }
        .home__scroll {
          flex: 1; overflow-y: auto;
          padding: 12px 16px calc(90px + env(safe-area-inset-bottom, 0px));
          display: flex; flex-direction: column; gap: 14px;
        }

        /* ── Hero / Find Partner Card ── */
        .hero {
          position: relative; isolation: isolate; overflow: hidden;
          flex-shrink: 0;
          background: linear-gradient(135deg, #3813A8 0%, #200B68 45%, #0B337A 100%);
          border: 1px solid rgba(139, 92, 246, 0.35);
          border-radius: 22px;
          padding: 18px 16px;
          display: flex; flex-direction: column;
          box-shadow: 0 12px 36px rgba(40, 14, 130, 0.45);
          transition: transform 0.18s var(--ease-out);
        }

        .hero__orb {
          position: absolute; z-index: -1; border-radius: 50%; pointer-events: none;
        }
        .hero__orb--1 {
          width: 180px; height: 180px;
          top: -50px; right: -30px;
          background: radial-gradient(circle, rgba(99, 102, 241, 0.35) 0%, transparent 70%);
        }
        .hero__orb--2 {
          width: 140px; height: 140px;
          bottom: -40px; left: 10px;
          background: radial-gradient(circle, rgba(0, 178, 254, 0.25) 0%, transparent 70%);
        }

        .hero__inner { display: flex; flex-direction: column; gap: 14px; }

        .hero__top-row { display: flex; align-items: center; justify-content: space-between; }
        .hero__tag {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 5px 12px;
          border-radius: var(--radius-full);
          background: rgba(0, 0, 0, 0.35);
          border: 1px solid rgba(255, 255, 255, 0.15);
          color: #FFFFFF;
          font-size: 11px; font-weight: 700;
          letter-spacing: 0.02em;
          backdrop-filter: blur(8px);
        }
        .hero__tag--premium {
          background: rgba(245, 158, 11, 0.22);
          border-color: rgba(245, 158, 11, 0.5);
          color: #FDE68A;
        }
        .hero__live-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: #10B981;
          box-shadow: 0 0 8px #10B981;
          animation: livePulse 1.8s ease-in-out infinite;
          flex-shrink: 0;
        }
        @keyframes livePulse {
          0%,100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.7; }
        }

        .hero__content { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
        .hero__title {
          font-family: var(--font-display);
          font-size: 25px; font-weight: 800;
          color: #FFFFFF; letter-spacing: -0.025em;
          line-height: 1.15;
        }
        .hero__title-highlight {
          background: linear-gradient(90deg, #FFFFFF 0%, #38BDF8 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .hero__sub {
          font-size: 13px; line-height: 1.45;
          color: rgba(255, 255, 255, 0.85);
          max-width: 300px;
        }

        /* Hero Main CTA Button */
        .hero__main-btn {
          display: flex; align-items: center; justify-content: center; gap: 10px;
          min-height: 50px; width: 100%;
          background: #FFFFFF; color: #350CA8;
          border-radius: var(--radius-full); border: none;
          font-size: 15px; font-weight: 800;
          letter-spacing: -0.01em;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
          cursor: pointer;
          transition: transform 0.15s var(--ease-out);
        }
        .hero__main-btn:active { transform: scale(0.97); }
        .hero__mic-icon {
          display: flex; align-items: center; justify-content: center;
          color: #350CA8;
        }

        /* ── Progress Card ── */
        .home__progress-card {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 16px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 18px;
          box-shadow: var(--shadow-sm);
          width: 100%; text-align: left; cursor: pointer;
          transition: transform 0.15s var(--ease-out);
        }
        .home__progress-card:active { transform: scale(0.99); background: var(--surface-2); }
        .home__progress-left {
          display: flex; align-items: center; gap: 12px; min-width: 0;
        }
        .home__progress-icon {
          width: 38px; height: 38px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          background: rgba(245, 158, 11, 0.16);
          border: 1px solid rgba(245, 158, 11, 0.3);
          flex-shrink: 0;
        }
        .home__progress-text {
          display: flex; flex-direction: column; gap: 1px; min-width: 0;
        }
        .home__progress-title {
          font-size: 14px; font-weight: 700; color: var(--text-primary);
        }
        .home__progress-sub {
          font-size: 12px; color: var(--text-secondary);
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .home__progress-badge {
          display: inline-flex; align-items: center; gap: 4px;
          font-size: 12px; font-weight: 700;
          padding: 4px 12px; border-radius: var(--radius-full);
          flex-shrink: 0;
        }
        .home__progress-badge.done {
          background: rgba(16, 185, 129, 0.16);
          border: 1px solid rgba(16, 185, 129, 0.35);
          color: #10B981;
        }
        .home__progress-badge.todo {
          background: var(--primary-subtle);
          border: 1px solid var(--border-strong);
          color: var(--primary);
        }

        /* ── Listings Board Card ── */
        .home__board-card {
          display: flex; align-items: center; gap: 12px;
          padding: 14px 16px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 18px;
          box-shadow: var(--shadow-sm);
          width: 100%; text-align: left; cursor: pointer;
          transition: transform 0.15s var(--ease-out);
        }
        .home__board-card:active { transform: scale(0.99); background: var(--surface-2); }
        .home__board-icon {
          width: 38px; height: 38px; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          background: linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%);
          border: 1px solid rgba(139, 92, 246, 0.35);
          color: #FFFFFF; flex-shrink: 0;
        }
        .home__board-text {
          flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0;
        }
        .home__board-title {
          font-size: 14px; font-weight: 700; color: var(--text-primary);
        }
        .home__board-sub {
          font-size: 12px; color: var(--text-secondary);
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .home__board-arrow { color: var(--text-tertiary); flex-shrink: 0; }

        /* ── Recent Practice Section ── */
        .home__section { display: flex; flex-direction: column; gap: 10px; flex-shrink: 0; }
        .home__section-head { display: flex; align-items: center; justify-content: space-between; }
        .home__section-title { font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .home__see-all-btn {
          display: inline-flex; align-items: center; gap: 4px;
          font-size: 12px; font-weight: 600; color: var(--primary);
          cursor: pointer;
        }
        .home__sessions { display: flex; flex-direction: column; gap: 8px; }

        /* ── Safety Row Switch ── */
        .row {
          display: flex; align-items: center; gap: 12px;
          padding: 12px 14px;
          background: var(--surface); border: 1px solid var(--border);
          border-radius: 16px; width: 100%; text-align: left;
        }
        .row--on { border-color: rgba(124, 58, 237, 0.6); }
        .row__ico {
          width: 32px; height: 32px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          background: var(--primary-subtle); color: var(--primary);
        }
        .row__ico--primary { background: rgba(16, 185, 129, 0.20); color: #10B981; }
        .row__text { flex: 1; display: flex; flex-direction: column; gap: 1px; min-width: 0; }
        .row__title { font-size: 13px; font-weight: 700; color: var(--text-primary); }
        .row__sub { font-size: 11px; color: var(--text-secondary); }
        .switch {
          flex-shrink: 0; width: 40px; height: 24px; border-radius: var(--radius-full);
          background: var(--surface-2); border: 1px solid var(--border);
          position: relative; transition: all var(--t);
        }
        .switch::after {
          content: ''; position: absolute; top: 2px; left: 2px;
          width: 18px; height: 18px; border-radius: 50%;
          background: #64748B;
          transition: transform var(--t), background var(--t);
        }
        .switch--on { background: #7C3AED; border-color: #7C3AED; }
        .switch--on::after { transform: translateX(16px); background: #FFFFFF; }

        /* ── Empty State ── */
        .home__empty {
          display: flex; flex-direction: column; align-items: center; gap: 6px;
          padding: 28px 20px; text-align: center;
          background: var(--surface); border: 1px solid var(--border);
          border-radius: 18px; box-shadow: var(--shadow-sm);
        }
        .home__empty-ico {
          width: 48px; height: 48px; border-radius: 50%;
          background: var(--primary-subtle); color: var(--primary);
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 4px;
          flex-shrink: 0;
          line-height: 0;
        }
        .home__empty-ico svg {
          display: block;
          margin: auto;
        }
        .home__empty-title { font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .home__empty-sub { font-size: 12px; color: var(--text-secondary); max-width: 260px; }

        .home__foot { height: 12px; flex-shrink: 0; }
      `}</style>
    </div>
  );
}
