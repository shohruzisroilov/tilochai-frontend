import api from './client';

// ─── Auth ─────────────────────────────────────────────────────────────────
export const authTelegram = (initData: string, startParam?: string | null) =>
  api.post('/auth/telegram', { initData, startParam: startParam || undefined }).then((r) => r.data);

// ─── User ─────────────────────────────────────────────────────────────────
export const getMe = () => api.get('/me').then((r) => r.data);

export const updateMe = (data: Record<string, any>) => api.put('/me', data).then((r) => r.data);

export const updateNotifications = (prefs: Record<string, any>) =>
  api.put('/me/notifications', prefs).then((r) => r.data);

export const getMyRatings = () => api.get('/me/ratings').then((r) => r.data);

export const getSavedQuestions = () => api.get('/saved-questions').then((r) => r.data);

export const saveQuestion = (payload: {
  part: number;
  topicId: string;
  index?: number;
  topicTitle: string;
  text: string;
}) => api.post('/saved-questions', payload).then((r) => r.data);

export const deleteSavedQuestion = (part: number, topicId: string, index = 0) =>
  api.delete('/saved-questions', { params: { part, topicId, index } }).then((r) => r.data);

// ─── Reviews (ilova haqida sharh) ─────────────────────────────────────────────
export const getMyReview = () => api.get('/reviews/me').then((r) => r.data);
// Approved app reviews + stats (avg_rating, total) — Profile and Premium show the real rating.
export const getAppReviews = (limit = 5) => api.get('/reviews', { params: { limit } }).then((r) => r.data);

export const submitReview = (rating: number, comment: string) =>
  api.post('/reviews', { rating, comment }).then((r) => r.data);

// ─── Invite / Referral ──────────────────────────────────────────────────────
export const getInvite = () => api.get('/invite').then((r) => r.data);

// ─── Leaderboard ────────────────────────────────────────────────────────────
export const getLeaderboard = (scope = 'all') =>
  api.get(`/leaderboard${scope && scope !== 'all' ? `?scope=${scope}` : ''}`).then((r) => r.data);

// ─── Session ──────────────────────────────────────────────────────────────
export const getSession = (id: string | number) => api.get(`/session/${id}`).then((r) => r.data);

export const endSession = (id: string | number) => api.post(`/session/${id}/end`).then((r) => r.data);

export const rateSession = (id: string | number, score: number) =>
  api.post(`/session/${id}/rate`, { score }).then((r) => r.data);

export const reportSession = (id: string | number, reason: string, note?: string) =>
  api.post(`/session/${id}/report`, note ? { reason, note } : { reason }).then((r) => r.data);

export const getPublicLanding = () => api.get('/public/landing').then((r) => r.data);

export interface SpeakingHourInfo {
  hour: number;
  live: boolean;
  startsInMinutes: number;
  date: string;
  topic: { title: string; questions: string[] };
  onlineNow: number;
}

/** Kunlik Speaking Hour: soati, jonlimi, kunning mavzusi (backend services/speakingHour.ts). */
export const getSpeakingHour = (): Promise<SpeakingHourInfo> => api.get('/public/speaking-hour').then((r) => r.data);

export const getFriends = () => api.get('/friends').then((r) => r.data);

export const sendFriendRequest = (payload: { partnerId?: string; sessionId?: string }) =>
  api.post('/friends/request', payload).then((r) => r.data);

export const respondFriendRequest = (id: string, action: 'accept' | 'decline') =>
  api.post(`/friends/${id}/respond`, { action }).then((r) => r.data);

export const removeFriend = (friendUserId: string) =>
  api.delete(`/friends/${friendUserId}`).then((r) => r.data);

export const getFriendMessages = (friendUserId: string) =>
  api.get(`/friends/${friendUserId}/messages`).then((r) => r.data);

export const sendFriendMessage = (friendUserId: string, body: string) =>
  api.post(`/friends/${friendUserId}/messages`, { body }).then((r) => r.data);

export const sendFriendCallInvite = (friendUserId: string) =>
  api.post(`/friends/${friendUserId}/call-invite`).then((r) => r.data);

export const declineFriendCallInvite = (friendUserId: string) =>
  api.post(`/friends/${friendUserId}/call-decline`).then((r) => r.data);

export const getLobby = () => api.get('/lobby').then((r) => r.data);

export const connectLobbyPartner = (targetUserId: string) =>
  api.post(`/lobby/connect/${targetUserId}`).then((r) => r.data);

export const getBlockedUsers = () => api.get('/blocks').then((r) => r.data);

export const unblockUser = (blockedUserId: string) =>
  api.delete(`/blocks/${blockedUserId}`).then((r) => r.data);

export const trackEvent = (
  event:
    | 'auth_ok'
    | 'onboarding_complete'
    | 'lobby_call_tap'
    | 'match_start'
    | 'match_found'
    | 'call_connected'
    | 'call_ended'
    | 'limit_hit'
    | 'premium_view'
    | 'premium_paid'
    | 'referral_completed',
  meta?: Record<string, string | number | boolean>
) => api.post('/events', { event, meta }).catch(() => {});


