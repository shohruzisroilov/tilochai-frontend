/**
 * Xatolarni kuzatish (Sentry). VITE_SENTRY_DSN berilmasa o'chiq: hech narsa yuborilmaydi.
 *
 * Maxfiylik: Telegram Mini App URL'ining hash/query qismida foydalanuvchining imzolangan
 * ma'lumoti (tgWebAppData, initData) bor. U Sentry'ga ketmasin, shuning uchun har bir hodisa va
 * navigatsiya breadcrumb'idagi URL'dan hash va query olib tashlanadi. IP va cookie
 * standart holatda yuborilmaydi; performance tracing o'chiq (bepul tarif kvotasi xatolarga qolsin).
 *
 * SDK dinamik yuklanadi (`sentryClient.ts` orqali). DSN berilganda statik import birinchi
 * ochilish chunk'ini 42 kB dan 75 kB ga (gzip) oshirardi: ilova ekrani SDK yuklanguncha
 * kutardi. Endi SDK alohida ~33 kB chunk bo'lib ilova bilan parallel yuklanadi, jami hajm
 * o'zgarmaydi. DSN yo'q build'da SDK bundle'ga umuman kirmaydi. Narxi: SDK yuklanguncha
 * (bir necha yuz ms) bo'lgan global xato Sentry'ga tushmaydi; captureError chaqiruvlari
 * esa yo'qolmaydi, SDK tayyor bo'lgach yuboriladi.
 */
type SentryModule = typeof import('./sentryClient');

const stripUrl = (url?: string) => (url ? url.split('#')[0].split('?')[0] : url);

let sentryReady: Promise<SentryModule | null> = Promise.resolve(null);

export function initSentry(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;
  sentryReady = import('./sentryClient')
    .then((Sentry) => {
      Sentry.init({
        dsn,
        environment: import.meta.env.MODE,
        release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
        tracesSampleRate: 0,
        initialScope: { tags: { app: 'tiloch-app' } },
        beforeSend(event) {
          if (event.request?.url) event.request.url = stripUrl(event.request.url);
          if (event.request) delete event.request.query_string;
          return event;
        },
        beforeBreadcrumb(crumb) {
          if (crumb.data?.url) crumb.data.url = stripUrl(String(crumb.data.url));
          if (crumb.data?.from) crumb.data.from = stripUrl(String(crumb.data.from));
          if (crumb.data?.to) crumb.data.to = stripUrl(String(crumb.data.to));
          return crumb;
        },
      });
      return Sentry;
    })
    // A blocked or failed chunk must not take the app down with it.
    .catch(() => null);
}

export function captureError(error: unknown, extra?: Record<string, unknown>): void {
  if (!import.meta.env.VITE_SENTRY_DSN) return;
  void sentryReady.then((Sentry) =>
    Sentry?.captureException(error, extra ? { extra } : undefined)
  );
}
