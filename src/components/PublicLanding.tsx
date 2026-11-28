import React, { useState } from 'react';
import { Mic, Users, Clapperboard, Send, Copy, Check, ShieldCheck } from 'lucide-react';

interface PublicLandingProps {
  startParam?: string | null;
}

const BOT_USERNAME = 'tilochaibot';

export default function PublicLanding({ startParam }: PublicLandingProps) {
  const [copied, setCopied] = useState(false);

  const safeStart = startParam && /^[A-Za-z0-9_-]{1,64}$/.test(startParam) ? startParam : '';
  const telegramUrl = safeStart
    ? `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(safeStart)}`
    : `https://t.me/${BOT_USERNAME}`;

  function handleCopy() {
    navigator.clipboard?.writeText(telegramUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-y-auto bg-[var(--bg)] text-[var(--text-primary)] px-4 py-8 sm:py-12">
      <div className="max-w-xl mx-auto space-y-8">
        {/* Brand Header */}
        <header className="flex items-center justify-between">
          <div className="inline-flex items-baseline select-none">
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
            <span className="font-extrabold text-[26px] leading-none tracking-[-0.045em] -ml-0.5">iloch.</span>
          </div>

          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-[var(--primary)] hover:underline"
          >
            @{BOT_USERNAME}
          </a>
        </header>

        {/* Value Proposition Hero */}
        <main className="space-y-6">
          <section className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#3813A8] via-[#200B68] to-[#0B337A] border border-purple-500/35 text-white shadow-2xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/30 border border-white/15 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Telegramda jonli speaking amaliyoti</span>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                Ingliz tilida erkin gapirishni bugundan boshlang
              </h1>
              <p className="text-sm text-white/85 leading-relaxed">
                So&lsquo;z va grammatika bilasiz, lekin gapirishga kelganda to&lsquo;xtab qolasizmi? Tilochda o&lsquo;z darajangizga mos haqiqiy suhbatdosh bilan jonli gaplashing va speaking qo&lsquo;rquvini yenging.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[48px] px-5 rounded-full bg-white text-[#350CA8] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform"
              >
                <Send size={16} />
                <span>Telegramda boshlash</span>
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[48px] px-4 rounded-full bg-white/15 border border-white/25 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Nusxalandi' : 'Havolani nusxalash'}</span>
              </button>
            </div>
          </section>

          {/* What Tiloch Offers */}
          <section aria-label="Imkoniyatlar" className="grid grid-cols-1 gap-3">
            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
              <div className="w-10 h-10 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)] flex items-center justify-center shrink-0">
                <Mic size={19} />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Jonli 1-ga-1 suhbatlar</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Darajangizga (A1-C2) mos suhbatdosh bilan ovozli gaplashing. Suhbat mavzulari tayyor, ayollar uchun esa faqat ayollar bilan gaplashish filtri bor.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
              <div className="w-10 h-10 rounded-xl bg-[var(--soft-cyan)] text-[var(--accent-cyan)] flex items-center justify-center shrink-0">
                <Users size={19} />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Sheriklar va ustozlar taxtasi</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  IELTS yoki kundalik muloqot uchun doimiy speaking sherik toping va to&lsquo;g&lsquo;ridan-to&lsquo;g&lsquo;ri Telegramda bog&lsquo;laning.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
              <div className="w-10 h-10 rounded-xl bg-[var(--soft-green)] text-[var(--success)] flex items-center justify-center shrink-0">
                <Clapperboard size={19} />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Qisqa inglizcha videolar (Shorts)</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Jonli talaffuz va kundalik iboralarni darajangizga mos qisqa inglizcha videolar orqali odatga aylantiring.
                </p>
              </div>
            </div>
          </section>

          {/* Compact Trust & FAQ */}
          <section aria-label="Ko'p so'raladigan savollar" className="rounded-2xl p-5 bg-[var(--surface)] border border-[var(--border)] space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              <ShieldCheck size={14} className="text-[var(--primary)]" />
              <span>Ko&lsquo;p so&lsquo;raladigan savollar</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <h3 className="font-bold text-[var(--text-primary)]">Tilochdan foydalanish bepulmi?</h3>
                <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  Ha. Har kuni 15 daqiqa bepul gaplashish vaqti beriladi, do&lsquo;st taklif qilganda esa har bir do&lsquo;st uchun +15 bonus daqiqa qo&lsquo;shiladi. Cheksiz suhbat uchun ixtiyoriy Premium ham mavjud.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-[var(--text-primary)]">Alohida ilova yuklash kerakmi?</h3>
                <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  Yo&lsquo;q. Tiloch to&lsquo;g&lsquo;ridan-to&lsquo;g&lsquo;ri Telegram ichida @{BOT_USERNAME} orqali ochiladi.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-[var(--text-primary)]">Suhbatlar xavfsizmi?</h3>
                <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  Suhbatlar ovozli tarzda boshlanadi, ayollar faqat ayollar bilan gaplashish rejimini yoqishi mumkin va istalgan foydalanuvchini bir bosishda bloklash yoki shikoyat qilish imkoni bor.
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
