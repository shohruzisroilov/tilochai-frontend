import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Headphones, Mic, Phone, Send, Star } from 'lucide-react';
import { BASE_URL } from '../api/client';
import { getLevelCode } from '../lib/utils';

interface PublicLandingProps {
  startParam?: string | null;
}

const BOT_USERNAME = 'tilochaibot';

/**
 * Telegram'dan tashqarida ochilganda ko'rinadigan ochiq sahifa (reklama va qidiruvdan kelganlar).
 * Tuzilishi design-reference/12b._public_landing_web bilan bir xil: header, hero + qo'ng'iroq
 * kartasi, sharhlar va footer.
 *
 * Til: o'zbekcha (egasi qarori 2026-12-11). Ilova va bot inglizcha qoladi (2026-12-01 qarori),
 * lekin bu sahifani Telegram'dan tashqarida yangi odam va ota-ona ochadi: ular qarorni ona
 * tilida qabul qiladi. Namuna savol inglizcha qoladi — u ilova ichida qanday ko'rinishini ko'rsatadi.
 */
const COPY = {
  title: "Speaking imtihoningizga real odam bilan tayyorlaning",
  sub: "Tiloch sizni darajangizga mos (A1–C2) jonli sherik bilan bog'laydi. IELTS va Multilevel formatida mock qiling, har kuni 20:00 da Speaking Hour'ga qo'shiling. Telegram ichida, yuklab olish shart emas, bepul boshlanadi.",
  cta: 'Bepul boshlash',
  ratingOf: (avg: string, total: number) => `${avg} ★ · ${total} ta sharh`,
  previewName: 'Speaking sherik · B1',
  previewStatus: "Jonli ovozli qo'ng'iroq",
  previewLabel: 'Namuna mavzu · Part 2',
  previewQuestion: 'Describe a skill you learned recently that helped you in daily life.',
  stepsTitle: 'Qanday ishlaydi',
  steps: [
    { title: 'Darajangizni tanlang', text: "A1 dan C2 gacha. Sherik sizga mos darajada bo'ladi." },
    { title: 'Real odam bilan gaplashing', text: "Erkin suhbat yoki 11 daqiqalik Mock exam: Part 1, 2, 3 taymer bilan, oxirida sherikdan baho." },
    { title: 'Har kuni 20:00 da Speaking Hour', text: "Hamma bir vaqtda keladi — sherik tez topiladi. Bot 15 daqiqa oldin eslatadi." },
  ],
  online: 'kishi hozir online',
  reviews: "O'quvchilar fikri",
  open: (bot: string) => `@${bot} ni ochish`,
} as const;

/**
 * Haqiqiy reyting va sharhlar (backend GET /public/landing). So'rov xato bersa yoki sharh
 * bo'lmasa, tegishli blok shunchaki ko'rinmaydi.
 */
interface LandingProof {
  rating: { total: number; avg: number | null };
  reviews: Array<{ rating: number; comment: string; name: string; level?: number | null }>;
  online?: number;
}
// Kichik raqam ishonch o'rniga shubha uyg'otadi: onlayn soni shundan boshlab chiqadi.
const ONLINE_MIN = 5;

function TilochBadge() {
  return (
    <span className="w-10 h-10 rounded-full bg-brand border border-border flex items-center justify-center text-on-brand" aria-hidden="true">
      <svg width="20" height="18" viewBox="0 2 52 46" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M 6 5 H 26 Q 29 5 29 8 V 44 Q 29 48 25 48 H 20 Q 16 48 16 44 V 19.5 Q 16 17 13.5 17 H 6 Q 2 17 2 13 V 9 Q 2 5 6 5 Z"
          fill="currentColor"
        />
        <path
          d="M 35 5 H 46 Q 49 5 49 8 V 16 Q 49 19 46 19 H 38.5 L 33.2 24.2 Q 32 25.2 32 23.6 V 8 Q 32 5 35 5 Z"
          fill="var(--accent-cyan)"
        />
      </svg>
    </span>
  );
}

export default function PublicLanding({ startParam }: PublicLandingProps) {
  const c = COPY;

  useEffect(() => {
    document.documentElement.lang = 'uz';
  }, []);

  const [proof, setProof] = useState<LandingProof | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`${BASE_URL}/public/landing`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setProof(d))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);
  const reviews = (proof?.reviews ?? []).slice(0, 20);
  const rating = proof?.rating.avg && proof.rating.total >= 5 ? proof.rating : null;

  function scrollReviews(dir: -1 | 1) {
    const el = sliderRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.85));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  }

  // Reklama havolasidagi start parametri (masalan src_instagram) botga ham o'tadi, shunda
  // landing orqali kelgan foydalanuvchining manbasi ham saqlanadi.
  const safeStart = startParam && /^[A-Za-z0-9_-]{1,64}$/.test(startParam) ? startParam : '';
  const telegramUrl = safeStart
    ? `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(safeStart)}`
    : `https://t.me/${BOT_USERNAME}`;

  return (
    <div className="public-landing min-h-[100dvh] w-full overflow-y-auto bg-bg text-content flex flex-col justify-between">
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 select-none">
          <TilochBadge />
          <span className="font-bold text-xl sm:text-2xl tracking-tight">Tiloch</span>
        </div>
        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 min-h-[44px] px-4 sm:px-5 rounded-full bg-brand text-on-brand font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap active:scale-[0.98] transition-transform"
        >
          <Send size={18} aria-hidden="true" />
          <span>{COPY.open(BOT_USERNAME)}</span>
        </a>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
        <div className="flex flex-col gap-5 min-w-0">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-balance">{c.title}</h1>
          <p className="text-base sm:text-lg text-content-secondary leading-relaxed text-pretty">{c.sub}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-6 rounded-full bg-success-strong text-on-brand font-semibold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.98] transition-transform"
            >
              <Phone size={20} aria-hidden="true" />
              <span>{c.cta}</span>
            </a>
          </div>
          {(rating || (proof?.online ?? 0) >= ONLINE_MIN) && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold text-content-secondary tabular-nums">
              {(proof?.online ?? 0) >= ONLINE_MIN && (
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
                  {proof?.online} {c.online}
                </span>
              )}
              {rating && <span className="text-vip">{c.ratingOf((rating.avg as number).toFixed(1), rating.total)}</span>}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-primary-subtle to-surface border border-border p-5 sm:p-6 flex flex-col gap-5 min-w-0" aria-hidden="true">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-12 h-12 rounded-full bg-surface-2 border border-border flex items-center justify-center text-primary shrink-0">
                <Mic size={22} />
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-sm sm:text-base font-semibold leading-snug">{c.previewName}</span>
                <span className="text-sm text-success whitespace-nowrap">{c.previewStatus}</span>
              </div>
            </div>
            <span className="shrink-0 px-3 py-1 rounded-full bg-success-soft text-success text-xs font-semibold tabular-nums whitespace-nowrap">04:28</span>
          </div>
          <div className="rounded-xl bg-surface border border-border p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-accent-cyan">{c.previewLabel}</span>
            <p className="text-base font-semibold leading-snug">{c.previewQuestion}</p>
          </div>
        </div>
      </main>

      <section aria-labelledby="how-title" className="max-w-6xl w-full mx-auto px-4 sm:px-6 pb-10 flex flex-col gap-3">
        <h2 id="how-title" className="text-sm font-semibold uppercase tracking-wide text-content-secondary">{c.stepsTitle}</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {c.steps.map((step, i) => (
            <li key={step.title} className="rounded-2xl bg-surface border border-border p-4 flex flex-col gap-1.5">
              <span className="text-xs font-bold text-accent-cyan tabular-nums">{`0${i + 1}`}</span>
              <span className="text-base font-semibold text-content">{step.title}</span>
              <span className="text-sm text-content-secondary leading-relaxed">{step.text}</span>
            </li>
          ))}
        </ol>
      </section>

      {reviews.length > 0 && (
        <section aria-label={COPY.reviews} className="max-w-6xl w-full mx-auto px-4 sm:px-6 pb-10 pt-2 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-content-secondary">
              {COPY.reviews}
            </h2>
            {reviews.length > 1 && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollReviews(-1)}
                  aria-label="Oldingi sharhlar"
                  className="w-10 h-10 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content active:scale-95 transition-transform"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollReviews(1)}
                  aria-label="Keyingi sharhlar"
                  className="w-10 h-10 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content active:scale-95 transition-transform"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
          <div
            ref={sliderRef}
            className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {reviews.map((r, idx) => (
              <article
                key={`${idx}-${r.name}-${r.comment.slice(0, 16)}`}
                className="w-[84%] sm:w-[calc((100%-12px)/2)] md:w-[calc((100%-24px)/3)] shrink-0 snap-start p-4 rounded-2xl bg-surface border border-border flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="text-base font-semibold truncate">{r.name}</span>
                    {r.level ? (
                      <span className="shrink-0 px-1.5 py-0.5 rounded bg-surface-2 text-accent-cyan text-xs font-semibold">{getLevelCode(r.level)}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 inline-flex items-center gap-0.5 text-xs font-semibold text-vip tabular-nums" aria-label={`${r.rating} / 5`}>
                    {r.rating.toFixed(1)}
                    <Star size={12} className="fill-current" aria-hidden="true" />
                  </span>
                </div>
                <p className="text-sm text-content-secondary leading-relaxed text-pretty">{r.comment}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 border-t border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-content-secondary">
        <span>© {new Date().getFullYear()} Tiloch</span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <a href="/privacy" className="min-h-[44px] inline-flex items-center text-content-secondary hover:text-content transition-colors">
            Maxfiylik
          </a>
          <a href="/terms" className="min-h-[44px] inline-flex items-center text-content-secondary hover:text-content transition-colors">
            Shartlar
          </a>
          <a
            href="https://t.me/Shohruz_Isroilov"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-content-secondary hover:text-content transition-colors"
          >
            <Headphones size={16} className="text-accent-cyan shrink-0" aria-hidden="true" />
            <span>Yordam: @Shohruz_Isroilov</span>
          </a>
          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center font-semibold text-primary"
          >
            @{BOT_USERNAME}
          </a>
        </div>
      </footer>
    </div>
  );
}
