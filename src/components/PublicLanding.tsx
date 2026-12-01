import { useEffect, useState } from 'react';
import { Mic, Gift, GraduationCap, ShieldCheck, Send, Copy, Check, Star } from 'lucide-react';
import { BASE_URL } from '../api/client';

interface PublicLandingProps {
  startParam?: string | null;
}

const BOT_USERNAME = 'tilochaibot';

/**
 * Telegram'dan tashqarida ochilganda ko'rinadigan ochiq sahifa (reklama va qidiruvdan kelganlar).
 *
 * Ilova va bot kabi faqat ingliz tilida (egasi qarori, 2026-12-01). Matnlar sodda (A1–A2),
 * odamga qaratilgan va faqat ilovada haqiqatan bor narsani va'da qiladi (AI suhbatdosh va
 * IELTS/CEFR mock olib tashlangan, shuning uchun ular tilga olinmaydi).
 */
const COPY = {
  badge: 'Live English practice in Telegram',
  title: 'You know English. Now let’s speak it.',
  sub: 'Many people understand English but are afraid to speak. On Tiloch you talk 1-on-1 with a real person at your level (A1–C2). Mistakes are OK. Everyone here is learning.',
  cta: 'Start free in Telegram',
  copy: 'Copy link',
  copied: 'Link copied',
  under: '15 free minutes every day · Nothing to install',
  featuresLabel: 'Why people like Tiloch',
  features: [
    { title: 'A real person at your level', text: 'From A1 to C2. Voice only, no camera. Questions on the screen help when you don’t know what to say.' },
    { title: 'Free every day', text: '15 free minutes every day. Invite a friend and you both get +15 minutes. Premium has no limit.' },
    { title: 'IELTS Speaking questions', text: 'Part 1, Part 2 (cue card with prep time) and Part 3. Practice the exam with a partner.' },
    { title: 'Safe and friendly', text: 'Girls can talk only with girls. Block anyone in one tap. Liked a partner? Add them as a friend and talk again.' },
  ],
  howTitle: 'How it works',
  steps: [
    { title: `Open @${BOT_USERNAME}`, text: 'Tap Start.' },
    { title: 'Choose your level', text: 'From A1 to C2.' },
    { title: 'Tap “Find a partner”', text: 'Then talk! Questions on the screen help you start.' },
  ],
  faqTitle: 'Questions',
  faq: [
    { q: 'Is Tiloch free?', a: 'Yes. 15 free minutes every day. Invite a friend and you both get +15 minutes. Premium has no limit.' },
    { q: 'My English is weak. Can I use it?', a: 'Yes! Choose A1 and we connect you with other beginners.' },
    { q: 'Do I need to install an app?', a: `No. Tiloch works inside Telegram: @${BOT_USERNAME}.` },
    { q: 'Who will I talk to?', a: 'Other English learners at your level. Not a teacher, a practice partner. You are not alone.' },
    { q: 'Is it safe?', a: 'Calls are voice only. Girls can choose girls only. Block anyone in one tap and you will not meet again.' },
    { q: 'Does it help with IELTS?', a: 'Yes. The app has IELTS Speaking Part 1, 2 and 3 questions. Answer them with a partner.' },
  ],
  proofTitle: 'Tiloch in numbers',
  statUsers: 'learners',
  statTalks: 'live talks',
  statMinutes: 'minutes of English',
  reviewsTitle: 'What learners say',
  ratingOf: (avg: string, total: number) => `${avg} / 5 · ${total} ratings`,
  finalTitle: 'The first 5 minutes are the hardest. Start today.',
  finalCta: 'Start in Telegram',
  previewStatus: 'Live voice call',
  previewLabel: 'IELTS Part 2',
  previewQuestion: 'Describe a skill you learned recently that helped you in daily life.',
} as const;

const FEATURE_ICONS = [
  { Icon: Mic, cls: 'bg-primary-subtle text-primary' },
  { Icon: Gift, cls: 'bg-primary-subtle text-primary' },
  { Icon: GraduationCap, cls: 'bg-primary-subtle text-primary' },
  { Icon: ShieldCheck, cls: 'bg-primary-subtle text-primary' },
];

/**
 * Haqiqiy raqamlar va sharhlar (backend GET /public/landing). Kichik raqam ishonch o'rniga
 * shubha uyg'otadi, shuning uchun statistika faqat 100 dan oshganda chiqadi; sharhlar esa
 * bittasi bo'lsa ham. So'rov xato bersa blok shunchaki ko'rinmaydi.
 */
interface LandingProof {
  stats: { users: number; talks: number; minutes: number };
  rating: { total: number; avg: number | null };
  reviews: Array<{ rating: number; comment: string; name: string }>;
}
const STAT_MIN = 100;
// Tailwind dinamik klass nomini ko'rmaydi, shuning uchun to'liq nomlar yozilgan.
const GRID_COLS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };
const fmtNum = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');

export default function PublicLanding({ startParam }: PublicLandingProps) {
  const [copied, setCopied] = useState(false);
  const c = COPY;

  useEffect(() => {
    document.documentElement.lang = 'en';
  }, []);

  const [proof, setProof] = useState<LandingProof | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`${BASE_URL}/public/landing`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setProof(d))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);
  const statItems = proof
    ? [
        { n: proof.stats.users, label: c.statUsers },
        { n: proof.stats.talks, label: c.statTalks },
        { n: proof.stats.minutes, label: c.statMinutes },
      ].filter((x) => x.n >= STAT_MIN)
    : [];
  const reviews = proof?.reviews ?? [];

  // Reklama havolasidagi start parametri (masalan src_instagram) botga ham o'tadi, shunda
  // landing orqali kelgan foydalanuvchining manbasi ham saqlanadi.
  const safeStart = startParam && /^[A-Za-z0-9_-]{1,64}$/.test(startParam) ? startParam : '';
  const telegramUrl = safeStart
    ? `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(safeStart)}`
    : `https://t.me/${BOT_USERNAME}`;

  function handleCopy() {
    navigator.clipboard?.writeText(telegramUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const primaryCta = (label: string, cls = '') => (
    <a
      href={telegramUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`min-h-[48px] px-6 rounded-full bg-success text-white font-semibold text-base inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform ${cls}`}
    >
      <Send size={18} aria-hidden="true" />
      <span>{label}</span>
    </a>
  );

  return (
    <div className="min-h-[100dvh] w-full overflow-y-auto bg-bg text-content">
      <header className="max-w-5xl mx-auto px-5 sm:px-8 py-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 select-none" aria-label="Tiloch">
          <span className="w-10 h-10 rounded-full bg-brand border border-border flex items-center justify-center text-white" aria-hidden="true">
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
          <span className="font-bold text-xl tracking-tight" aria-hidden="true">Tiloch</span>
        </div>
        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 min-h-[44px] px-5 rounded-full bg-brand text-white font-semibold text-sm inline-flex items-center gap-2 active:scale-[0.98] transition-transform"
        >
          <Send size={16} aria-hidden="true" />
          <span>@{BOT_USERNAME}</span>
        </a>
      </header>

      <main className="max-w-5xl mx-auto px-5 sm:px-8 pb-12 flex flex-col gap-12">
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center pt-2 sm:pt-6">
          <div className="flex flex-col gap-5">
            <div className="self-start inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-xs font-semibold text-content-secondary">
              <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
              <span>{c.badge}</span>
            </div>
            <h1 className="text-[32px] sm:text-5xl font-bold tracking-tight leading-[1.1] text-balance">{c.title}</h1>
            <p className="text-base sm:text-lg text-content-secondary leading-relaxed text-pretty">{c.sub}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {primaryCta(c.cta)}
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[48px] px-5 rounded-full bg-surface border border-border text-content font-semibold text-base inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                <span>{copied ? c.copied : c.copy}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-content-secondary">
              <span>{c.under}</span>
              {proof?.rating.avg && proof.rating.total >= 5 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-vip tabular-nums">
                  <Star size={14} className="fill-current" aria-hidden="true" />
                  {c.ratingOf(proof.rating.avg.toFixed(1), proof.rating.total)}
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-primary-subtle to-surface border border-border p-5 sm:p-6 flex flex-col gap-4" aria-hidden="true">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-12 h-12 rounded-full bg-surface-2 border border-border flex items-center justify-center text-primary shrink-0">
                  <Mic size={22} />
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-base font-semibold truncate">{c.features[0].title}</span>
                  <span className="text-sm text-success">{c.previewStatus}</span>
                </div>
              </div>
              <span className="shrink-0 px-3 py-1 rounded-full bg-success-soft text-success text-xs font-semibold">A1–C2</span>
            </div>
            <div className="rounded-xl bg-surface border border-border p-4 flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-accent-cyan">{c.previewLabel}</span>
              <p className="text-base font-semibold leading-snug">{c.previewQuestion}</p>
            </div>
          </div>
        </section>

        <section aria-label={c.featuresLabel} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {c.features.map((f, i) => {
            const { Icon, cls } = FEATURE_ICONS[i];
            return (
              <div key={f.title} className="flex items-start gap-3 p-5 rounded-2xl bg-surface border border-border">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${cls}`}>
                  <Icon size={19} aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="text-base font-semibold text-content">{f.title}</h2>
                  <p className="text-sm text-content-secondary leading-relaxed">{f.text}</p>
                </div>
              </div>
            );
          })}
        </section>

        {(statItems.length > 0 || reviews.length > 0) && (
          <section aria-labelledby="proof-title" className="flex flex-col gap-4">
            <h2 id="proof-title" className="text-2xl font-bold tracking-tight">
              {statItems.length > 0 ? c.proofTitle : c.reviewsTitle}
            </h2>
            {statItems.length > 0 && (
              <div className={`grid gap-3 ${GRID_COLS[statItems.length] ?? 'grid-cols-3'}`}>
                {statItems.map((x) => (
                  <div key={x.label} className="p-4 rounded-2xl bg-surface border border-border text-center">
                    <div className="text-2xl font-bold tabular-nums text-primary">{fmtNum(x.n)}+</div>
                    <div className="text-xs text-content-secondary">{x.label}</div>
                  </div>
                ))}
              </div>
            )}
            {reviews.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {reviews.map((r) => (
                  <figure key={r.name + r.comment.slice(0, 20)} className="p-5 rounded-2xl bg-surface border border-border flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <figcaption className="text-base font-semibold truncate">{r.name}</figcaption>
                      <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-vip tabular-nums" aria-label={`${r.rating} / 5`}>
                        {r.rating.toFixed(1)}
                        <Star size={12} className="fill-current" aria-hidden="true" />
                      </span>
                    </div>
                    <blockquote className="text-sm text-content-secondary leading-relaxed">“{r.comment}”</blockquote>
                  </figure>
                ))}
              </div>
            )}
          </section>
        )}

        <section aria-labelledby="how-title" className="flex flex-col gap-4">
          <h2 id="how-title" className="text-2xl font-bold tracking-tight">{c.howTitle}</h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {c.steps.map((s, i) => (
              <li key={s.title} className="flex items-start gap-3 p-5 rounded-2xl bg-surface border border-border">
                <span className="w-8 h-8 rounded-full bg-brand text-white text-sm font-bold flex items-center justify-center shrink-0" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold">{s.title}</h3>
                  <p className="text-sm text-content-secondary leading-relaxed">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="faq-title" className="rounded-2xl p-5 sm:p-6 bg-surface border border-border flex flex-col">
          <h2 id="faq-title" className="text-2xl font-bold tracking-tight pb-3">{c.faqTitle}</h2>
          {c.faq.map((item) => (
            <details key={item.q} className="group border-t border-border">
              <summary className="list-none cursor-pointer min-h-[48px] py-3 flex items-center justify-between gap-3 text-base font-semibold">
                <span>{item.q}</span>
                <span className="text-primary text-xl leading-none transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="pb-4 text-sm text-content-secondary leading-relaxed">{item.a}</p>
            </details>
          ))}
        </section>

        <section className="rounded-2xl p-6 sm:p-8 bg-gradient-to-br from-primary-subtle to-surface border border-border text-center flex flex-col items-center gap-5">
          <h2 className="text-2xl font-bold tracking-tight text-balance">{c.finalTitle}</h2>
          {primaryCta(c.finalCta, 'w-full sm:w-auto')}
        </section>
      </main>

      <footer className="max-w-5xl mx-auto px-5 sm:px-8 py-5 border-t border-border flex flex-wrap items-center justify-between gap-3 text-sm text-content-secondary">
        <span>© {new Date().getFullYear()} Tiloch</span>
        <a href={telegramUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary">
          @{BOT_USERNAME}
        </a>
      </footer>
    </div>
  );
}
