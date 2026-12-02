import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import useAppStore from '../store/useAppStore';
import { getSession, trackEvent } from '../api/endpoints';
import {
  playCallDeclinedSound,
  playMatchChime,
  playMessageSound,
  playNotificationSound,
  startIncomingRingtone,
  stopAllCallLoops,
} from '../utils/audio';
import { notifyHaptic, tapHaptic } from '../utils/haptics';
import { translate } from '../i18n';

/**
 * Socket origin. In dev this resolves to the page origin so Vite's `/socket.io`
 * proxy handles it; in production it must come from VITE_API_URL.
 */
function resolveSocketUrl() {
  const raw = import.meta.env.VITE_API_URL?.trim();

  if (!raw) {
    if (import.meta.env.PROD) {
      console.error('[socket] VITE_API_URL is not set — falling back to page origin.');
    }
    return window.location.origin;
  }

  try {
    return new URL(raw, window.location.origin).origin;
  } catch {
    return window.location.origin;
  }
}

const SOCKET_URL = resolveSocketUrl();

let socketInstance: Socket | null = null;
let listenersAttached = false;
let joinedSessionId: string | null = null;
let endingSessionId: string | null = null;

export function markSessionEnding(sessionId?: string | number | null) {
  joinedSessionId = null;
  endingSessionId = sessionId != null ? String(sessionId) : '__ending__';
}

export function hasJoinedSession(sessionId?: string | number | null): boolean {
  if (sessionId == null) return false;
  return joinedSessionId === String(sessionId) && Boolean(socketInstance?.connected);
}

function attachListeners(sock: Socket) {
  sock.off('private_room_waiting');
  sock.off('match_no_partner_yet');
  sock.off('message');
  sock.off('speaking_topic_changed');
  sock.off('partner_typing');
  sock.off('partner_joined');
  sock.off('partner_left');
  sock.off('call_started');
  sock.off('match_found');
  sock.off('match_waiting');
  sock.off('match_cancelled');
  sock.off('waiting_update');
  sock.off('limit_reached');
  sock.off('daily_limit_reached');
  sock.off('referral_bonus_credited');
  sock.off('friend_request');
  sock.off('friend_accepted');
  sock.off('friend_message');
  sock.off('friend_call_invite');
  sock.off('friend_call_declined');
  sock.off('friend_presence');
  sock.off('connect_error');
  sock.off('error');
  sock.off('banned');

  sock.on('private_room_waiting', () => {
    useAppStore.getState().setMatchingStatus('searching');
  });

  sock.on('match_no_partner_yet', () => {
    useAppStore.getState().setNoPartnerYet(true);
  });

  sock.on('message', (msg) => {
    useAppStore.getState().addMessage(msg);
    if (!msg.is_own) {
      playMessageSound();
    }
  });

  sock.on('speaking_topic_changed', ({ topic_id, part, question_index }) => {
    useAppStore.getState().setSpeakingState(topic_id, part, question_index, true);
    tapHaptic('light');
  });

  let partnerTypingTimer: ReturnType<typeof setTimeout> | null = null;
  sock.on('partner_typing', () => {
    useAppStore.getState().setPartnerTyping(true);
    if (partnerTypingTimer) clearTimeout(partnerTypingTimer);
    partnerTypingTimer = setTimeout(() => {
      partnerTypingTimer = null;
      useAppStore.getState().setPartnerTyping(false);
    }, 2000);
  });

  sock.on('partner_joined', () => {
    useAppStore.getState().setPartnerConnected(true);
  });

  sock.on('partner_left', (payload?: { reason?: string }) => {
    const store = useAppStore.getState();
    store.setPartnerConnected(false);
    const { screen, session } = store;
    if (endingSessionId === '__ending__') return;
    if (session?.id && endingSessionId === String(session.id)) return;
    if (screen === 'chat' || screen === 'matching') {
      if (session) {
        endingSessionId = String(session.id);
        joinedSessionId = null;
        store.setCallActive(false);
        store.setLivekitCredentials(null, null);
        const elapsed = (session as any).startedAt
          ? Math.floor((Date.now() - new Date((session as any).startedAt).getTime()) / 1000)
          : null;
        store.navigate('session_end', {
          sessionId: session.id,
          reason: payload?.reason || 'partner_left',
          elapsed,
        });
      } else {
        joinedSessionId = null;
        store.navigate('home');
      }
    }
  });

  sock.on('call_started', ({ livekit_url, livekit_token }) => {
    const store = useAppStore.getState();
    store.setLivekitCredentials(livekit_token, livekit_url);
    store.setCallActive(true);
    trackEvent('call_connected');
  });

  sock.on('match_found', ({ session_id, livekit_url, livekit_token }) => {
    const store = useAppStore.getState();
    if (store.screen === 'chat') return;
    trackEvent('match_found');

    // Play pleasant "ting!" chime and trigger success haptic
    stopAllCallLoops();
    playMatchChime();
    notifyHaptic('success');

    endingSessionId = null;
    joinedSessionId = String(session_id);
    store.setMatchingStatus('matched');
    store.setPartnerConnected(false);
    store.setLivekitCredentials(livekit_token, livekit_url);
    store.setCallActive(true);
    store.setSession({ id: session_id, user1_id: 0, user2_id: 0 });
    store.setMessages([]);
    store.navigate('chat', { sessionId: session_id });
    sock.emit('join_session', { session_id });

    getSession(session_id)
      .then((data) => {
        const s = useAppStore.getState();
        if (s.screen !== 'chat') return;
        s.setSession(data.session);
        s.setMessages(data.messages || []);
      })
      .catch((err) => {
        console.error('match_found getSession error:', err);
      });
  });

  sock.on('match_waiting', () => {
    useAppStore.getState().setMatchingStatus('searching');
  });

  sock.on('waiting_update', ({ count }) => {
    useAppStore.getState().setWaitingCount(count || 0);
  });

  sock.on('limit_reached', () => {
    useAppStore.getState().setMatchingStatus('limit_reached');
  });

  sock.on('daily_limit_reached', () => {
    useAppStore.getState().setMatchingStatus('limit_reached');
  });

  sock.on('referral_bonus_credited', (data: any) => {
    const store = useAppStore.getState();
    const u = store.user;
    if (u) {
      const newBonus = data.bonusMinutes;
      const used = u.dailyMinutes || 0;
      const limit = u.dailyLimit ?? 15;
      const newAvail = (u.isPremium || limit <= 0) ? Infinity : Math.max(0, limit - used) + newBonus;
      store.setUser({
        ...u,
        bonusMinutes: newBonus,
        availableMinutes: newAvail,
        referralCount: data.referralCount ?? ((u.referralCount || 0) + 1),
      });
      notifyHaptic('success');
    }
  });

  sock.on('friend_request', (data: any) => {
    const store = useAppStore.getState();
    store.bumpFriendsRefresh();
    playNotificationSound();
    tapHaptic('light');
    if (data?.from?.displayName) {
      store.setAppError(`${data.from.displayName} sent you a friend request`);
    }
  });

  sock.on('friend_accepted', (data: any) => {
    const store = useAppStore.getState();
    store.bumpFriendsRefresh();
    playNotificationSound();
    notifyHaptic('success');
    if (data?.displayName) {
      store.setAppError(`${data.displayName} is now your friend!`);
    }
  });

  sock.on('friend_message', (data: any) => {
    const store = useAppStore.getState();
    store.bumpFriendsRefresh();
    window.dispatchEvent(new CustomEvent('tiloch:friend_message', { detail: data }));
    const isChatOpen =
      store.screen === 'friend_chat' && store.screenParams?.friendId === data?.senderId;
    if (!isChatOpen) {
      playMessageSound();
      tapHaptic('light');
      if (data?.senderName) {
        store.setAppError(`${data.senderName}: ${String(data.body || '').slice(0, 48)}`);
      }
    }
  });

  sock.on('friend_call_invite', (data: any) => {
    if (!data?.roomCode || !data?.from) return;
    startIncomingRingtone();
    notifyHaptic('success');
    useAppStore.getState().setIncomingCallInvite(data);
  });

  sock.on('friend_call_declined', (data: any) => {
    const store = useAppStore.getState();
    stopAllCallLoops();
    playCallDeclinedSound();
    store.setAppError(`${data?.byName || 'Your friend'} is busy right now`);
    if (store.screen === 'matching' && store.screenParams?.roomCode?.startsWith('fr_')) {
      store.navigate('friends');
    }
  });

  sock.on('friend_presence', (data: any) => {
    window.dispatchEvent(new CustomEvent('tiloch:friend_presence', { detail: data }));
  });

  sock.off('connect');
  sock.off('disconnect');
  sock.on('connect', () => {
    useAppStore.getState().setConnected(true);
  });
  sock.on('disconnect', (reason) => {
    joinedSessionId = null;
    useAppStore.getState().setConnected(false);
    console.warn('Socket disconnected:', reason);
  });

  sock.on('connect_error', (err) => {
    useAppStore.getState().setConnected(false);
    console.warn('Socket connect error:', err.message);
  });

  sock.on('error', ({ code, message }: { code?: string; message?: string } = {}) => {
    const store = useAppStore.getState();
    if (code === 'DUPLICATE_SESSION') {
      console.warn('Duplicate session detected — disconnected by server');
      stopAllCallLoops();
      joinedSessionId = null;
      endingSessionId = null;
      store.clearSession();
      store.setMatchingStatus('idle');
      store.setIncomingCallInvite(null);
      store.navigate('home');
      store.setAppError(message || 'Connected from another device');
      return;
    }
    // Ilgari faqat DUPLICATE_SESSION tinglanardi: bloklangan odamning xonasiga kirishda
    // foydalanuvchi cheksiz "Do'stingiz kutilmoqda" ekranida qolardi.
    if (message === 'Cannot join room with a blocked user' && store.screen === 'matching') {
      store.setMatchingStatus('idle');
      store.navigate('home');
      store.setAppError(message);
    } else if (message === 'Could not start call right now') {
      store.setAppError(message);
    }
  });

  // Server qidiruv yoki xonaga kirishda ban'ni ko'rsa 'banned' yuboradi. Tinglovchi yo'q edi,
  // shuning uchun bloklangan odam izohsiz qidiruv ekranida qolardi (api/client.ts dagi 403
  // bilan bir xil xatti-harakat).
  sock.on('banned', () => {
    const message = translate('auth.banned');
    const store = useAppStore.getState();
    joinedSessionId = null;
    endingSessionId = null;
    store.clearSession();
    store.setMatchingStatus('idle');
    store.setToken(null);
    store.setUser(null);
    store.setAppError(message);
  });

  // 'reconnect' is a MANAGER event in socket.io-client v3+, not a Socket event.
  // `sock.on('reconnect', ...)` never fired, so after a dropped connection the client
  // never re-emitted start_matching / join_session and the user was stuck.
  sock.io.off('reconnect', onReconnect);
  sock.io.on('reconnect', onReconnect);

  listenersAttached = true;
}

function onReconnect() {
  if (import.meta.env.DEV) console.log('Socket reconnected — restoring session state');

  const sock = socketInstance;
  if (!sock) return;

  joinedSessionId = null;
  const { matchingStatus, partnerPref, minLevel, maxLevel, topRated, screen, screenParams, session } = useAppStore.getState();
  if (screen === 'matching' && screenParams?.roomCode) {
    sock.emit('join_private_room', { room_code: screenParams.roomCode });
  } else if (matchingStatus === 'searching' && !screenParams?.roomCode) {
    sock.emit('start_matching', { partnerPref: partnerPref || 'any', minLevel, maxLevel, topRated: Boolean(topRated) });
  } else if (screen === 'chat' && session?.id) {
    joinedSessionId = String(session.id);
    sock.emit('join_session', { session_id: session.id });
  }
}

export function useSocket() {
  const token = useAppStore((s) => s.token);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!token) {
      if (socketInstance) {
        socketInstance.disconnect();
        socketInstance = null;
        socketRef.current = null;
        listenersAttached = false;
        joinedSessionId = null;
        endingSessionId = null;
      }
      return;
    }

    if (socketInstance) {
      socketRef.current = socketInstance;
      const auth = (socketInstance.auth as Record<string, string>) || {};
      auth.token = token;
      socketInstance.auth = auth;
      if (!listenersAttached) {
        attachListeners(socketInstance);
      }
      if (!socketInstance.connected) {
        socketInstance.connect();
      }
      return;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity,
    });

    socketInstance = socket;
    socketRef.current = socket;
    listenersAttached = false;

    attachListeners(socket);
  }, [token]);

  useEffect(() => {
    const win = window as typeof window & { __tilochaiSocketActiveListeners?: number };
    win.__tilochaiSocketActiveListeners = (win.__tilochaiSocketActiveListeners || 0) + 1;
    if (win.__tilochaiSocketActiveListeners > 1) {
      return () => {
        win.__tilochaiSocketActiveListeners = Math.max(0, (win.__tilochaiSocketActiveListeners || 1) - 1);
      };
    }

    const handleAppActive = () => {
      if (document.visibilityState === 'visible' && socketInstance) {
        if (!socketInstance.connected) {
          socketInstance.connect();
        } else {
          const { screen, session } = useAppStore.getState();
          if (screen === 'chat' && session?.id) {
            socketInstance.emit('join_session', { session_id: session.id });
          } else if (screen === 'home') {
            window.dispatchEvent(new CustomEvent('tiloch:refresh_lobby'));
          }
        }
      }
    };

    window.addEventListener('online', handleAppActive);
    document.addEventListener('visibilitychange', handleAppActive);
    window.addEventListener('focus', handleAppActive);

    return () => {
      win.__tilochaiSocketActiveListeners = Math.max(0, (win.__tilochaiSocketActiveListeners || 1) - 1);
      window.removeEventListener('online', handleAppActive);
      document.removeEventListener('visibilitychange', handleAppActive);
      window.removeEventListener('focus', handleAppActive);
    };
  }, []);

  if (socketInstance && !socketRef.current) {
    socketRef.current = socketInstance;
  }

  const joinSession = useCallback((sessionId: string | number) => {
    const idStr = String(sessionId);
    if (joinedSessionId === idStr && socketRef.current?.connected) return;
    joinedSessionId = idStr;
    socketRef.current?.emit('join_session', { session_id: sessionId });
  }, []);

  const sendMessage = useCallback((sessionId: string | number, content: string) => {
    socketRef.current?.emit('send_message', { session_id: sessionId, content });
  }, []);

  const sendTyping = useCallback((sessionId: string | number) => {
    socketRef.current?.emit('typing', { session_id: sessionId });
  }, []);

  const startCall = useCallback((sessionId: string | number) => {
    socketRef.current?.emit('start_call', { session_id: sessionId });
  }, []);

  const startMatching = useCallback((partnerPref = 'any', minLevel = 1, maxLevel = 6, topRated = false) => {
    socketRef.current?.emit('start_matching', { partnerPref, minLevel, maxLevel, topRated });
  }, []);

  const cancelMatching = useCallback(() => {
    socketRef.current?.emit('cancel_matching');
  }, []);

  const disconnect = useCallback(() => {
    socketInstance?.disconnect();
    socketInstance = null;
    socketRef.current = null;
    listenersAttached = false;
    joinedSessionId = null;
    endingSessionId = null;
  }, []);

  const changeSpeakingTopic = useCallback(
    (sessionId: string | number, topicId: string, part: number, questionIndex: number) => {
      socketRef.current?.emit('change_speaking_topic', {
        session_id: sessionId,
        topic_id: topicId,
        part,
        question_index: questionIndex,
      });
    },
    []
  );

  const joinPrivateRoom = useCallback((roomCode: string) => {
    socketRef.current?.emit('join_private_room', { room_code: roomCode });
  }, []);

  const leavePrivateRoom = useCallback((roomCode?: string) => {
    socketRef.current?.emit('leave_private_room', { room_code: roomCode });
  }, []);

  return {
    socket: socketRef.current,
    joinSession,
    sendMessage,
    sendTyping,
    startCall,
    startMatching,
    cancelMatching,
    joinPrivateRoom,
    leavePrivateRoom,
    disconnect,
    changeSpeakingTopic,
  };
}
