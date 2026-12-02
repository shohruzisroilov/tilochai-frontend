import { create } from 'zustand';
import { User, Session } from '../types';

const SAVED_KEY = 'tiloch.savedQuestions';
const LEGACY_SAVED_KEY = 'suhbatdosh.savedQuestions';
const PARTNER_PREF_KEY = 'tiloch.partnerPref';
const savedKey = (it: any) => `${it.part}:${it.topicId}:${it.index ?? 0}`;

function loadSaved() {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (raw !== null) {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    }
    const legacyRaw = localStorage.getItem(LEGACY_SAVED_KEY);
    if (legacyRaw !== null) {
      const arr = JSON.parse(legacyRaw);
      if (Array.isArray(arr)) {
        localStorage.setItem(SAVED_KEY, JSON.stringify(arr));
        localStorage.removeItem(LEGACY_SAVED_KEY);
        return arr;
      }
    }
    return [];
  } catch {
    return [];
  }
}

function persistSaved(arr: any[]) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(arr));
  } catch {}
}

export interface AppState {
  token: string | null;
  user: User | null;
  isAuthLoading: boolean;
  setToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  setAuthLoading: (loading: boolean) => void;
  updateUser: (updates: Partial<User>) => void;

  screen: string;
  screenParams: Record<string, any>;
  navigate: (screen: string, params?: Record<string, any>) => void;

  isConnected: boolean;
  setConnected: (connected: boolean) => void;
  appError: string | null;
  /**
   * What the error screen should offer.
   *
   * 'reload' is the default and is right for anything transient. 'reopen' is for the
   * one failure a reload cannot fix: Telegram resumed a mini app it had kept in the
   * background, so the launch signature it handed us is old — and reloading inside
   * that same webview hands back the very same one. Only closing gets a fresh launch.
   */
  appErrorAction: 'reload' | 'reopen' | 'open_telegram';
  setAppError: (error: string | null, action?: 'reload' | 'reopen' | 'open_telegram') => void;
  pendingStartParam: string | null;
  setPendingStartParam: (param: string | null) => void;
  micErrorModal: { isOpen: boolean; errorMsg?: string } | null;
  setMicErrorModal: (modal: { isOpen: boolean; errorMsg?: string } | null) => void;

  friendsRefreshKey: number;
  incomingCallInvite: {
    roomCode: string;
    from: { id: string; displayName: string; avatarUrl?: string | null; level?: number };
    isFriend?: boolean;
  } | null;
  bumpFriendsRefresh: () => void;
  setIncomingCallInvite: (invite: {
    roomCode: string;
    from: { id: string; displayName: string; avatarUrl?: string | null; level?: number };
    isFriend?: boolean;
  } | null) => void;

  stats: {
    total_sessions: number;
    total_minutes: number;
    unique_partners?: number;
    avg_rating: string | number;
    rating_count?: number;
    good_count?: number;
    bad_count?: number;
    streakCount?: number;
    streak_count?: number;
    longestStreak?: number;
    longest_streak?: number;
    hasPracticedToday?: boolean;
    has_practiced_today?: boolean;
  };
  recentSessions: any[];
  homeLoaded: boolean;
  meLoaded: boolean;
  setStats: (stats: any) => void;
  setRecentSessions: (sessions: any[]) => void;
  setHomeLoaded: (loaded: boolean) => void;
  setMeLoaded: (loaded: boolean) => void;

  leaderboardCache: Record<string, any>;
  setLeaderboardScope: (scope: string, data: any) => void;

  invite: any;
  setInvite: (invite: any) => void;

  matchingStatus: string;
  setMatchingStatus: (status: string) => void;
  waitingCount: number;
  setWaitingCount: (count: number) => void;
  partnerPref: string;
  setPartnerPref: (pref: string) => void;
  minLevel: number;
  maxLevel: number;
  setLevelRange: (minLevel: number, maxLevel: number) => void;
  /** "Top rated" match filter (design-reference/3b): only partners with 90%+ 👍. */
  topRated: boolean;
  setTopRated: (topRated: boolean) => void;
  noPartnerYet: boolean;
  setNoPartnerYet: (val: boolean) => void;


  session: Session | null;
  messages: any[];
  isPartnerTyping: boolean;
  partnerConnected: boolean;
  isCallActive: boolean;
  livekitToken: string | null;
  livekitUrl: string | null;

  speakingTopicId: string;
  speakingPart: number;
  speakingQuestionIndex: number;
  speakingShareTick: number;
  partnerSharedPending: boolean;
  savedQuestions: any[];
  setSavedQuestions: (items: any[]) => void;
  toggleSavedQuestion: (item: any) => void;

  setSession: (session: Session | null) => void;
  setMessages: (messages: any[]) => void;
  addMessage: (msg: any) => void;
  setPartnerTyping: (typing: boolean) => void;
  setPartnerConnected: (connected: boolean) => void;
  setCallActive: (active: boolean) => void;
  setLivekitCredentials: (token: string | null, url: string | null) => void;
  setSpeakingState: (topicId: string, part: number, index: number, fromPartner?: boolean) => void;
  clearPartnerSharedPending: () => void;
  clearSession: () => void;
  resetSessionState: () => void;
}

const useAppStore = create<AppState>((set) => ({
  token: null,
  user: null,
  isAuthLoading: true,

  setToken: (token) => set({ token }),
  setUser: (user) => set({ user }),
  setAuthLoading: (isAuthLoading) => set({ isAuthLoading }),
  updateUser: (updates) =>
    set((state) => ({ user: state.user ? { ...state.user, ...updates } : null })),

  screen: 'onboarding',
  screenParams: {},
  navigate: (screen, params = {}) => set({ screen, screenParams: params }),

  isConnected: true,
  setConnected: (isConnected) => set({ isConnected }),
  appError: null,
  appErrorAction: 'reload',
  setAppError: (appError, appErrorAction = 'reload') => set({ appError, appErrorAction }),
  pendingStartParam: null,
  setPendingStartParam: (pendingStartParam) => set({ pendingStartParam }),
  micErrorModal: null,
  setMicErrorModal: (micErrorModal) => set({ micErrorModal }),

  friendsRefreshKey: 0,
  incomingCallInvite: null,
  bumpFriendsRefresh: () => set((s) => ({ friendsRefreshKey: s.friendsRefreshKey + 1 })),
  setIncomingCallInvite: (incomingCallInvite) => set({ incomingCallInvite }),

  stats: { total_sessions: 0, total_minutes: 0, unique_partners: 0, avg_rating: '0.0', rating_count: 0 },
  recentSessions: [],
  homeLoaded: false,
  meLoaded: false,
  setStats: (stats) => set({ stats }),
  setRecentSessions: (recentSessions) => set({ recentSessions }),
  setHomeLoaded: (homeLoaded) => set({ homeLoaded }),
  setMeLoaded: (meLoaded) => set({ meLoaded }),

  leaderboardCache: {},
  setLeaderboardScope: (scope, data) =>
    set((s) => ({ leaderboardCache: { ...s.leaderboardCache, [scope]: data } })),

  invite: null,
  setInvite: (invite) => set({ invite }),

  matchingStatus: 'idle',
  setMatchingStatus: (matchingStatus) => set({ matchingStatus }),
  waitingCount: 0,
  setWaitingCount: (waitingCount) => set({ waitingCount }),
  // Onboarding'dagi "Who to match with" tanlovi qayta ochilganda ham saqlanib qolsin.
  partnerPref: (() => {
    try { return localStorage.getItem(PARTNER_PREF_KEY) || 'any'; } catch { return 'any'; }
  })(),
  setPartnerPref: (partnerPref) => {
    try { localStorage.setItem(PARTNER_PREF_KEY, partnerPref); } catch { /* ignore */ }
    set({ partnerPref });
  },
  minLevel: 1,
  maxLevel: 6,
  setLevelRange: (minLevel, maxLevel) => set({ minLevel, maxLevel }),
  topRated: false,
  setTopRated: (topRated) => set({ topRated }),
  noPartnerYet: false,
  setNoPartnerYet: (noPartnerYet) => set({ noPartnerYet }),


  session: null,
  messages: [],
  isPartnerTyping: false,
  partnerConnected: false,
  isCallActive: false,
  livekitToken: null,
  livekitUrl: null,

  speakingTopicId: '',
  speakingPart: 1,
  speakingQuestionIndex: 0,
  speakingShareTick: 0,
  partnerSharedPending: false,

  savedQuestions: loadSaved(),
  setSavedQuestions: (items) => {
    const list = Array.isArray(items) ? items : [];
    persistSaved(list);
    set({ savedQuestions: list });
  },
  toggleSavedQuestion: (item) =>
    set((state) => {
      const key = savedKey(item);
      const exists = state.savedQuestions.some((s) => savedKey(s) === key);
      const next = exists
        ? state.savedQuestions.filter((s) => savedKey(s) !== key)
        : [item, ...state.savedQuestions];
      persistSaved(next);
      return { savedQuestions: next };
    }),

  setSession: (session) => set({ session }),
  setMessages: (messages) => set({ messages }),
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  setPartnerTyping: (isPartnerTyping) => set({ isPartnerTyping }),
  setPartnerConnected: (partnerConnected) => set({ partnerConnected }),
  setCallActive: (isCallActive) => set({ isCallActive }),
  setLivekitCredentials: (livekitToken, livekitUrl) => set({ livekitToken, livekitUrl }),
  setSpeakingState: (topicId, part, index, fromPartner = false) =>
    set((state) => ({
      speakingTopicId: topicId,
      speakingPart: part,
      speakingQuestionIndex: index,
      speakingShareTick: fromPartner ? state.speakingShareTick + 1 : state.speakingShareTick,
      partnerSharedPending: fromPartner ? true : false,
    })),
  clearPartnerSharedPending: () => set({ partnerSharedPending: false }),

  clearSession: () =>
    set({
      session: null,
      messages: [],
      isPartnerTyping: false,
      partnerConnected: false,
      isCallActive: false,
      livekitToken: null,
      livekitUrl: null,
      speakingTopicId: '',
      speakingPart: 1,
      speakingQuestionIndex: 0,
      speakingShareTick: 0,
      partnerSharedPending: false,
    }),

  resetSessionState: () => {
    try {
      localStorage.removeItem(PARTNER_PREF_KEY);
      localStorage.removeItem(SAVED_KEY);
      localStorage.removeItem(LEGACY_SAVED_KEY);
    } catch {}
    set({
      token: null,
      user: null,
      session: null,
      messages: [],
      isPartnerTyping: false,
      partnerConnected: false,
      isCallActive: false,
      livekitToken: null,
      livekitUrl: null,
      speakingTopicId: '',
      speakingPart: 1,
      speakingQuestionIndex: 0,
      speakingShareTick: 0,
      partnerSharedPending: false,
      matchingStatus: 'idle',
      waitingCount: 0,
      partnerPref: 'any',
      minLevel: 1,
      maxLevel: 6,
      topRated: false,
      noPartnerYet: false,
      incomingCallInvite: null,
      stats: { total_sessions: 0, total_minutes: 0, unique_partners: 0, avg_rating: '0.0', rating_count: 0 },
      recentSessions: [],
      leaderboardCache: {},
      invite: null,
      homeLoaded: false,
      meLoaded: false,
      savedQuestions: [],
    });
  },
}));

export default useAppStore;
