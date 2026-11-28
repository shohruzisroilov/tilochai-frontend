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
              <span>Live English speaking inside Telegram</span>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                You know the words. Now give them a voice.
              </h1>
              <p className="text-sm text-white/85 leading-relaxed">
                Most learners understand English long before they dare to speak it. Tiloch pairs you 1-on-1 with someone at your exact level (A1-C2) so every call feels natural, relaxed, and real.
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
                <span>Start Speaking in Telegram</span>
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[48px] px-4 rounded-full bg-white/15 border border-white/25 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </section>

          {/* What Tiloch Offers */}
          <section aria-label="Features" className="grid grid-cols-1 gap-3">
            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
              <div className="w-10 h-10 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)] flex items-center justify-center shrink-0">
                <Mic size={19} />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">1-on-1 Live Voice Calls</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Skip awkward small talk. Get matched to your level (A1-C2) with built-in conversation prompts and a Women-only filter whenever you want it.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
              <div className="w-10 h-10 rounded-xl bg-[var(--soft-cyan)] text-[var(--accent-cyan)] flex items-center justify-center shrink-0">
                <Users size={19} />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Partner Board &amp; Practice Buddies</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Preparing for IELTS or daily fluency? Find steady speaking partners who match your schedule and keep practicing together.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
              <div className="w-10 h-10 rounded-xl bg-[var(--soft-green)] text-[var(--success)] flex items-center justify-center shrink-0">
                <Clapperboard size={19} />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Real-World English Shorts</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Train your ear on natural pronunciation, everyday expressions, and bite-sized English videos curated for learners.
                </p>
              </div>
            </div>
          </section>

          {/* Compact Trust & FAQ */}
          <section aria-label="Frequently asked questions" className="rounded-2xl p-5 bg-[var(--surface)] border border-[var(--border)] space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              <ShieldCheck size={14} className="text-[var(--primary)]" />
              <span>Common Questions</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <h3 className="font-bold text-[var(--text-primary)]">Is Tiloch free?</h3>
                <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  Yes. You get 15 free speaking minutes every day, plus +15 bonus minutes whenever a friend joins through your invite link. Optional Premium removes daily limits.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-[var(--text-primary)]">Do I need to download a separate app?</h3>
                <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  No downloads needed. Tiloch runs right inside Telegram via @{BOT_USERNAME}.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-[var(--text-primary)]">How do you keep calls respectful?</h3>
                <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  Every call starts voice-only, Women-only mode keeps female learners paired together, and one tap blocks or reports anyone immediately.
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
