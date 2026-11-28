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

// ─── Payments (Telegram Stars) ───────────────────────────────────────────────
export const getPremiumPlans = () => api.get('/payments/plans').then((r) => r.data);
export const createStarsInvoice = (plan: string) =>
  api.post('/payments/stars/invoice', { plan }).then((r) => r.data);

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

export const sendAIPartnerTurn = (payload: {
  text?: string;
  topic?: string | null;
  audioBase64?: string;
  audioMimeType?: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  userLevel?: string;
}) => api.post('/ai-partner/chat', payload).then((r) => r.data);

export const saveVocabularyItem = (payload: {
  word: string;
  meaning?: string;
  example?: string;
  category?: string;
}) => api.post('/ai-partner/vocabulary', payload).then((r) => r.data);

export const getVocabularyItems = () =>
  api.get('/ai-partner/vocabulary').then((r) => r.data);

export const deleteVocabularyItem = (id: number) =>
  api.delete(`/ai-partner/vocabulary/${id}`).then((r) => r.data);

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

// ─── Group Speaking Rooms ────────────────────────────────────────────────────
export const getGroupRooms = (levelBand = 'all') =>
  api.get('/group-rooms', { params: { levelBand } }).then((r) => r.data);

export const createGroupRoom = (data: {
  title: string;
  topicId?: string;
  levelBand?: string;
  maxParticipants?: number;
  womenOnly?: boolean;
  currentPart?: number;
  currentTopicId?: string | null;
}) => api.post('/group-rooms', data).then((r) => r.data);

export const getGroupRoom = (id: string) =>
  api.get(`/group-rooms/${id}`).then((r) => r.data);

export const joinGroupRoom = (id: string) =>
  api.post(`/group-rooms/${id}/join`).then((r) => r.data);

export const joinGroupRoomByCode = (code: string) =>
  api.post(`/group-rooms/code/${encodeURIComponent(code)}/join`).then((r) => r.data);

export const leaveGroupRoom = (id: string) =>
  api.post(`/group-rooms/${id}/leave`).then((r) => r.data);

export const muteGroupParticipant = (roomId: string, userId: string, muted: boolean) =>
  api.post(`/group-rooms/${roomId}/mute`, { userId, muted }).then((r) => r.data);

export const kickGroupParticipant = (roomId: string, userId: string) =>
  api.post(`/group-rooms/${roomId}/kick`, { userId }).then((r) => r.data);

export const reportGroupParticipant = (roomId: string, reportedUserId: string, reason: string) =>
  api.post(`/group-rooms/${roomId}/report`, { reportedUserId, reason }).then((r) => r.data);


