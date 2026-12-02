import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  MessageCircle,
  PhoneCall,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import Avatar from '../components/Avatar';
import FriendChatView from '../components/FriendChatView';
import SkeletonRow from '../components/SkeletonRow';
import { useShallow } from 'zustand/react/shallow';
import useAppStore from '../store/useAppStore';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import { tapHaptic } from '../utils/haptics';
import { LEVEL_CODES as LEVEL_CODE } from '../lib/utils';
import {
  getFriendMessages,
  getFriends,
  respondFriendRequest,
  sendFriendCallInvite,
  sendFriendMessage,
  removeFriend,
} from '../api/endpoints';

interface FriendItem {
  friendshipId: string;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  level?: number;
  isPremium?: boolean;
  online?: boolean;
  unreadCount?: number;
  lastMessage?: string | null;
  lastSeen?: string | null;
  lastMessageAt?: string;
}

interface RequestItem {
  id: string;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  level?: number;
  isPremium?: boolean;
}

// "today" / "yesterday" / "on Nov 28"
function relativeDay(iso?: string | null): string {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return 'recently';
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'today';
  if (d.toDateString() === yesterday.toDateString()) return 'yesterday';
  return `on ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

// "Last seen 5m ago" / "2h ago" / "3d ago" for offline friends (backend lastSeen).
function lastSeenLabel(iso?: string | null): string {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return 'Offline';
  const mins = Math.max(1, Math.round((Date.now() - d.getTime()) / 60000));
  if (mins < 60) return `Last seen ${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `Last seen ${hours}h ago`;
  return `Last seen ${Math.round(hours / 24)}d ago`;
}

export default function Friends() {
  const {
    screen,
    screenParams,
    friendsRefreshKey,
    bumpFriendsRefresh,
    recentSessions,
    user,
    navigate,
    setAppError,
  } = useAppStore(
    useShallow((s) => ({
      screen: s.screen,
      screenParams: s.screenParams,
      friendsRefreshKey: s.friendsRefreshKey,
      bumpFriendsRefresh: s.bumpFriendsRefresh,
      recentSessions: s.recentSessions,
      user: s.user,
      navigate: s.navigate,
      setAppError: s.setAppError,
    }))
  );

  const selectedFriendId = screen === 'friend_chat' ? (screenParams?.friendId || null) : null;
  const openChatPage = (friendId: string) => navigate('friend_chat', { friendId });
  const closeChatPage = () => navigate('friends');
  // Mockup 6._friends_chat: tablar yo'q — qidiruv, kelgan so'rovlar va do'stlar ro'yxati bitta sahifada.
  // Bloklanganlar Sozlamalar ekraniga ko'chdi (mockup 9._settings).
  useEffect(() => { setSearch(''); }, [screen]);
  const [loading, setLoading] = useState(true);
  const [friendsError, setFriendsError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [incoming, setIncoming] = useState<RequestItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Chat state
  const [messages, setMessages] = useState<any[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatRetryKey, setChatRetryKey] = useState(0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useTelegramBackButton(() => closeChatPage(), Boolean(selectedFriendId));

  useEffect(() => {
    let cancelled = false;
    setFriendsError(null);
    getFriends()
      .then((data) => {
        if (cancelled) return;
        setFriends(data?.friends || []);
        setIncoming(data?.incomingRequests || []);
      })
      .catch(() => {
        if (!cancelled) setFriendsError('Could not load friends. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [friendsRefreshKey, retryKey]);

  // Live online/offline presence updates over Socket.IO
  useEffect(() => {
    const onPresence = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.userId) return;
      setFriends((prev) =>
        prev.map((f) => (f.userId === detail.userId ? { ...f, online: Boolean(detail.online) } : f))
      );
    };
    window.addEventListener('tiloch:friend_presence', onPresence);
    return () => window.removeEventListener('tiloch:friend_presence', onPresence);
  }, []);

  const activeFriend = friends.find((f) => f.userId === selectedFriendId) || null;

  useEffect(() => {
    if (!selectedFriendId) {
      setMessages([]);
      setChatError(null);
      setConfirmUnfriend(false);
      return;
    }
    let cancelled = false;
    setChatLoading(true);
    setChatError(null);
    getFriendMessages(selectedFriendId)
      .then((data) => {
        if (cancelled) return;
        setMessages(data?.messages || []);
        setFriends((prev) =>
          prev.map((f) => (f.userId === selectedFriendId ? { ...f, unreadCount: 0 } : f))
        );
      })
      .catch(() => {
        if (!cancelled) setChatError('Could not load messages. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setChatLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFriendId, chatRetryKey]);

  useEffect(() => {
    if (!selectedFriendId) return;
    const onIncoming = (e: Event) => {
      const msg = (e as CustomEvent).detail;
      if (!msg || msg.senderId !== selectedFriendId) return;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    };
    window.addEventListener('tiloch:friend_message', onIncoming);
    return () => window.removeEventListener('tiloch:friend_message', onIncoming);
  }, [selectedFriendId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, selectedFriendId]);

  async function handleRespond(reqId: string, action: 'accept' | 'decline') {
    tapHaptic('light');
    setBusyId(reqId);
    try {
      await respondFriendRequest(reqId, action);
      bumpFriendsRefresh();
      if (action === 'accept') {
        setAppError('Added to Friends!');
      }
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Could not update request');
    } finally {
      setBusyId(null);
    }
  }


  async function handleCallFriend(friendUserId: string) {
    tapHaptic('medium');
    setBusyId(`call:${friendUserId}`);
    try {
      const data = await sendFriendCallInvite(friendUserId);
      if (data?.roomCode) {
        navigate('matching', { roomCode: data.roomCode });
      }
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Friend is offline right now');
      bumpFriendsRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnfriend() {
    if (!selectedFriendId) return;
    setBusyId(`unfriend:${selectedFriendId}`);
    try {
      await removeFriend(selectedFriendId);
      closeChatPage();
      bumpFriendsRefresh();
      setAppError('Removed from Friends');
    } catch {
      setAppError('Could not remove friend');
    } finally {
      setBusyId(null);
      setConfirmUnfriend(false);
    }
  }

  async function handleSendText(textToSend?: string) {
    if (!selectedFriendId || sending) return;
    const body = (textToSend ?? draft).trim();
    if (!body) return;
    setSending(true);
    if (!textToSend) setDraft('');
    try {
      const data = await sendFriendMessage(selectedFriendId, body);
      if (data?.message) {
        setMessages((prev) => [...prev, data.message]);
        bumpFriendsRefresh();
      }
    } catch (err: any) {
      if (!textToSend) setDraft(body);
      setAppError(err?.response?.data?.error || 'Message failed to send');
    } finally {
      setSending(false);
    }
  }


  const q = search.trim().toLowerCase();
  const filteredFriends = q
    ? friends.filter((f) => f.displayName.toLowerCase().includes(q))
    : friends;
  // Online first (they can be called right now), then everyone else.
  const sortedFriends = [...filteredFriends].sort((a, b) => Number(Boolean(b.online)) - Number(Boolean(a.online)));
  const onlineCount = friends.filter((f) => f.online).length;

  // "Talked yesterday · 11m" under a friend request: the last ended talk with that person
  // (from /me recentSessions, newest first) — design-reference/6._friends_chat.
  const talkedLabel = (partnerId: string): string | null => {
    const s = (recentSessions || []).find((x: any) => x.partner_id === partnerId);
    if (!s) return null;
    const mins = Math.max(1, Math.round((s.duration_seconds || 0) / 60));
    return `Talked ${relativeDay(s.ended_at || s.started_at)} · ${mins}m`;
  };

  const retryFriends = () => {
    tapHaptic('light');
    setLoading(true);
    setFriendsError(null);
    setRetryKey((k) => k + 1);
  };

  // ── FULL-SCREEN FRIEND CHAT (including loading / error / not-found fallback) ──
  if (selectedFriendId && !activeFriend) {
    return (
      <div className="fixed top-[var(--visual-top,0px)] left-0 right-0 h-[var(--visual-vh,100dvh)] w-full max-w-[680px] mx-auto flex flex-col overflow-hidden bg-bg">
        <header className="app-bar gap-3 px-3 bg-bg">
          <button
            type="button"
            onClick={() => {
              tapHaptic('light');
              closeChatPage();
            }}
            className="w-11 h-11 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content shrink-0"
            aria-label="Back to friends"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h1 className="text-lg font-semibold text-content truncate">{'Chat'}</h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-4">
          {loading ? (
            <div className="w-full max-w-sm space-y-2.5">
              <SkeletonRow avatar={44} />
              <SkeletonRow avatar={44} />
            </div>
          ) : friendsError ? (
            <div className="w-full max-w-sm p-4 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text flex flex-col items-center gap-3">
              <span>{friendsError}</span>
              <button type="button" onClick={retryFriends} className="chip">
                <RotateCcw size={16} aria-hidden="true" />
                <span>{'Retry'}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <p className="text-base font-semibold text-content">{'Friend not found'}</p>
              <p className="text-sm text-content-secondary">
                {'This friend may have been removed or is no longer available.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  tapHaptic('light');
                  closeChatPage();
                }}
                className="min-h-[44px] px-5 rounded-full bg-surface-2 border border-border text-content text-sm font-semibold"
              >
                {'Back to friends'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeFriend) {
    if (chatError && !chatLoading && messages.length === 0) {
      return (
        <div className="fixed top-[var(--visual-top,0px)] left-0 right-0 h-[var(--visual-vh,100dvh)] w-full max-w-[680px] mx-auto flex flex-col overflow-hidden bg-bg">
          <header className="app-bar gap-3 px-3 bg-bg">
            <button
              type="button"
              onClick={() => {
                tapHaptic('light');
                closeChatPage();
              }}
              className="w-11 h-11 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content shrink-0"
              aria-label="Back to chats"
            >
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <h1 className="text-lg font-semibold text-content truncate">{activeFriend.displayName}</h1>
          </header>
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
            <div className="w-full max-w-sm p-4 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text flex flex-col items-center gap-3">
              <span>{chatError}</span>
              <button
                type="button"
                onClick={() => {
                  tapHaptic('light');
                  setChatRetryKey((k) => k + 1);
                }}
                className="chip"
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>{'Retry'}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <>
        <FriendChatView
          activeFriend={activeFriend}
          currentUserId={user?.id}
          messages={messages}
          chatLoading={chatLoading}
          draft={draft}
          setDraft={setDraft}
          sending={sending}
          busyId={busyId}
          scrollRef={scrollRef}
          onClose={closeChatPage}
          onCall={handleCallFriend}
          confirmUnfriend={confirmUnfriend}
          setConfirmUnfriend={setConfirmUnfriend}
          onUnfriend={handleUnfriend}
          onSend={handleSendText}
        />
        {chatError && (
          <div className="fixed top-[calc(72px+var(--safe-top))] left-3 right-3 z-50 max-w-[656px] mx-auto p-3 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text flex items-center justify-between gap-3">
            <span className="truncate">{chatError}</span>
            <button
              type="button"
              onClick={() => {
                tapHaptic('light');
                setChatRetryKey((k) => k + 1);
              }}
              className="chip shrink-0"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>{'Retry'}</span>
            </button>
          </div>
        )}
      </>
    );
  }

  // Name + level tag (premium friends get the gold VIP tag instead, as in the mockup).
  const nameLine = (name: string, level?: number, isPremium?: boolean, unread?: number) => (
    <div className="flex items-center gap-1.5 min-w-0">
      <span className="text-base font-semibold text-content truncate">{name}</span>
      {isPremium ? (
        <span className="px-1.5 py-0.5 rounded-sm bg-vip-soft text-vip text-2xs font-bold leading-none shrink-0">VIP</span>
      ) : level && LEVEL_CODE[level] ? (
        <span className="px-1.5 py-0.5 rounded-sm bg-surface-2 text-accent-cyan text-2xs font-bold leading-none shrink-0">{LEVEL_CODE[level]}</span>
      ) : null}
      {(unread || 0) > 0 && (
        <span className="px-1.5 py-0.5 rounded-full bg-brand text-on-brand text-2xs font-bold leading-none shrink-0">{unread}</span>
      )}
    </div>
  );

  // ── FRIENDS PAGE — mockup 6._friends_chat: title + online count, search,
  //    "Friend requests (N)", "Your speaking partners". ──
  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-bg">
      <header className="px-3 sm:px-4 pt-[calc(16px+var(--safe-top))] pb-2.5 bg-bg shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-content leading-tight tracking-tight">{'Friends'}</h1>
          {onlineCount > 0 && (
            <span className="px-3 py-1 rounded-full bg-surface-2 border border-border text-success text-xs font-semibold tabular-nums shrink-0">
              {onlineCount} {'online'}
            </span>
          )}
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-3 pt-1 pb-[calc(96px+var(--safe-bottom))] flex flex-col gap-5">
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-content-secondary pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={"Search friends..."}
            aria-label={"Search friends"}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="input-base !min-h-[44px] !py-0 !pl-10 !pr-10 !rounded-full !bg-surface"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full inline-flex items-center justify-center text-content-secondary"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-2.5">
            <SkeletonRow avatar={44} />
            <SkeletonRow avatar={44} />
            <SkeletonRow avatar={44} />
          </div>
        ) : friendsError && friends.length === 0 && incoming.length === 0 ? (
          <div className="p-4 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text text-center flex flex-col items-center gap-3">
            <span>{friendsError}</span>
            <button type="button" onClick={retryFriends} className="chip">
              <RotateCcw size={16} aria-hidden="true" />
              <span>{'Retry'}</span>
            </button>
          </div>
        ) : (
          <>
            {friendsError && (
              <div className="p-3 rounded-2xl bg-danger-soft border border-danger-border text-sm text-danger-text flex items-center justify-between gap-3">
                <span className="truncate">{friendsError}</span>
                <button type="button" onClick={retryFriends} className="chip shrink-0">
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{'Retry'}</span>
                </button>
              </div>
            )}
            {incoming.length > 0 && (
              <section className="flex flex-col gap-2">
                <h2 className="eyebrow">{`Friend requests (${incoming.length})`}</h2>
                {incoming.map((req) => (
                  <article
                    key={req.id}
                    className="flex items-center justify-between gap-2.5 p-3 rounded-lg bg-surface border border-border"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={req.displayName} avatarUrl={req.avatarUrl} size={44} isPremium={req.isPremium} />
                      <div className="flex flex-col min-w-0">
                        {nameLine(req.displayName, req.level, req.isPremium)}
                        {talkedLabel(req.userId) && (
                          <span className="text-sm text-content-secondary truncate">{talkedLabel(req.userId)}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleRespond(req.id, 'decline')}
                        className="w-10 h-10 rounded-full bg-surface-2 border border-border inline-flex items-center justify-center text-content-secondary active:scale-95 transition-transform disabled:opacity-45"
                        aria-label={`Decline ${req.displayName}`}
                      >
                        <X size={18} />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleRespond(req.id, 'accept')}
                        className="w-10 h-10 rounded-full bg-success-strong text-on-brand inline-flex items-center justify-center active:scale-95 transition-transform disabled:opacity-45"
                        aria-label={`Accept ${req.displayName}`}
                      >
                        <Check size={18} />
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}

            <section className="flex flex-col gap-2">
              <h2 className="eyebrow">{'Your speaking partners'}</h2>
              {friends.length === 0 ? (
                <div className="empty-state py-8">
                  <div className="empty-state__icon">
                    <Users size={24} />
                  </div>
                  <p className="empty-state__text">
                    {"Liked a partner? Add them as a friend after the call. Then you can talk again anytime."}
                  </p>
                </div>
              ) : sortedFriends.length === 0 ? (
                <p className="text-sm text-content-secondary px-1 py-4 text-center">{'No friends found.'}</p>
              ) : (
                sortedFriends.map((f) => (
                  <article
                    key={f.userId}
                    className="flex items-center justify-between gap-2.5 p-3 rounded-lg bg-surface border border-border"
                  >
                    <button
                      type="button"
                      onClick={() => openChatPage(f.userId)}
                      className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 text-left"
                    >
                      <div className={`relative shrink-0 ${f.online ? '' : 'opacity-80'}`}>
                        <Avatar name={f.displayName} avatarUrl={f.avatarUrl} size={46} isPremium={f.isPremium} />
                        {f.online && (
                          <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-success border-2 border-surface" />
                        )}
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        {nameLine(f.displayName, f.level, f.isPremium, f.unreadCount)}
                        <span className="text-sm text-content-secondary truncate">
                          {f.lastMessage || (f.online ? 'Online' : lastSeenLabel(f.lastSeen))}
                        </span>
                      </div>
                    </button>
                    {f.online ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openChatPage(f.userId)}
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface-2 border border-border inline-flex items-center justify-center text-content active:scale-[0.97] transition-transform"
                          aria-label={`Message ${f.displayName}`}
                        >
                          <MessageCircle size={18} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `call:${f.userId}`}
                          onClick={() => handleCallFriend(f.userId)}
                          className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 rounded-full bg-success-strong text-on-brand text-sm font-semibold inline-flex items-center gap-1 shrink-0 active:scale-[0.97] transition-transform disabled:opacity-45"
                          aria-label={`Call ${f.displayName}`}
                        >
                          <PhoneCall size={16} aria-hidden="true" />
                          <span>{'Call'}</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openChatPage(f.userId)}
                        className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 rounded-full bg-surface-2 border border-border text-content text-sm font-semibold shrink-0 active:scale-[0.97] transition-transform"
                        aria-label={`Message ${f.displayName}`}
                      >
                        {'Chat'}
                      </button>
                    )}
                  </article>
                ))
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
