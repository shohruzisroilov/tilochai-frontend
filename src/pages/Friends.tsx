import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  MessageCircle,
  PhoneCall,
  Search,
  Send,
  ShieldOff,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Avatar from '../components/Avatar';
import SkeletonRow from '../components/SkeletonRow';
import useAppStore from '../store/useAppStore';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import { tapHaptic } from '../utils/haptics';
import {
  getBlockedUsers,
  getFriendMessages,
  getFriends,
  removeFriend,
  respondFriendRequest,
  sendFriendCallInvite,
  sendFriendMessage,
  sendFriendRequest,
  unblockUser,
} from '../api/endpoints';

const LEVEL_CODE: Record<number, string> = {
  1: 'A1',
  2: 'A2',
  3: 'B1',
  4: 'B2',
  5: 'C1',
  6: 'C2',
};

const QUICK_STARTERS = ['Free to talk now?', "Let's practice!", 'In 10 mins?'];

function formatMsgTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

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
  } = useAppStore();

  const isContacts = screen === 'contacts';
  const selectedFriendId = screen === 'friend_chat' ? (screenParams?.friendId || null) : null;
  const openChatPage = (friendId: string) => navigate('friend_chat', { friendId });
  const closeChatPage = () => navigate('friends');
  const [tab, setTab] = useState<'friends' | 'requests' | 'calls' | 'blocked'>(
    isContacts ? 'calls' : 'friends'
  );

  useEffect(() => {
    setSearch('');
    if (screen === 'contacts') setTab('calls');
    else if (screen === 'friends') setTab('friends');
  }, [screen]);
  const [loading, setLoading] = useState(true);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [incoming, setIncoming] = useState<RequestItem[]>([]);
  const [outgoing, setOutgoing] = useState<RequestItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<Array<{
    userId: string;
    displayName: string;
    avatarUrl?: string | null;
    level?: number;
    isPremium?: boolean;
    blockedAt: string;
  }>>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Chat state
  const [messages, setMessages] = useState<any[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useTelegramBackButton(() => {
    if (selectedFriendId) {
      closeChatPage();
      return;
    }
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([getFriends(), getBlockedUsers().catch(() => ({ blocked: [] }))])
      .then(([data, blockedData]) => {
        if (cancelled) return;
        setFriends(data?.friends || []);
        setIncoming(data?.incomingRequests || []);
        setOutgoing(data?.outgoingRequests || []);
        setBlockedUsers(blockedData?.blocked || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [friendsRefreshKey]);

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
      setConfirmUnfriend(false);
      return;
    }
    let cancelled = false;
    setChatLoading(true);
    getFriendMessages(selectedFriendId)
      .then((data) => {
        if (cancelled) return;
        setMessages(data?.messages || []);
        setFriends((prev) =>
          prev.map((f) => (f.userId === selectedFriendId ? { ...f, unreadCount: 0 } : f))
        );
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setChatLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFriendId]);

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
        setTab('friends');
      }
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Could not update request');
    } finally {
      setBusyId(null);
    }
  }

  async function handleQuickAdd(partnerId: string, sessionId?: string) {
    tapHaptic('light');
    setBusyId(partnerId);
    try {
      const res = await sendFriendRequest({ partnerId, sessionId });
      bumpFriendsRefresh();
      setAppError(res?.status === 'accepted' ? 'Friend added!' : 'Friend request sent!');
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Could not send request');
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

  async function handleUnblock(blockedUserId: string) {
    tapHaptic();
    setBusyId(`unblock:${blockedUserId}`);
    try {
      await unblockUser(blockedUserId);
      setBlockedUsers((prev) => prev.filter((b) => b.userId !== blockedUserId));
      setAppError('User unblocked');
    } catch {
      setAppError('Could not unblock user');
    } finally {
      setBusyId(null);
    }
  }

  const q = search.trim().toLowerCase();
  const filteredFriends = q
    ? friends.filter((f) => f.displayName.toLowerCase().includes(q))
    : friends;
  const onlineFriends = filteredFriends.filter((f) => f.online);
  const offlineFriends = filteredFriends.filter((f) => !f.online);

  const friendIds = new Set(friends.map((f) => f.userId));
  const friendOrPendingIds = new Set<string>([
    ...friends.map((f) => f.userId),
    ...incoming.map((r) => r.userId),
    ...outgoing.map((r) => r.userId),
  ]);

  const callHistoryGroups: Array<{
    monthLabel: string;
    items: Array<{
      sessionId: string;
      partnerId: string;
      name: string;
      avatarUrl?: string;
      isPremium?: boolean;
      dateLabel: string;
      minutes: number;
      isFriend: boolean;
      isPending: boolean;
    }>;
  }> = [];
  const monthGroupMap = new Map<string, typeof callHistoryGroups[0]['items']>();
  for (const s of recentSessions || []) {
    if (s.kind === 'ai' || !s.partner_id) continue;
    const rawDate = s.ended_at || s.started_at || new Date().toISOString();
    const dt = new Date(rawDate);
    const monthLabel = Number.isNaN(dt.getTime())
      ? 'Recent'
      : dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const dateLabel = Number.isNaN(dt.getTime())
      ? 'Recently'
      : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
        ', ' +
        dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const minutes = Math.max(1, Math.round((s.duration_seconds || 0) / 60));
    const list = monthGroupMap.get(monthLabel) || [];
    list.push({
      sessionId: s.id,
      partnerId: s.partner_id,
      name: s.partner_name || 'Speaking Partner',
      avatarUrl: s.partner_avatar_url,
      isPremium: Boolean(s.partner_is_premium),
      dateLabel,
      minutes,
      isFriend: friendIds.has(s.partner_id),
      isPending: !friendIds.has(s.partner_id) && friendOrPendingIds.has(s.partner_id),
    });
    monthGroupMap.set(monthLabel, list);
  }
  for (const [monthLabel, items] of monthGroupMap.entries()) {
    callHistoryGroups.push({ monthLabel, items });
  }
  const totalCallsCount = callHistoryGroups.reduce((acc, g) => acc + g.items.length, 0);

  // ── FULL-SCREEN FRIEND CHAT ──
  if (activeFriend) {
    return (
      <div className="flex flex-col h-[100dvh] bg-[var(--bg)]">
        <header className="flex items-center justify-between gap-2.5 px-3.5 py-3 bg-[var(--surface)] border-b border-[var(--border)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                tapHaptic('light');
                closeChatPage();
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--surface-2)] text-[var(--text-primary)] shrink-0"
              aria-label="Back to chats"
            >
              <ArrowLeft size={18} />
            </button>

            <div className="relative shrink-0">
              <Avatar
                name={activeFriend.displayName}
                avatarUrl={activeFriend.avatarUrl}
                size={38}
                isPremium={activeFriend.isPremium}
              />
              <span
                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[var(--surface)] ${
                  activeFriend.online ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[var(--text-primary)] truncate">
                {activeFriend.displayName}
              </div>
              <div className="text-[11px] font-medium flex items-center gap-1.5">
                <span className={activeFriend.online ? 'text-emerald-500 font-bold' : 'text-[var(--text-secondary)]'}>
                  {activeFriend.online ? 'Online now' : 'Offline'}
                </span>
                {activeFriend.level ? (
                  <span className="text-[var(--text-tertiary)]">· {LEVEL_CODE[activeFriend.level] || ''}</span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeFriend.online && (
              <button
                type="button"
                disabled={busyId === `call:${activeFriend.userId}`}
                onClick={() => handleCallFriend(activeFriend.userId)}
                className="h-9 px-3.5 rounded-full bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform disabled:opacity-60"
              >
                <PhoneCall size={14} />
                <span>Call</span>
              </button>
            )}
            {confirmUnfriend ? (
              <button
                type="button"
                onClick={handleUnfriend}
                className="h-9 px-3 rounded-full bg-rose-500/15 text-rose-500 text-xs font-bold"
              >
                Remove?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmUnfriend(true)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
                aria-label="Remove friend"
              >
                <UserMinus size={16} />
              </button>
            )}
          </div>
        </header>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5">
          {chatLoading ? (
            <div className="text-center text-xs text-[var(--text-secondary)] py-12">Loading chat...</div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12 px-6 space-y-2">
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Say hello to {activeFriend.displayName}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {activeFriend.online
                  ? 'They are online right now - tap Call anytime or send a quick message.'
                  : 'They are offline right now. Leave a message for your next English session.'}
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const isMine = m.senderId === user?.id;
              return (
                <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-[13.5px] leading-relaxed break-words ${
                      isMine
                        ? 'bg-[var(--primary)] text-white rounded-br-sm'
                        : 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-bl-sm'
                    }`}
                  >
                    <div>{m.body}</div>
                    <div
                      className={`text-[10px] mt-0.5 text-right ${
                        isMine ? 'text-white/70' : 'text-[var(--text-tertiary)]'
                      }`}
                    >
                      {formatMsgTime(m.createdAt)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Quick Starter Chips + Composer */}
        <div className="px-3.5 pt-2 pb-[calc(12px+env(safe-area-inset-bottom,0px))] border-t border-[var(--border)] bg-[var(--surface)] space-y-2 shrink-0">
          {!draft && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {QUICK_STARTERS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSendText(q)}
                  className="shrink-0 px-3 py-1.5 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-[11px] font-bold active:scale-95 transition-transform"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendText();
            }}
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={1000}
              placeholder="Write a message..."
              className="flex-1 h-11 px-4 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="w-11 h-11 rounded-full bg-[var(--primary)] text-white flex items-center justify-center shrink-0 disabled:opacity-40 active:scale-95 transition-transform"
              aria-label="Send message"
            >
              <Send size={17} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── FULL-SCREEN CHATS / FRIENDS PAGE ──
  return (
    <div className="flex flex-col h-full bg-[var(--bg)]">
      {/* Header */}
      <header className="px-4 pt-[calc(14px+env(safe-area-inset-top,0px))] pb-3 bg-[var(--surface)] border-b border-[var(--border)] space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-extrabold text-[var(--text-primary)] leading-tight">
              {isContacts ? 'Contacts' : 'Chats'}
            </h1>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {isContacts ? 'Call history · friends · blocked' : 'Message or call your friends'}
            </p>
          </div>

          {onlineFriends.length > 0 && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 text-[11px] font-extrabold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{onlineFriends.length} online</span>
            </div>
          )}
        </div>

        {/* Segmented Tabs */}
        {isContacts ? (
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setTab('calls')}
              className={`h-10 rounded-xl text-xs font-bold transition-colors ${
                tab === 'calls'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Calls ({totalCallsCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('friends')}
              className={`h-10 rounded-xl text-xs font-bold transition-colors ${
                tab === 'friends'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Friends ({friends.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('blocked')}
              className={`h-10 rounded-xl text-xs font-bold transition-colors ${
                tab === 'blocked'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Blocked
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setTab('friends')}
              className={`h-10 rounded-xl text-xs font-bold transition-colors ${
                tab === 'friends'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Friends ({friends.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('requests')}
              className={`h-10 rounded-xl text-xs font-bold transition-colors inline-flex items-center justify-center gap-1 ${
                tab === 'requests'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <span>Requests</span>
              {incoming.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-white text-[10px] leading-none">
                  {incoming.length}
                </span>
              )}
            </button>
          </div>
        )}
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 pb-[calc(96px+env(safe-area-inset-bottom,0px))] space-y-4">
        {loading ? (
          <div className="space-y-2.5">
            <SkeletonRow avatar={42} />
            <SkeletonRow avatar={42} />
            <SkeletonRow avatar={42} />
          </div>
        ) : tab === 'friends' ? (
          friends.length === 0 ? (
            <div className="text-center py-12 px-6 rounded-3xl bg-[var(--surface)] border border-[var(--border)] space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--primary-subtle)] text-[var(--primary)] flex items-center justify-center mx-auto">
                <Users size={22} />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                  No Friends yet
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Talk with someone 1-on-1 or add partners from the Calls tab to message and call when they are online.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                {totalCallsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setTab('calls')}
                    className="h-10 px-4 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-xs font-bold"
                  >
                    Recent Calls
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('matching')}
                  className="h-10 px-4 rounded-full bg-[var(--primary)] text-white text-xs font-bold"
                >
                  Find Partner
                </button>
              </div>
            </div>
          ) : (
            <>
              {friends.length >= 5 && (
                <div className="relative">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search friends..."
                    className="w-full h-10 pl-9 pr-3.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
                  />
                </div>
              )}

              {/* Online Now Section */}
              {onlineFriends.length > 0 && (
                <section className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
                    Online Now · Ready to Talk
                  </div>
                  <div className="space-y-2">
                    {onlineFriends.map((f) => (
                      <div
                        key={f.userId}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--surface)] border border-emerald-500/35 shadow-sm"
                      >
                        <button
                          type="button"
                          onClick={() => openChatPage(f.userId)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <div className="relative shrink-0">
                            <Avatar
                              name={f.displayName}
                              avatarUrl={f.avatarUrl}
                              size={44}
                              isPremium={f.isPremium}
                            />
                            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-[var(--surface)]" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-extrabold text-[var(--text-primary)] truncate">
                                {f.displayName}
                              </span>
                              {(f.unreadCount || 0) > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-white text-[10px] font-extrabold leading-none">
                                  {f.unreadCount}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] truncate">
                              {f.lastMessage || `Online · ${LEVEL_CODE[f.level || 1] || 'English'}`}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === `call:${f.userId}`}
                            onClick={() => handleCallFriend(f.userId)}
                            className="h-9 px-3.5 rounded-full bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform disabled:opacity-60"
                          >
                            <PhoneCall size={13} />
                            <span>Call</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openChatPage(f.userId)}
                            className="w-9 h-9 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-primary)] flex items-center justify-center"
                            aria-label={`Message ${f.displayName}`}
                          >
                            <MessageCircle size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Offline Section — Message only */}
              {offlineFriends.length > 0 && (
                <section className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Offline ({offlineFriends.length})
                  </div>
                  <div className="space-y-2">
                    {offlineFriends.map((f) => (
                      <div
                        key={f.userId}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)]"
                      >
                        <button
                          type="button"
                          onClick={() => openChatPage(f.userId)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <Avatar
                            name={f.displayName}
                            avatarUrl={f.avatarUrl}
                            size={42}
                            isPremium={f.isPremium}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                                {f.displayName}
                              </span>
                              {(f.unreadCount || 0) > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-white text-[10px] font-extrabold leading-none">
                                  {f.unreadCount}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] truncate">
                              {f.lastMessage || `Offline · ${LEVEL_CODE[f.level || 1] || 'English'}`}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => openChatPage(f.userId)}
                          className="h-9 px-3.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-primary)] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                        >
                          <MessageCircle size={13} />
                          <span>Message</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )
        ) : tab === 'requests' ? (
          <div className="space-y-4">
            {incoming.length === 0 && outgoing.length === 0 ? (
              <div className="text-center py-12 text-xs text-[var(--text-secondary)]">
                No pending friend requests right now.
              </div>
            ) : (
              <>
                {incoming.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Incoming ({incoming.length})
                    </div>
                    {incoming.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar
                            name={req.displayName}
                            avatarUrl={req.avatarUrl}
                            size={40}
                            isPremium={req.isPremium}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {req.displayName}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              {req.level ? `Level ${LEVEL_CODE[req.level] || ''}` : 'Speaking partner'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleRespond(req.id, 'accept')}
                            className="h-9 px-3.5 rounded-full bg-[var(--primary)] text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Check size={14} />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleRespond(req.id, 'decline')}
                            className="w-9 h-9 rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] flex items-center justify-center"
                            aria-label="Decline"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {outgoing.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Sent ({outgoing.length})
                    </div>
                    {outgoing.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={req.displayName} avatarUrl={req.avatarUrl} size={38} />
                          <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                            {req.displayName}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-[var(--text-secondary)] px-2.5 py-1 rounded-full bg-[var(--surface-2)]">
                          Pending
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        ) : tab === 'calls' ? (
          callHistoryGroups.length === 0 ? (
            <div className="text-center py-12 text-xs text-[var(--text-secondary)]">
              No human calls yet. Start a conversation from Lobby!
            </div>
          ) : (
            <div className="space-y-5">
              {callHistoryGroups.map((group) => (
                <div key={group.monthLabel} className="space-y-2">
                  <div className="text-[13px] font-extrabold text-[var(--text-primary)] px-1">
                    {group.monthLabel}
                  </div>
                  <div className="space-y-2">
                    {group.items.map((c) => (
                      <div
                        key={c.sessionId}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar
                            name={c.name}
                            avatarUrl={c.avatarUrl}
                            size={42}
                            isPremium={c.isPremium}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {c.name}
                            </div>
                            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                              {c.dateLabel}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right leading-tight">
                            <div className="text-sm font-extrabold text-[var(--text-primary)]">{c.minutes}</div>
                            <div className="text-[10px] font-semibold text-[var(--text-secondary)]">min</div>
                          </div>
                          {c.isFriend ? (
                            <button
                              type="button"
                              onClick={() => openChatPage(c.partnerId)}
                              className="h-8 px-3 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition-transform"
                            >
                              <MessageCircle size={13} />
                              <span>Chat</span>
                            </button>
                          ) : c.isPending ? (
                            <span className="text-[11px] font-bold text-[var(--text-secondary)] px-2">
                              Pending
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === c.partnerId}
                              onClick={() => handleQuickAdd(c.partnerId, c.sessionId)}
                              className="h-8 px-3 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition-transform"
                            >
                              <UserPlus size={13} />
                              <span>Add</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : blockedUsers.length === 0 ? (
          <div className="text-center py-12 text-xs text-[var(--text-secondary)]">
            No blocked users.
          </div>
        ) : (
          <div className="space-y-2">
            {blockedUsers.map((b) => (
              <div
                key={b.userId}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={b.displayName}
                    avatarUrl={b.avatarUrl || undefined}
                    size={40}
                    isPremium={b.isPremium}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {b.displayName}
                    </div>
                    {b.level && (
                      <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {LEVEL_CODE[b.level] || 'B1'}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyId === `unblock:${b.userId}`}
                  onClick={() => handleUnblock(b.userId)}
                  className="h-9 px-3.5 rounded-full bg-[var(--surface-2)] text-[var(--text-primary)] border border-[var(--border)] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform"
                >
                  <ShieldOff size={14} />
                  <span>Unblock</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
