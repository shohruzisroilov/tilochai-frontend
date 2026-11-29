import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  MessageCircle,
  PhoneCall,
  Send,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Modal from './Modal';
import Avatar from './Avatar';
import useAppStore from '../store/useAppStore';
import {
  getFriendMessages,
  getFriends,
  removeFriend,
  respondFriendRequest,
  sendFriendCallInvite,
  sendFriendMessage,
  sendFriendRequest,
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
}

interface RequestItem {
  id: string;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  level?: number;
  isPremium?: boolean;
}

export default function FriendsModal() {
  const {
    friendsModalOpen,
    activeFriendId,
    friendsRefreshKey,
    openFriendsModal,
    closeFriendsModal,
    bumpFriendsRefresh,
    recentSessions,
    user,
    navigate,
    setAppError,
  } = useAppStore();

  const [loading, setLoading] = useState(false);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [incoming, setIncoming] = useState<RequestItem[]>([]);
  const [outgoingIds, setOutgoingIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);

  // Chat state
  const [messages, setMessages] = useState<any[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!friendsModalOpen) return;
    let cancelled = false;
    setLoading(true);
    getFriends()
      .then((data) => {
        if (cancelled) return;
        setFriends(data?.friends || []);
        setIncoming(data?.incomingRequests || []);
        setOutgoingIds(new Set((data?.outgoingRequests || []).map((r: any) => r.userId)));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [friendsModalOpen, friendsRefreshKey]);

  const activeFriend = friends.find((f) => f.userId === activeFriendId) || null;

  useEffect(() => {
    if (!friendsModalOpen || !activeFriendId) {
      setMessages([]);
      setConfirmUnfriend(false);
      return;
    }
    let cancelled = false;
    setChatLoading(true);
    getFriendMessages(activeFriendId)
      .then((data) => {
        if (cancelled) return;
        setMessages(data?.messages || []);
        setFriends((prev) =>
          prev.map((f) => (f.userId === activeFriendId ? { ...f, unreadCount: 0 } : f))
        );
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setChatLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [friendsModalOpen, activeFriendId]);

  useEffect(() => {
    if (!friendsModalOpen || !activeFriendId) return;
    const onIncoming = (e: Event) => {
      const msg = (e as CustomEvent).detail;
      if (!msg || msg.senderId !== activeFriendId) return;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    };
    window.addEventListener('tiloch:friend_message', onIncoming);
    return () => window.removeEventListener('tiloch:friend_message', onIncoming);
  }, [friendsModalOpen, activeFriendId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, activeFriendId]);

  async function handleRespond(reqId: string, action: 'accept' | 'decline') {
    setBusyId(reqId);
    try {
      await respondFriendRequest(reqId, action);
      bumpFriendsRefresh();
      if (action === 'accept') {
        setAppError('Added to Speaking Friends!');
      }
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Could not update request');
    } finally {
      setBusyId(null);
    }
  }

  async function handleQuickAdd(partnerId: string, sessionId?: string) {
    setBusyId(partnerId);
    try {
      const res = await sendFriendRequest({ partnerId, sessionId });
      bumpFriendsRefresh();
      setAppError(res?.status === 'accepted' ? 'Speaking Friend added!' : 'Friend request sent!');
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Could not send request');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCallFriend(friendUserId: string) {
    setBusyId(`call:${friendUserId}`);
    try {
      const data = await sendFriendCallInvite(friendUserId);
      if (data?.roomCode) {
        closeFriendsModal();
        navigate('matching', { roomCode: data.roomCode });
      }
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Could not start call invite');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSendText(textToSend?: string) {
    if (!activeFriendId || sending) return;
    const body = (textToSend ?? draft).trim();
    if (!body) return;
    setSending(true);
    if (!textToSend) setDraft('');
    try {
      const data = await sendFriendMessage(activeFriendId, body);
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
    if (!activeFriendId) return;
    setBusyId(`unfriend:${activeFriendId}`);
    try {
      await removeFriend(activeFriendId);
      openFriendsModal(null);
      bumpFriendsRefresh();
      setAppError('Removed from Speaking Friends');
    } catch {
      setAppError('Could not remove friend');
    } finally {
      setBusyId(null);
      setConfirmUnfriend(false);
    }
  }

  // Unique recent human partners not already in friends/pending
  const friendOrPendingIds = new Set<string>([
    ...friends.map((f) => f.userId),
    ...incoming.map((r) => r.userId),
    ...outgoingIds,
  ]);
  const pastPartners: Array<{ partnerId: string; sessionId: string; name: string; avatarUrl?: string; isPremium?: boolean }> = [];
  const seenPast = new Set<string>();
  for (const s of recentSessions || []) {
    if (s.kind === 'ai' || !s.partner_id) continue;
    if (friendOrPendingIds.has(s.partner_id) || seenPast.has(s.partner_id)) continue;
    seenPast.add(s.partner_id);
    pastPartners.push({
      partnerId: s.partner_id,
      sessionId: s.id,
      name: s.partner_name || 'Speaking Partner',
      avatarUrl: s.partner_avatar_url,
      isPremium: Boolean(s.partner_is_premium),
    });
    if (pastPartners.length >= 4) break;
  }

  return (
    <Modal
      isOpen={friendsModalOpen}
      onClose={closeFriendsModal}
      label="Speaking Friends"
      className="w-full max-w-md mx-3 rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden flex flex-col max-h-[82dvh]"
    >
      {activeFriend ? (
        <>
          {/* Chat Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-2)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => openFriendsModal(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] shrink-0"
                aria-label="Back to friends"
              >
                <ArrowLeft size={16} />
              </button>
              <Avatar
                name={activeFriend.displayName}
                avatarUrl={activeFriend.avatarUrl}
                size={36}
                isPremium={activeFriend.isPremium}
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                  {activeFriend.displayName}
                </div>
                <div className="text-[11px] font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      activeFriend.online ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  <span>{activeFriend.online ? 'Online now' : 'Offline'}</span>
                  {activeFriend.level ? ` · ${LEVEL_CODE[activeFriend.level] || ''}` : ''}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={busyId === `call:${activeFriend.userId}`}
                onClick={() => handleCallFriend(activeFriend.userId)}
                className="h-9 px-3 rounded-full bg-[var(--primary)] text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-60"
              >
                <PhoneCall size={14} />
                <span>Call</span>
              </button>
              {confirmUnfriend ? (
                <button
                  type="button"
                  onClick={handleUnfriend}
                  className="h-9 px-2.5 rounded-full bg-rose-500/15 text-rose-500 text-xs font-bold"
                >
                  Remove?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmUnfriend(true)}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface)]"
                  aria-label="Remove friend"
                >
                  <UserMinus size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={closeFriendsModal}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)]"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Chat Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-[220px]">
            {chatLoading ? (
              <div className="text-center text-xs text-[var(--text-secondary)] py-8">Loading chat...</div>
            ) : messages.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <p className="text-xs text-[var(--text-secondary)]">
                  Say hi or invite {activeFriend.displayName} for a quick English call!
                </p>
              </div>
            ) : (
              messages.map((m) => {
                const isMine = m.senderId === user?.id;
                return (
                  <div
                    key={m.id}
                    className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-[13px] leading-relaxed break-words ${
                        isMine
                          ? 'bg-[var(--primary)] text-white rounded-br-sm'
                          : 'bg-[var(--surface-2)] text-[var(--text-primary)] border border-[var(--border)] rounded-bl-sm'
                      }`}
                    >
                      {m.body}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Starter Chips + Input */}
          <div className="px-3 pt-2 pb-3 border-t border-[var(--border)] bg-[var(--surface)] space-y-2">
            {!draft && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {QUICK_STARTERS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSendText(q)}
                    className="shrink-0 px-2.5 py-1 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-[11px] font-semibold active:scale-95 transition-transform"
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
                className="flex-1 h-10 px-3.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="w-10 h-10 rounded-full bg-[var(--primary)] text-white flex items-center justify-center shrink-0 disabled:opacity-45 active:scale-95 transition-transform"
                aria-label="Send message"
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </>
      ) : (
        <>
          {/* Friends Hub Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)] flex items-center justify-center">
                <Users size={16} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[var(--text-primary)]">Speaking Friends</h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Message or call past partners anytime
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeFriendsModal}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)]"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {loading && friends.length === 0 && incoming.length === 0 ? (
              <div className="text-center text-xs text-[var(--text-secondary)] py-8">Loading...</div>
            ) : (
              <>
                {/* Incoming Requests */}
                {incoming.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Friend Requests ({incoming.length})
                    </div>
                    {incoming.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-[var(--primary-subtle)] border border-[var(--border-strong)]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar
                            name={req.displayName}
                            avatarUrl={req.avatarUrl}
                            size={38}
                            isPremium={req.isPremium}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {req.displayName}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)]">
                              {req.level ? `Level ${LEVEL_CODE[req.level] || ''}` : 'Speaking partner'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleRespond(req.id, 'accept')}
                            className="h-8 px-3 rounded-full bg-[var(--primary)] text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Check size={13} />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleRespond(req.id, 'decline')}
                            className="w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] flex items-center justify-center"
                            aria-label="Decline"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Accepted Friends */}
                <div className="space-y-2">
                  {friends.length > 0 && (
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Friends ({friends.length})
                    </div>
                  )}
                  {friends.length === 0 && incoming.length === 0 ? (
                    <div className="text-center py-6 space-y-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-4">
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        No speaking friends yet. Talk with someone 1-on-1 and tap <b>Add Friend</b> to practice together again!
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          closeFriendsModal();
                          navigate('matching');
                        }}
                        className="h-9 px-4 rounded-full bg-[var(--primary)] text-white text-xs font-bold"
                      >
                        Find a Partner
                      </button>
                    </div>
                  ) : (
                    friends.map((f) => (
                      <div
                        key={f.userId}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]"
                      >
                        <button
                          type="button"
                          onClick={() => openFriendsModal(f.userId)}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                        >
                          <div className="relative shrink-0">
                            <Avatar
                              name={f.displayName}
                              avatarUrl={f.avatarUrl}
                              size={40}
                              isPremium={f.isPremium}
                            />
                            {f.online && (
                              <span
                                className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-[var(--surface)]"
                                title="Online"
                              />
                            )}
                          </div>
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
                              {f.lastMessage
                                ? f.lastMessage
                                : f.online
                                ? 'Online now'
                                : f.level
                                ? `Level ${LEVEL_CODE[f.level] || ''}`
                                : 'Tap to message'}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === `call:${f.userId}`}
                            onClick={() => handleCallFriend(f.userId)}
                            className="h-8 px-2.5 rounded-full bg-[var(--primary)] text-white text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition-transform disabled:opacity-55"
                            title="Call now"
                          >
                            <PhoneCall size={13} />
                            <span>Call</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openFriendsModal(f.userId)}
                            className="w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] flex items-center justify-center"
                            title="Message"
                            aria-label={`Message ${f.displayName}`}
                          >
                            <MessageCircle size={14} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Quick Add from Past Talks */}
                {pastPartners.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Recent Partners
                    </div>
                    {pastPartners.map((p) => (
                      <div
                        key={p.partnerId}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar
                            name={p.name}
                            avatarUrl={p.avatarUrl}
                            size={34}
                            isPremium={p.isPremium}
                          />
                          <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {p.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === p.partnerId}
                          onClick={() => handleQuickAdd(p.partnerId, p.sessionId)}
                          className="h-8 px-3 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-xs font-bold inline-flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
                        >
                          <UserPlus size={13} />
                          <span>Add</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
