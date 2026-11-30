import React, { useEffect, useState } from 'react';
import { Mic, Bot, GraduationCap, ShieldCheck, Send, Copy, Check, Star } from 'lucide-react';
import { BASE_URL } from '../api/client';

interface PublicLandingProps {
  startParam?: string | null;
}

const BOT_USERNAME = 'tilochaibot';

/**
 * Telegram'dan tashqarida ochilganda ko'rinadigan ochiq sahifa (reklama va qidiruvdan kelganlar).
 *
 * Ilovaning o'zi inglizcha (A2), lekin bu sahifani hali ilovani ko'rmagan o'zbek o'quvchi o'qiydi,
 * shuning uchun u o'zbekcha ochiladi va inglizchaga almashtirsa bo'ladi. Matnlar
 * docs/marketing/matnlar.md dan olingan va faqat ilovada haqiqatan bor narsani va'da qiladi
 * (IELTS/CEFR mock olib tashlangan, shuning uchun u tilga olinmaydi).
 */
type Lang = 'uz' | 'en';

const COPY = {
  uz: {
    badge: 'Telegram ichida jonli ingliz tili',
    title: 'Ingliz tilini bilasiz. Endi gapiring.',
    sub: "Ko'pchilik ingliz tilini tushunadi, lekin gapirishga qo'rqadi. Tiloch sizni o'z darajangizdagi (A1–C2) sherik bilan 1-ga-1 ovozli suhbatga ulaydi. Xato qilish mumkin — bu yerda hamma mashq qilyapti.",
    cta: "Telegram'da bepul boshlash",
    copy: 'Havolani nusxalash',
    copied: 'Nusxalandi',
    under: 'Kuniga 15 daqiqa bepul · Yuklab olish shart emas',
    featuresLabel: 'Imkoniyatlar',
    features: [
      { title: 'Jonli sherik, sizning darajangizda', text: "A1 dan C2 gacha. Faqat ovoz — kamera shart emas. Mavzu topolmasangiz, tayyor savollar yordam beradi." },
      { title: "AI suhbatdosh — sherik bo'lmasa ham", text: "Darajangizga mos gapiradi. Suhbat oxirida nechta so'z aytganingizni va daqiqasiga necha so'z gapirganingizni ko'rasiz." },
      { title: 'IELTS Speaking savollari ichida', text: "Part 1, Part 2 (cue card, tayyorlanish vaqti bilan) va Part 3 — sherik bilan imtihon formatida mashq qiling." },
      { title: 'Xavfsiz va qulay', text: "Qizlar \"faqat qizlar bilan\" filtrini yoqishi mumkin. Har qanday odamni bir bosishda bloklaysiz. Yoqqan sherikni do'st qilib, keyin qo'ng'iroq qilasiz." },
    ],
    howTitle: 'Qanday ishlaydi',
    steps: [
      { title: `@${BOT_USERNAME} ni oching`, text: '"Start" tugmasini bosing.' },
      { title: 'Darajangizni tanlang', text: 'A1 dan C2 gacha.' },
      { title: '"Find a partner" ni bosing', text: "Va gaplashing. Hech kim bo'lmasa — AI bilan mashq qiling." },
    ],
    faqTitle: "Ko'p beriladigan savollar",
    faq: [
      { q: 'Tiloch bepulmi?', a: "Ha. Har kuni 15 daqiqa bepul suhbat. Do'stingiz havolangiz orqali qo'shilsa, ikkalangizga +15 daqiqa. Cheksiz gaplashish uchun — Premium." },
      { q: "Ingliz tilim past bo'lsa-chi?", a: "Muammo yo'q. A1 ni tanlasangiz, boshlang'ich darajadagi sherik bilan ulaymiz. AI ham sizning darajangizda gapiradi." },
      { q: 'Ilova yuklab olish kerakmi?', a: `Yo'q. Tiloch Telegram ichida ishlaydi: @${BOT_USERNAME}.` },
      { q: 'Kim bilan gaplashaman?', a: "Ingliz tilini mashq qilayotgan boshqa foydalanuvchilar bilan, darajangizga qarab. O'qituvchi emas — mashq sherigi." },
      { q: 'Xavfsizmi?', a: "Suhbat faqat ovoz bilan. Qizlar faqat qizlar bilan gaplashishni tanlashi mumkin. Yoqmagan odamni bir bosishda bloklaysiz — u sizga qayta tushmaydi." },
      { q: "IELTS'ga tayyorlanishga yordam beradimi?", a: 'Ilovada IELTS Speaking Part 1, 2, 3 savollari bor: sherik yoki AI bilan shu savollarga javob berib mashq qilasiz.' },
    ],
    proofTitle: 'Tiloch raqamlarda',
    statUsers: 'foydalanuvchi',
    statTalks: 'jonli suhbat',
    statMinutes: 'daqiqa ingliz tilida',
    reviewsTitle: 'Foydalanuvchilar fikri',
    ratingOf: (avg: string, total: number) => `${avg} / 5 · ${total} ta baho`,
    finalTitle: 'Bugun birinchi 5 daqiqangizni gapiring.',
    finalCta: "Telegram'da boshlash",
  },
  en: {
    badge: 'Live English speaking in Telegram',
    title: 'You know English. Now speak it.',
    sub: 'Many learners understand English but are afraid to speak. Tiloch connects you 1-on-1 with a partner at your level (A1–C2) for a voice call. Mistakes are OK — everyone here is practicing.',
    cta: 'Start free in Telegram',
    copy: 'Copy link',
    copied: 'Link copied',
    under: '15 free minutes every day · No download',
    featuresLabel: 'Features',
    features: [
      { title: 'A real partner at your level', text: 'A1 to C2. Voice only — no camera needed. Ready questions help when you run out of words.' },
      { title: 'An AI partner when no one is free', text: 'It speaks at your level. After the talk you see how many words you said and your words per minute.' },
      { title: 'IELTS Speaking questions inside', text: 'Part 1, Part 2 (cue card with prep time) and Part 3 — practice the exam format with a partner.' },
      { title: 'Safe and simple', text: 'Girls can choose to talk only with girls. Block anyone in one tap. Add partners you like as friends and call them later.' },
    ],
    howTitle: 'How it works',
    steps: [
      { title: `Open @${BOT_USERNAME}`, text: 'Tap Start.' },
      { title: 'Choose your level', text: 'From A1 to C2.' },
      { title: 'Tap "Find a partner"', text: 'And talk. No one free? Practice with AI.' },
    ],
    faqTitle: 'Common questions',
    faq: [
      { q: 'Is Tiloch free?', a: 'Yes. 15 free minutes every day. When a friend joins with your link, you both get +15 minutes. Premium removes the daily limit.' },
      { q: 'My English is weak. Can I still use it?', a: 'Yes. Choose A1 and we match you with other beginners. The AI also speaks at your level.' },
      { q: 'Do I need to install an app?', a: `No. Tiloch works inside Telegram: @${BOT_USERNAME}.` },
      { q: 'Who will I talk to?', a: 'Other English learners at your level. Not a teacher — a practice partner.' },
      { q: 'Is it safe?', a: 'Calls are voice only. Girls can choose girls only. Block anyone in one tap and you will not meet again.' },
      { q: 'Does it help with IELTS?', a: 'The app has IELTS Speaking Part 1, 2 and 3 questions. Answer them with a partner or the AI.' },
    ],
    proofTitle: 'Tiloch in numbers',
    statUsers: 'learners',
    statTalks: 'live talks',
    statMinutes: 'minutes of English',
    reviewsTitle: 'What learners say',
    ratingOf: (avg: string, total: number) => `${avg} / 5 · ${total} ratings`,
    finalTitle: 'Speak your first 5 minutes today.',
    finalCta: 'Start in Telegram',
  },
} as const;

const FEATURE_ICONS = [
  { Icon: Mic, cls: 'bg-[var(--primary-subtle)] text-[var(--primary)]' },
  { Icon: Bot, cls: 'bg-[var(--soft-cyan)] text-[var(--accent-cyan)]' },
  { Icon: GraduationCap, cls: 'bg-[var(--soft-green)] text-[var(--success)]' },
  { Icon: ShieldCheck, cls: 'bg-[var(--primary-subtle)] text-[var(--primary)]' },
];

const LANG_KEY = 'tiloch.landingLang';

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

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'uz' || saved === 'en') return saved;
  } catch {
    // Saqlash yopiq bo'lsa (maxfiy rejim) standart til ishlatiladi.
  }
  return 'uz';
}

export default function PublicLanding({ startParam }: PublicLandingProps) {
  const [copied, setCopied] = useState(false);
  const [lang, setLang] = useState<Lang>(initialLang);
  const c = COPY[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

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

  function chooseLang(next: Lang) {
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ahamiyatsiz: keyingi safar yana o'zbekcha ochiladi
    }
  }

  function handleCopy() {
    navigator.clipboard?.writeText(telegramUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const primaryCta = (label: string) => (
    <a
      href={telegramUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex-1 min-h-[48px] px-5 rounded-full bg-white text-[#350CA8] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform"
    >
      <Send size={16} aria-hidden="true" />
      <span>{label}</span>
    </a>
  );

  return (
    <div className="min-h-[100dvh] w-full overflow-y-auto bg-[var(--bg)] text-[var(--text-primary)] px-4 py-8 sm:py-12">
      <div className="max-w-xl mx-auto space-y-8">
        <header className="flex items-center justify-between">
          <div className="inline-flex items-baseline select-none" aria-label="Tiloch">
            <svg width="26" height="23" viewBox="0 2 52 46" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path
                d="M 6 5 H 26 Q 29 5 29 8 V 44 Q 29 48 25 48 H 20 Q 16 48 16 44 V 19.5 Q 16 17 13.5 17 H 6 Q 2 17 2 13 V 9 Q 2 5 6 5 Z"
                fill="currentColor"
              />
              <path
                d="M 35 5 H 46 Q 49 5 49 8 V 16 Q 49 19 46 19 H 38.5 L 33.2 24.2 Q 32 25.2 32 23.6 V 8 Q 32 5 35 5 Z"
                fill="#00B2FE"
              />
            </svg>
            <span className="font-extrabold text-[26px] leading-none tracking-[-0.045em] -ml-0.5" aria-hidden="true">iloch.</span>
          </div>

          <div role="group" aria-label="Til / Language" className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs font-bold">
            {(['uz', 'en'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => chooseLang(l)}
                aria-pressed={lang === l}
                className={`min-h-[36px] min-w-[44px] px-3 rounded-full transition-colors ${
                  lang === l ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)]'
                }`}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </header>

        <main className="space-y-8">
          <section className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#3813A8] via-[#200B68] to-[#0B337A] border border-purple-500/35 text-white shadow-2xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/30 border border-white/15 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
              <span>{c.badge}</span>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-[28px] sm:text-4xl font-extrabold tracking-tight leading-tight">{c.title}</h1>
              <p className="text-[15px] text-white/85 leading-relaxed">{c.sub}</p>
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex flex-col sm:flex-row gap-2.5">
                {primaryCta(c.cta)}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-[48px] px-4 rounded-full bg-white/15 border border-white/25 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
                >
                  {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                  <span>{copied ? c.copied : c.copy}</span>
                </button>
              </div>
              <p className="text-xs text-white/75 text-center sm:text-left">{c.under} · @{BOT_USERNAME}</p>
            </div>
          </section>

          <section aria-label={c.featuresLabel} className="grid grid-cols-1 gap-3">
            {c.features.map((f, i) => {
              const { Icon, cls } = FEATURE_ICONS[i];
              return (
                <div key={f.title} className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cls}`}>
                    <Icon size={19} aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-[15px] font-bold text-[var(--text-primary)]">{f.title}</h2>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{f.text}</p>
                  </div>
                </div>
              );
            })}
          </section>

          {(statItems.length > 0 || reviews.length > 0) && (
            <section aria-labelledby="proof-title" className="space-y-3">
              <h2 id="proof-title" className="text-lg font-extrabold tracking-tight">
                {statItems.length > 0 ? c.proofTitle : c.reviewsTitle}
              </h2>
              {statItems.length > 0 && (
                <div className={`grid gap-2.5 ${GRID_COLS[statItems.length] ?? 'grid-cols-3'}`}>
                  {statItems.map((x) => (
                    <div key={x.label} className="p-3.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-center">
                      <div className="text-xl font-extrabold tabular-nums text-[var(--primary)]">{fmtNum(x.n)}+</div>
                      <div className="text-xs text-[var(--text-secondary)] font-semibold">{x.label}</div>
                    </div>
                  ))}
                </div>
              )}
              {proof?.rating.avg && proof.rating.total >= 5 ? (
                <p className="text-sm font-bold text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                  <Star size={15} className="text-amber-400 fill-amber-400" aria-hidden="true" />
                  {c.ratingOf(proof.rating.avg.toFixed(1), proof.rating.total)}
                </p>
              ) : null}
              {reviews.map((r) => (
                <figure key={r.name + r.comment.slice(0, 20)} className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-2">
                  <div className="flex gap-0.5" aria-label={`${r.rating} / 5`}>
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} size={14} className="text-amber-400 fill-amber-400" aria-hidden="true" />
                    ))}
                  </div>
                  <blockquote className="text-sm leading-relaxed">“{r.comment}”</blockquote>
                  <figcaption className="text-xs font-bold text-[var(--text-secondary)]">— {r.name}</figcaption>
                </figure>
              ))}
            </section>
          )}

          <section aria-labelledby="how-title" className="space-y-3">
            <h2 id="how-title" className="text-lg font-extrabold tracking-tight">{c.howTitle}</h2>
            <ol className="space-y-2.5">
              {c.steps.map((s, i) => (
                <li key={s.title} className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
                  <span className="w-8 h-8 rounded-full bg-[var(--primary)] text-white text-sm font-extrabold flex items-center justify-center shrink-0" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-[15px] font-bold">{s.title}</h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="faq-title" className="rounded-2xl p-5 bg-[var(--surface)] border border-[var(--border)] space-y-1">
            <h2 id="faq-title" className="text-lg font-extrabold tracking-tight pb-2">{c.faqTitle}</h2>
            {c.faq.map((item) => (
              <details key={item.q} className="group border-t border-[var(--border)] first-of-type:border-t-0">
                <summary className="list-none cursor-pointer min-h-[44px] py-3 flex items-center justify-between gap-3 text-[15px] font-bold">
                  <span>{item.q}</span>
                  <span className="text-[var(--primary)] text-xl leading-none transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="pb-3 text-sm text-[var(--text-secondary)] leading-relaxed">{item.a}</p>
              </details>
            ))}
          </section>

          <section className="rounded-3xl p-6 bg-gradient-to-br from-[#3813A8] to-[#0B337A] text-white text-center space-y-4">
            <h2 className="text-xl font-extrabold tracking-tight">{c.finalTitle}</h2>
            <div className="flex">{primaryCta(c.finalCta)}</div>
          </section>
        </main>
      </div>
    </div>
  );
}
