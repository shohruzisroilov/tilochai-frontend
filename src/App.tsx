import React, { Suspense, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useShallow } from 'zustand/react/shallow';
import useAppStore from './store/useAppStore';
import { useAuth } from './hooks/useAuth';
import { useSocket } from './hooks/useSocket';
import LoadingScreen from './components/LoadingScreen';
import ErrorBoundary from './components/ErrorBoundary';
import ConnectionBanner from './components/ConnectionBanner';
import Toast from './components/Toast';
import BottomNav from './components/BottomNav';
import MicPermissionModal from './components/MicPermissionModal';
import IncomingCallBanner from './components/IncomingCallBanner';
import { lazyWithRetry } from './utils/lazyWithRetry';

const PublicLanding = lazyWithRetry(() => import('./components/PublicLanding.tsx'));

const Onboarding = lazyWithRetry(() => import('./pages/Onboarding.tsx'));
const Home = lazyWithRetry(() => import('./pages/Home.tsx'));
const Chat = lazyWithRetry(() => import('./pages/Chat.tsx'));
const Leaderboard = lazyWithRetry(() => import('./pages/Leaderboard.tsx'));
const Invite = lazyWithRetry(() => import('./pages/Invite.tsx'));
const Profile = lazyWithRetry(() => import('./pages/Profile.tsx'));
const Settings = lazyWithRetry(() => import('./pages/Settings.tsx'));
const Premium = lazyWithRetry(() => import('./pages/Premium.tsx'));
const Statistics = lazyWithRetry(() => import('./pages/Statistics.tsx'));
const Matching = lazyWithRetry(() => import('./pages/Matching.tsx'));
const SessionEnd = lazyWithRetry(() => import('./pages/SessionEnd.tsx'));
const Videos = lazyWithRetry(() => import('./pages/Videos.tsx'));
const AiTalk = lazyWithRetry(() => import('./pages/AiTalk.tsx'));
const Friends = lazyWithRetry(() => import('./pages/Friends.tsx'));



const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const SCREENS: Record<string, React.ComponentType<any>> = {
  onboarding: Onboarding,
  home: Home,
  videos: Videos,
  leaderboard: Leaderboard,
  invite: Invite,
  profile: Profile,
  settings: Settings,
  premium: Premium,
  statistics: Statistics,
  matching: Matching,
  chat: Chat,
  session_end: SessionEnd,
  ai_talk: AiTalk,
  friends: Friends,
  contacts: Friends,
  friend_chat: Friends,
};

const TAB_SCREENS = ['home', 'friends', 'leaderboard', 'contacts', 'profile'];

function AuthErrorScreen({
  message,
  action,
}: {
  message: string;
  action: 'reload' | 'reopen';
}) {
  // Closing is the only thing that gets Telegram to hand out a fresh launch, so when
  // that is the fix it has to be the button — a reload here would put the person back
  // on this same screen. If the close call is unavailable, reloading is still better
  // than a dead button.
  const reopen = () => {
    const webApp = window.Telegram?.WebApp;
    if (webApp?.close) webApp.close();
    else window.location.reload();
  };

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        gap: '16px',
        background: 'var(--bg, #fff)',
        color: 'var(--text-primary, #000)',
        textAlign: 'center',
        minHeight: '100dvh',
      }}
    >
      <AlertTriangle size={44} strokeWidth={1.75} color="var(--danger, #FF453A)" aria-hidden="true" />
      <p style={{ fontSize: 16, lineHeight: 1.5, maxWidth: 280 }}>{message}</p>
      <button
        onClick={action === 'reopen' ? reopen : () => window.location.reload()}
        style={{
          marginTop: 8,
          minHeight: 44,
          padding: '12px 28px',
          borderRadius: 12,
          border: 'none',
          background: 'var(--btn-bg, #00A8FF)',
          color: '#fff',
          fontSize: 15,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        {action === 'reopen' ? 'Close the app' : 'Try again'}
      </button>
    </div>
  );
}

function TelegramApp() {
  const { screen, navigate, isAuthLoading, appError, appErrorAction, pendingStartParam, user } =
    useAppStore(
      useShallow((s) => ({
        screen: s.screen,
        navigate: s.navigate,
        isAuthLoading: s.isAuthLoading,
        appError: s.appError,
        appErrorAction: s.appErrorAction,
        pendingStartParam: s.pendingStartParam,
        user: s.user,
      }))
    );
  useAuth();
  useSocket();

  // index.html o'zbekcha (lang="uz") — u ochiq landing va qidiruv tizimlari uchun. Ilovaning
  // o'zi inglizcha, shuning uchun kirgandan keyin brauzer tarjima taklif qilmasin va ekran
  // o'quvchi matnni inglizcha o'qisin.
  useEffect(() => {
    if (user) document.documentElement.lang = 'en';
  }, [user]);

  if (isAuthLoading) return <LoadingScreen />;

  // Visitors opening the URL outside Telegram see the product overview + deep link into @tilochaibot
  if (appError && !user) {
    if (appErrorAction === 'open_telegram') {
      return (
        <Suspense fallback={<LoadingScreen />}>
          <PublicLanding startParam={pendingStartParam} />
        </Suspense>
      );
    }
    return <AuthErrorScreen message={appError} action={appErrorAction} />;
  }

  const ScreenComponent = SCREENS[screen] || Home;
  const showTabs = TAB_SCREENS.includes(screen);

  return (
    <>
      <ConnectionBanner />
      <Toast />
      <IncomingCallBanner />
      <MicPermissionModal />
      <ErrorBoundary resetKey={screen}>
        {showTabs ? (
          <div className="tab-shell">
            <div className="tab-shell__content">
              <Suspense fallback={<LoadingScreen compact />}>
                <ScreenComponent navigate={navigate} />
              </Suspense>
            </div>
            <BottomNav active={screen} />
          </div>
        ) : (
          <Suspense fallback={<LoadingScreen compact />}>
            <ScreenComponent navigate={navigate} />
          </Suspense>
        )}
      </ErrorBoundary>
    </>
  );
}

export default function App() {
  /**
   * No router.
   *
   * There was a BrowserRouter wrapping a single `path="*"` route, which matched
   * everything and rendered the same component either way — navigation is the `screen`
   * string in the store and always has been. It was ~20kB of react-router-dom shipped
   * to every user to do nothing, plus a second Suspense boundary around a component
   * that is not lazy.
   */
  return (
    <QueryClientProvider client={queryClient}>
      <TelegramApp />
    </QueryClientProvider>
  );
}
