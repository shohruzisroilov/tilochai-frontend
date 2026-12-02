import { useEffect } from 'react';
import { authTelegram, getMe, getSavedQuestions, saveQuestion } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { translate } from '../i18n';

// Faqat localhost'da test mode ishlaydi.
// IS_LOCAL ilgari hisoblanardi-yu, hech qayerda ishlatilmasdi — natijada `?user=5`
// yoki `?dev=1` production'da ham test rejimini ochib yuborardi.
const IS_LOCAL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const IS_PROD = import.meta.env.PROD;

/** Test login faqat dev build'da VA localhost'da ruxsat etiladi. */
const TEST_LOGIN_ALLOWED = !IS_PROD && IS_LOCAL;

/** Telegram WebApp.initData bo'sh kelsa bir oz kuting */
function waitForInitData(timeoutMs = 5000): Promise<string> {
  return new Promise((resolve) => {
    const data = window.Telegram?.WebApp?.initData;
    if (data) {
      resolve(data);
      return;
    }
    const start = Date.now();
    const interval = setInterval(() => {
      const d = window.Telegram?.WebApp?.initData;
      if (d) {
        clearInterval(interval);
        resolve(d);
        return;
      }
      if (Date.now() - start >= timeoutMs) {
        clearInterval(interval);
        resolve('');
      }
    }, 50);
  });
}

export function useAuth() {
  // Only token and user are subscribed to. This hook runs in the app root, so reading
  // the whole store here re-rendered the root — and with it the current screen — on
  // every store change: each chat message, typing ping and matching update. The
  // setters never change identity, so they are read once from getState().
  const token = useAppStore((s) => s.token);
  const user = useAppStore((s) => s.user);

  useEffect(() => {
    const { setToken, setUser, setAuthLoading, setStats, setRecentSessions, setMeLoaded, navigate, setAppError, setPendingStartParam } =
      useAppStore.getState();

    const applyTheme = () => {
      const root = document.documentElement;
      const urlParams = new URLSearchParams(window.location.search);
      const urlTheme = urlParams.get('theme');
      const tgScheme = window.Telegram?.WebApp?.colorScheme;
      const prefersLight =
        tgScheme === undefined &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: light)')?.matches;

      const isLight = urlTheme === 'light' || (!urlTheme && (tgScheme === 'light' || Boolean(prefersLight)));

      const tg = window.Telegram?.WebApp;
      // Matches --bg in global.css for each theme, so Telegram's own header and the
      // bar under the app blend into the page instead of framing it in another colour.
      const chromeColor = isLight ? '#F8FAFC' : '#09090B';
      root.classList.toggle('light', isLight);
      root.classList.toggle('dark', !isLight);
      try {
        if (tg?.isVersionAtLeast?.('6.1')) {
          tg.setHeaderColor?.(chromeColor);
          tg.setBackgroundColor?.(chromeColor);
        }
        // Bot API 7.10+. Without it the strip below the app keeps Telegram's colour.
        if (tg?.isVersionAtLeast?.('7.10')) tg.setBottomBarColor?.(chromeColor);
      } catch {}
    };

    applyTheme();
    window.Telegram?.WebApp?.onEvent?.('themeChanged', applyTheme);

    async function init() {
      try {
        // Telegram mini app'ni "tayyor" deb belgilaymiz — bu iOS da initData'ni unlock qiladi
        window.Telegram?.WebApp?.ready();
        window.Telegram?.WebApp?.expand?.();

        const urlParams = new URLSearchParams(window.location.search);

        const tgPlatform = window.Telegram?.WebApp?.platform;
        const inTelegramWebview = Boolean(
          window.Telegram?.WebApp?.initData ||
            (tgPlatform && tgPlatform !== 'unknown')
        );

        // Inside Telegram WebViews (especially iOS), initData can arrive slightly after script load.
        // Outside Telegram (regular browsers / crawlers), skip waiting 5 seconds and render PublicLanding.
        let initData = inTelegramWebview ? await waitForInitData(3500) : '';

        let startParam =
          window.Telegram?.WebApp?.initDataUnsafe?.start_param ||
          urlParams.get('startapp') ||
          urlParams.get('ref') ||
          null;

        const roomCode = startParam?.startsWith('room_') ? startParam.replace('room_', '') : null;
        const friendIdParam = startParam?.startsWith('friend_') ? startParam.replace('friend_', '') : null;
        const wantsMatch = startParam === 'match' || urlParams.get('match') === '1' || Boolean(roomCode);
        if (startParam === 'match' || startParam === 'mock' || roomCode || friendIdParam) startParam = null;

        if (!initData) {
          if (TEST_LOGIN_ALLOWED) {
            // Local dev: ?user=5 bilan istalgan test hisobiga kirish mumkin.
            const testUserParam = urlParams.get('user') || urlParams.get('test_user');
            const userId = testUserParam || '1';
            initData = `test:${userId}`;
          } else {
            setPendingStartParam(startParam);
            setAppError(translate('auth.notInTelegram'), 'open_telegram');
            return;
          }
        }

        // initData is a signed credential. Its length, hash and auth_date were logged
        // on every launch, in production, into a console that anyone can open from
        // Telegram Desktop's devtools — and screenshots of it end up in bug reports.
        // Diagnostics stay, but only where they are useful and harmless.
        if (import.meta.env.DEV) {
          console.log('[Auth] initData length:', initData?.length);
        }

        let authResult;
        try {
          authResult = await authTelegram(initData, startParam);
        } catch (apiErr) {
          // Offline demo user faqat local dev'da. Ilgari bu production'da ham
          // ishlab, backend rad etganda ham UI'ni "premium foydalanuvchi kirdi"
          // holatiga qo'yardi — keyin har bir so'rov 401 qaytarardi.
          if (TEST_LOGIN_ALLOWED && initData.startsWith('test')) {
            console.warn('[Auth] Backend unreachable — using local demo user');
            const testId = initData.split(':')[1] || '1';
            authResult = {
              token: 'demo-test-token',
              user: {
                id: testId,
                first_name: `TestUser_${testId}`,
                username: `testuser${testId}`,
                level: 3,
                isPremium: true,
                dailyLimit: 60,
                dailyMinutes: 0,
                availableMinutes: 60,
                hasOnboarded: true,
              },
            };
          } else {
            throw apiErr;
          }
        }

        setToken(authResult.token);
        setUser(authResult.user);

        // Fetch stats and recent sessions safely without blocking user sign-in on timeout
        try {
          const meData = await getMe();
          if (meData?.user) setUser(meData.user);
          if (meData?.stats) setStats(meData.stats);
          if (meData?.recentSessions) setRecentSessions(meData.recentSessions);
          setMeLoaded(true);
        } catch (meErr) {
          console.warn('[Auth] getMe call failed or timed out — continuing login:', meErr);
        }

        // Sync saved IELTS speaking questions from server in background
        getSavedQuestions()
          .then((res) => {
            const remote = Array.isArray(res?.questions) ? res.questions : [];
            const store = useAppStore.getState();
            const local = store.savedQuestions || [];
            const keyOf = (q: any) => `${q.part}:${q.topicId}:${q.index ?? 0}`;
            const remoteKeys = new Set(remote.map(keyOf));
            const localOnly = local.filter((q: any) => q.topicId && !remoteKeys.has(keyOf(q)));
            if (localOnly.length > 0) {
              localOnly.forEach((q: any) => {
                saveQuestion({
                  part: q.part,
                  topicId: q.topicId,
                  index: q.index ?? 0,
                  topicTitle: q.topicTitle || `Part ${q.part}`,
                  text: q.text || q.question || '',
                }).catch(() => {});
              });
            }
            if (remote.length > 0 || localOnly.length > 0) {
              store.setSavedQuestions([...remote, ...localOnly]);
            }
          })
          .catch(() => {});

        const u = authResult.user;
        const needsOnboarding = !u.hasOnboarded;

        if (needsOnboarding) navigate('onboarding');
        else if (roomCode) navigate('matching', { roomCode });
        else if (wantsMatch) navigate('matching');
        else if (friendIdParam) navigate('friend_chat', { friendId: friendIdParam });
        else navigate('home');
      } catch (err: any) {
        const status = err?.response?.status;
        const serverMsg = err?.response?.data?.error || err?.response?.data?.message;
        const code = err?.response?.data?.code;

        if (import.meta.env.DEV) {
          console.error('Auth error:', status, serverMsg, err);
        }

        // A suspended account gets a plain statement of what happened and who to
        // contact, not a generic "could not sign in" that reads as a bug and sends
        // them round the retry loop forever.
        if (status === 403 || err?.response?.data?.banned) {
          setAppError(translate('auth.banned'));
          return;
        }

        // Telegram hands a mini app it resumed from the background the signature it
        // was launched with, however long ago that was. The person did nothing wrong
        // and nothing is broken — but a reload runs inside that same webview and gets
        // the same stale signature back, so the usual "try again" is a loop with no
        // exit. Closing is what produces a fresh launch, so that is what is offered.
        if (code === 'INITDATA_EXPIRED') {
          setAppError(translate('auth.expired'), 'reopen');
          return;
        }

        if (err?.message?.includes('Telegram')) {
          setAppError(err.message);
        } else if (serverMsg) {
          setAppError(`${translate('auth.error')} (${serverMsg})`);
        } else if (err?.message) {
          setAppError(`${translate('auth.error')} (${err.message})`);
        } else {
          setAppError(translate('auth.error'));
        }
      } finally {
        setAuthLoading(false);
      }
    }

    init();

    return () => {
      window.Telegram?.WebApp?.offEvent?.('themeChanged', applyTheme);
    };
  }, []);

  return { token, user };
}
