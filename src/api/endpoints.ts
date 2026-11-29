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

// ─── Stats ────────────────────────────────────────────────────────────────────
export const getActivity = (range = 'week') =>
  api.get(`/stats/activity?range=${range}`).then((r) => r.data);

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

export const reportSession = (id: string | number, reason: string) =>
  api.post(`/session/${id}/report`, { reason }).then((r) => r.data);

export const blockSession = (id: string | number) =>
  api.post(`/session/${id}/block`).then((r) => r.data);

// ─── App Reviews ───────────────────────────────────────────────────────────
export const getReviews = (page = 1, limit = 10) =>
  api.get(`/reviews?page=${page}&limit=${limit}`).then((r) => r.data);
export const getMyReview = () => api.get('/reviews/me').then((r) => r.data);
export const submitReview = (rating: number, comment: string) =>
  api.post('/reviews', { rating, comment }).then((r) => r.data);

// ─── AI Speaking Partner ───────────────────────────────────────────────────
export const getAiStatus = () => api.get('/ai-partner/status').then((r) => r.data);

export const saveVocabularyItem = (payload: {
  word: string;
  meaning?: string;
  example?: string;
  category?: string;
}) => api.post('/ai-partner/vocabulary', payload).then((r) => r.data);

export const getTTSAudio = (text: string, role?: 'examiner') =>
  api.post('/ai-partner/tts', { text, role }).then((r) => r.data);

export interface AiConversationSummary {
  id: string;
  title: string | null;
  topic: string | null;
  lastMessageAt: string;
  createdAt: string;
  preview?: string | null;
}

export const createAiConversation = (
  topic?: string | null
): Promise<{ ok: boolean; conversation: AiConversationSummary }> =>
  api.post('/ai-partner/conversations', { topic }).then((r) => r.data);

export const transcribeAiAudio = (payload: {
  audioBase64: string;
  audioMimeType?: string;
}): Promise<{
  ok: boolean;
  text: string;
  wordsPerMinute: number;
  longPauses: number;
  clarity: number | null;
}> => api.post('/ai-partner/transcribe', payload, { timeout: 60_000 }).then((r) => r.data);

export const recordAiPartnerSession = (payload: {
  durationSeconds: number;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  wpmSamples?: number[];
}) => api.post('/ai-partner/session-end', payload).then((r) => r.data);

// ─── Partner & Mentor Listings ──────────────────────────────────────────────
export const getListings = (params: {
  type?: string;
  search?: string;
  level?: string;
  gender?: string;
  page?: number;
  limit?: number;
}) =>
  api
    .get('/listings', {
      params: {
        type: params.type || 'all',
        search: params.search || undefined,
        level: params.level || undefined,
        gender: params.gender || undefined,
        page: params.page || 1,
        limit: params.limit || 20,
      },
    })
    .then((r) => r.data);

export const getMyListings = () => api.get('/listings/my').then((r) => r.data);

export const getListing = (id: string) => api.get(`/listings/${id}`).then((r) => r.data);

export const createListing = (data: {
  type: 'partner' | 'teacher' | 'student';
  title: string;
  description: string;
  targetLevel?: string;
  genderPreference?: string;
  contactInfo: string;
}) => api.post('/listings', data).then((r) => r.data);

export const updateListing = (
  id: string,
  data: {
    type?: string;
    title?: string;
    description?: string;
    targetLevel?: string;
    genderPreference?: string;
    contactInfo?: string;
    isActive?: boolean;
  }
) => api.patch(`/listings/${id}`, data).then((r) => r.data);

export const toggleActiveListing = (id: string) =>
  api.patch(`/listings/${id}/toggle-active`).then((r) => r.data);

export const deleteListing = (id: string) =>
  api.delete(`/listings/${id}`).then((r) => r.data);

/** One call for a whole screenful of cards — see useListingViews in pages/Listings.tsx. */
export const recordListingViews = (ids: string[]) =>
  api.post('/listings/views', { ids }).then((r) => r.data);

export const getVideos = (page = 1, limit = 20, band = 'for_you', seed?: string) =>
  api.get('/videos', { params: { page, limit, band, seed } }).then((r) => r.data);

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
    | 'onboarding_complete'
    | 'lobby_call_tap'
    | 'match_start'
    | 'match_found'
    | 'call_connected'
    | 'call_ended'
    | 'ai_talk_start'
    | 'limit_hit'
    | 'premium_view',
  meta?: Record<string, string | number | boolean>
) => api.post('/events', { event, meta }).catch(() => {});


