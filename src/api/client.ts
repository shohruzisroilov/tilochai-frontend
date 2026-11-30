import axios, { InternalAxiosRequestConfig } from 'axios';
import useAppStore from '../store/useAppStore';
import { translate } from '../i18n';

/**
 * Dev'da Vite proxy ('/api' -> localhost:3001), production'da VITE_API_URL.
 *
 * Ilgari fallback to'g'ridan-to'g'ri production domenga ketardi — ya'ni VITE_API_URL
 * o'rnatilmagan dev build jimgina real foydalanuvchilar ma'lumotiga yozardi.
 */
function resolveBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  if (configured) return configured;

  if (import.meta.env.PROD) {
    // vite.config.ts fails the build when this is missing, so reaching here means
    // something bypassed it. Complain loudly, but fall back to same-origin rather
    // than throwing at module scope — a throw here renders a blank page before the
    // ErrorBoundary can mount.
    console.error(
      '[api] VITE_API_URL is not set in this production build. Falling back to same-origin /api.'
    );
  }

  return '/api';
}

export const BASE_URL = resolveBaseUrl();

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 25000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAppStore.getState().token;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _authRetried?: boolean };

/**
 * One sign-in shared by every request that hit 401 at the same moment.
 *
 * Screens fire several requests at once; without sharing, an expired token would
 * trigger one /auth/telegram call per request.
 */
let reauthInFlight: Promise<void> | null = null;

function reauthenticate(): Promise<void> {
  if (!reauthInFlight) {
    reauthInFlight = (async () => {
      const initData = window.Telegram?.WebApp?.initData;
      if (!initData) throw new Error('no initData');
      const { data } = await api.post('/auth/telegram', { initData }, {
        // Marked so a 401 from the sign-in itself is not retried into a loop.
        _authRetried: true,
      } as RetriableConfig);
      const store = useAppStore.getState();
      store.setToken(data.token);
      store.setUser(data.user);
    })().finally(() => {
      reauthInFlight = null;
    });
  }
  return reauthInFlight;
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const status = err.response?.status;
    const config = err.config as RetriableConfig | undefined;

    // The launch sign-in reports its own failures (useAuth), so it is left alone here.
    const isSignIn = config?.url?.includes('/auth/telegram');

    if (status === 401 && config && !config._authRetried && !isSignIn) {
      // The session token expired (it lives seven days) or the server's secret was
      // rotated. This used to clear token and user and rely on useAuth() to sign in
      // again — but useAuth runs once per launch, so the person was left on a screen
      // with no user and nothing working. Sign in again from Telegram's initData and
      // replay the request, so most people never notice.
      config._authRetried = true;
      try {
        await reauthenticate();
        return api(config);
      } catch (reauthErr: any) {
        // The launch signature itself is too old (the app sat in the background) or
        // there is none. Only reopening the app gets a fresh one, so say that rather
        // than leaving a blank screen.
        const store = useAppStore.getState();
        const expired = reauthErr?.response?.data?.code === 'INITDATA_EXPIRED';
        store.setToken(null);
        store.setUser(null);
        store.setAppError(
          translate(undefined, expired ? 'auth.expired' : 'auth.error'),
          expired ? 'reopen' : 'reload'
        );
        return Promise.reject(err);
      }
    }

    // A ban now takes effect on the next request rather than the next sign-in, so it
    // can land mid-session. Without this the user just watched every screen fail with
    // no explanation. Say what happened once, and stop the session.
    if (status === 403 && err.response?.data?.banned) {
      // Matn foydalanuvchi o'chirilishidan oldin olinadi: til darajaga qarab tanlanadi.
      const message = translate(undefined, 'auth.banned');
      const store = useAppStore.getState();
      store.clearSession();
      store.setToken(null);
      store.setUser(null);
      store.setAppError(message);
    }

    return Promise.reject(err);
  }
);

export default api;
