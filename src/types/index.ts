export interface User {
  id: string | number;
  telegram_id?: string;
  telegramId?: number | bigint;
  first_name?: string;
  last_name?: string;
  username?: string;
  avatar_url?: string;
  avatarUrl?: string;
  display_name?: string;
  displayName?: string;
  native_lang?: string;
  nativeLang?: string;
  learning_lang?: string;
  learningLang?: string;
  level?: number;
  gender?: string | null;
  bio?: string | null;
  gender_preference?: string;
  is_premium?: boolean;
  isPremium?: boolean;
  premium_until?: string | null;
  premiumUntil?: string | null;
  daily_minutes_left?: number;
  daily_free_minutes?: number;
  dailyMinutes?: number;
  dailyLimit?: number;
  bonusMinutes?: number;
  availableMinutes?: number;
  referralCode?: string | null;
  referralCount?: number;
  primeTimeHour?: number;
  streak_count?: number;
  streakCount?: number;
  longest_streak?: number;
  longestStreak?: number;
  hasPracticedToday?: boolean;
  total_talk_seconds?: number;
  remindersEnabled?: boolean;
  reminders_enabled?: boolean;
  bot_blocked?: boolean;
  botBlocked?: boolean;
  is_banned?: boolean;
  isBanned?: boolean;
  created_at?: string;
}

export interface Session {
  id: string | number;
  user1_id?: number;
  user2_id?: number;
  partner?: {
    id: string | number;
    display_name?: string;
    displayName?: string;
    avatar_url?: string;
    avatarUrl?: string;
    level?: number;
    learning_lang?: string;
  };
  partnerName?: string;
  partnerAvatarUrl?: string;
  partnerLevel?: number;
  partnerIsPremium?: boolean;
  partner_is_premium?: boolean;
  livekit_token?: string;
  livekit_room?: string;
  duration_seconds?: number;
  status?: string;
  started_at?: string;
  startedAt?: string;
  ended_at?: string;
  endedAt?: string;
}

export interface Message {
  id: string;
  sender_id: string;
  senderId?: string;
  content: string;
  sent_at: string;
  sentAt?: string;
  is_own?: boolean;
  isOwn?: boolean;
}

export interface SavedQuestion {
  id: string;
  question: string;
  part: number;
  topicId?: string;
  topicTitle?: string;
  index?: number;
  text?: string;
  savedAt: string;
}

/** One person in the home lobby (GET /lobby, backend lobbyRoutes.ts). */
export interface LobbyPartner {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  level: number;
  gender?: string | null;
  /** Short self-description, shown on the partner preview sheet. */
  bio?: string | null;
  isPremium: boolean;
  talksCount: number;
  /** Sheriklar bergan 👍 (score >= 4) va 👎 (score < 4) baholar soni. */
  goodCount?: number;
  badCount?: number;
  /** Eski maydon (foiz); ilova endi goodCount/badCount ni ko'rsatadi. */
  positivePct: number | null;
  isFriend: boolean;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        initDataUnsafe?: any;
        colorScheme?: 'light' | 'dark';
        platform?: string;
        version?: string;
        isVersionAtLeast?: (version: string) => boolean;
        disableVerticalSwipes?: () => void;
        enableClosingConfirmation?: () => void;
        disableClosingConfirmation?: () => void;
        setHeaderColor?: (color: string) => void;
        setBackgroundColor?: (color: string) => void;
        setBottomBarColor?: (color: string) => void;
        ready: () => void;
        expand: () => void;
        close: () => void;
        onEvent?: (eventType: string, callback: (...args: any[]) => void) => void;
        offEvent?: (eventType: string, callback: (...args: any[]) => void) => void;
        showAlert?: (message: string, callback?: () => void) => void;
        showConfirm?: (message: string, callback?: (ok: boolean) => void) => void;
        BackButton?: {
          show: () => void;
          hide: () => void;
          onClick: (cb: () => void) => void;
          offClick: (cb: () => void) => void;
        };
        MainButton: {
          text: string;
          show: () => void;
          hide: () => void;
          onClick: (cb: () => void) => void;
        };
        HapticFeedback: {
          impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
          notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
          selectionChanged: () => void;
        };
        openTelegramLink: (url: string) => void;
        openInvoice?: (url: string, callback?: (status: string) => void) => void;
        /** Tashqi havolani Telegram ichidagi yoki tizim brauzerida ochadi (ilova yopilmaydi). */
        openLink?: (url: string, options?: { try_instant_view?: boolean }) => void;
      };
    };
  }
}
