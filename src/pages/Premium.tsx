import { useEffect, useRef, useState } from 'react';
import useAppStore from '../store/useAppStore';
import { notifyHaptic, tapHaptic } from '../utils/haptics';
import { getDailyQuota, LEVEL_CODES } from '../lib/utils';
import { getAppReviews, trackEvent } from '../api/endpoints';
import Avatar from '../components/Avatar';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Send,
  Zap,
  Infinity as InfinityIcon,
  Star,
  SlidersHorizontal,
} from 'lucide-react';

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for WebViews where Clipboard API is restricted
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

const CARD_NUMBER = '9860190110799466';
const CARD_HOLDER = 'Shohruz Isroilov';
/**
 * Premium paketlari (egasi qarori, docs/qarorlar.md 2026-11-30). To'lov kartaga qo'lda bo'lgani uchun
 * paket faqat to'lov xabarida ko'rsatiladi: admin uni o'qib, admin panelda shuncha oy beradi.
 * Uzoq muddat arzonroq: 3 oy ~17%, 6 oy ~26%, 1 yil ~36% tejaydi.
 */
const PLANS = [
  { months: 1, amount: 26000, label: '1 month', discount: '' },
  { months: 3, amount: 65000, label: '3 months', discount: '-17%' },
  { months: 6, amount: 115000, label: '6 months', discount: '-26%', popular: true },
  { months: 12, amount: 199000, label: '1 year', discount: '-36%' },
] as const;

const formatUzs = (n: number) => `${n.toLocaleString('en-US')} UZS`;
const ADMIN_USERNAME = 'Shohruz_Isroilov';

export default function Premium() {
  const [planIdx, setPlanIdx] = useState(0);
  const plan = PLANS[planIdx];
  const AMOUNT_UZS = formatUzs(plan.amount);
  const { user, navigate, screenParams } = useAppStore();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    };
  }, []);
  // Real app rating + latest 20 approved learner reviews slider.
  const [reviews, setReviews] = useState<{ avg: number; total: number; list: any[] } | null>(null);
  const reviewSliderRef = useRef<HTMLDivElement | null>(null);

  function scrollReviews(dir: -1 | 1) {
    const el = reviewSliderRef.current;
    if (!el) return;
    tapHaptic('light');
    const step = Math.max(240, Math.round(el.clientWidth * 0.85));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  }

  useEffect(() => {
    let cancelled = false;
    getAppReviews(30)
      .then((d) => {
        const total = Number(d?.stats?.total || 0);
        if (cancelled || total === 0) return;
        const list = (d?.reviews || [])
          .filter((r: any) => Boolean(r.comment?.trim()))
          .slice(0, 20);
        setReviews({ avg: Number(d.stats.avg_rating || 0), total, list });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const back = () => navigate(screenParams?.from || 'home');
  useTelegramBackButton(back);

  useEffect(() => {
    trackEvent('premium_view', { from: screenParams?.from || 'unknown' });
  }, []);

  async function handleCopyCard() {
    tapHaptic('light');
    const ok = await copyText(CARD_NUMBER);
    if (!ok) {
      notifyHaptic('error');
      return;
    }
    notifyHaptic('success');
    setCopied(true);
    if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  }

  function handleSendReceipt() {
    tapHaptic('medium');
    const name =
      user?.displayName ||
      [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
      'User';
    const cleanUsername = user?.username ? user.username.replace(/^@/, '') : '';
    const usernamePart = cleanUsername ? ` (@${cleanUsername})` : '';

    const msg = encodeURIComponent(
      `Hello! I sent ${plan.amount.toLocaleString('en-US')} UZS for Tiloch Premium (${plan.label}).\n\n👤 Name: ${name}${usernamePart}\n\nHere is my payment receipt:`
    );
    const url = `https://t.me/${ADMIN_USERNAME}?text=${msg}`;
    const wa = (window as any).Telegram?.WebApp;
    if (wa?.openTelegramLink) {
      wa.openTelegramLink(url);
    } else {
      window.open(url, '_blank');
    }
  }

  const { isPremium, dailyLimit, isUnlimited } = getDailyQuota(user);
  const freeMins = dailyLimit > 0 ? dailyLimit : 15;
  const expiryStr = user?.premiumUntil
    ? new Date(user.premiumUntil).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  return (
    <div className="prem-page">
      {/* Header — mockup 10._premium_paywall: round back button + "Tiloch VIP" */}
      <div className="prem-topbar">
        <button type="button" className="prem-back" onClick={() => { tapHaptic('light'); back(); }} aria-label={"Back"}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="prem-topbar-title flex-1">{'Tiloch VIP'}</h1>
        {reviews && (
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-vip-border text-vip text-xs font-semibold tabular-nums shrink-0">
            <Star size={14} className="fill-[var(--vip-text)]" aria-hidden="true" />
            {`${reviews.avg.toFixed(1)} · ${reviews.total}`}
          </span>
        )}
      </div>

      <div className="prem-scroll">
        {/* VIP hero. Only real Premium benefits are listed (docs/qarorlar.md):
            no daily limit, gender + top-rated filters, priority matching, crown badge. */}
        <section className="prem-hero">
          <h2 className="prem-hero__title">
            {isPremium ? 'Your VIP is active' : 'Speak without daily limits'}
          </h2>
          {isPremium && expiryStr ? (
            <p className="prem-hero__sub">{`Active until ${expiryStr}. Pick a plan below anytime to extend.`}</p>
          ) : null}
          <ul className="flex flex-col gap-1.5">
            <li className="prem-hero__item">
              <InfinityIcon size={17} className="text-accent-cyan shrink-0" />
              <span>{isUnlimited && !isPremium ? 'Unlimited 1-on-1 speaking every day' : `Unlimited calls (no ${freeMins}m daily limit)`}</span>
            </li>
            {/* Same-gender + Top-rated filters became Premium-only on 2026-12-02 (docs/qarorlar.md);
                the server enforces it in start_matching. */}
            <li className="prem-hero__item">
              <SlidersHorizontal size={17} className="text-vip shrink-0" />
              <span>{'Same-gender & Top-rated partner filters'}</span>
            </li>
            <li className="prem-hero__item">
              <Zap size={17} className="text-success shrink-0" />
              <span>{'Priority matching + gold VIP badge'}</span>
            </li>
          </ul>
        </section>

        {/* 1. Choose plan — the chosen plan sets the amount and the receipt message */}
        <section className="flex flex-col gap-2">
          <h2 className="eyebrow px-1">{isPremium ? '1. Extend plan' : '1. Choose plan'}</h2>
          <div role="radiogroup" aria-label={"Choose a plan"} className="grid grid-cols-2 gap-2">
            {PLANS.map((p, i) => {
              const on = planIdx === i;
              const perMonth = Math.round(p.amount / p.months);
              return (
                <button
                  key={p.months}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    tapHaptic('light');
                    setPlanIdx(i);
                  }}
                  className={`relative rounded-xl p-3 sm:p-3.5 flex flex-col items-start gap-1 text-left transition-colors min-w-0 ${
                    on ? 'border-2 border-vip-border bg-surface-2' : 'border border-border bg-surface'
                  }`}
                >
                  {on && <CheckCircle2 size={17} className="absolute top-2.5 right-2.5 text-vip" aria-hidden="true" />}
                  <div className="flex items-center gap-1.5 flex-wrap pr-5">
                    <span className={`text-xs font-bold uppercase tracking-wide ${on ? 'text-vip' : 'text-content-secondary'}`}>
                      {p.label}
                    </span>
                    {p.discount && (
                      <span className="px-1.5 py-0.5 rounded bg-success-soft text-success text-[10px] font-bold leading-none">
                        {p.discount}
                      </span>
                    )}
                  </div>
                  <span className="text-base sm:text-lg font-bold text-content tabular-nums leading-tight">
                    {formatUzs(p.amount)}
                  </span>
                  <span className="text-[11px] text-content-tertiary tabular-nums">
                    {p.months === 1 ? 'Monthly plan' : `~${formatUzs(perMonth)} / mo`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Pay & send receipt */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="eyebrow">{'2. Pay & send receipt'}</h2>
            <span className="text-sm font-bold text-vip tabular-nums">{AMOUNT_UZS}</span>
          </div>
          <div className="rounded-xl bg-surface border border-border p-3.5 sm:p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-content-tertiary">
                  {'Humo card'}
                </span>
                <span className="text-sm sm:text-base font-bold text-content tabular-nums tracking-tight">
                  {CARD_NUMBER.replace(/(\d{4})/g, '$1 ').trim()}
                </span>
                <span className="text-xs sm:text-sm text-content-secondary truncate">{CARD_HOLDER}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyCard}
                className={`prem-copy-btn ${copied ? 'copied' : ''}`}
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="flex flex-col gap-1 pt-2.5 border-t border-border text-xs sm:text-sm text-content-secondary leading-snug">
              <span>{`1. Copy card & transfer ${AMOUNT_UZS}.`}</span>
              <span>
                {`2. Tap “Send receipt” below to attach screenshot to `}
                <span className="text-accent-cyan font-semibold">@{ADMIN_USERNAME}</span>.
              </span>
            </div>
          </div>
        </section>

        {/* Latest 20 learner reviews slider */}
        {reviews && reviews.list.length > 0 && (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="eyebrow">{'Learner reviews'}</h2>
              {reviews.list.length > 1 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollReviews(-1)}
                    aria-label="Previous review"
                    className="w-8 h-8 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content-secondary active:scale-95 transition-transform"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollReviews(1)}
                    aria-label="Next review"
                    className="w-8 h-8 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content-secondary active:scale-95 transition-transform"
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div
              ref={reviewSliderRef}
              className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {reviews.list.map((rev: any, idx: number) => {
                const name = rev.display_name || 'Learner';
                return (
                  <article
                    key={rev.id || `${idx}-${name}`}
                    className="w-[86%] sm:w-[calc((100%-10px)/2)] shrink-0 snap-start rounded-xl bg-surface border border-border p-3.5 sm:p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar
                          name={name}
                          avatarUrl={rev.avatar_url || undefined}
                          size={28}
                          isPremium={Boolean(rev.is_premium)}
                        />
                        <span className="text-sm font-semibold text-content truncate">{name}</span>
                        {rev.level && LEVEL_CODES[rev.level] ? (
                          <span className="shrink-0 px-1.5 py-0.5 rounded bg-surface-2 text-accent-cyan text-[11px] font-semibold">
                            {LEVEL_CODES[rev.level]}
                          </span>
                        ) : null}
                      </div>
                      <span className="text-xs font-bold text-vip tabular-nums shrink-0">
                        {`${Number(rev.rating).toFixed(1)} ★`}
                      </span>
                    </div>
                    <p className="text-sm text-content-secondary leading-relaxed text-pretty">
                      {`“${String(rev.comment).trim()}”`}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Footer CTA */}
      <div className="px-3 pt-2.5 pb-[calc(14px+var(--safe-bottom))] bg-bg border-t border-border shrink-0 max-w-[680px] w-full mx-auto">
        <button type="button" className="prem-cta-btn" onClick={handleSendReceipt}>
          <Send size={19} />
          <span>{`${isPremium ? 'Extend VIP' : 'Send receipt'} · ${AMOUNT_UZS}`}</span>
        </button>
      </div>

      <style>{`
        .prem-page {
          display: flex; flex-direction: column;
          flex: 1 1 0%; min-height: 0; width: 100%; overflow: hidden;
          background: var(--bg); color: var(--text-primary);
        }
        /* Yuqori panel — mockup 10._premium_paywall: dumaloq orqaga tugmasi + katta sarlavha, chegarasiz. */
        .prem-topbar {
          display: flex; align-items: center; gap: var(--space-3);
          padding: calc(var(--space-3) + var(--safe-top)) var(--space-3) var(--space-2);
          background: var(--bg);
          flex-shrink: 0; z-index: 10;
        }
        .prem-back {
          width: 44px; height: 44px; border-radius: 50%; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          background: var(--surface); border: 1px solid var(--border);
          color: var(--text-primary);
          transition: background var(--t);
        }
        .prem-back:active { background: var(--surface-2); }
        .prem-topbar-title {
          font-size: var(--text-2xl); font-weight: var(--weight-bold); color: var(--text-primary);
          letter-spacing: -0.01em; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .prem-scroll {
          flex: 1 1 0%; min-height: 0; overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-y: contain;
          padding: var(--space-2) var(--space-3) calc(var(--space-6) + var(--safe-bottom));
          display: flex; flex-direction: column; gap: var(--space-3-5, 14px);
          max-width: 680px; margin: 0 auto; width: 100%;
        }
        /* VIP hero: indigo gradient + oltin chiziq. Ikkala uchi ham to'q indigo, shuning uchun
           oq matn yorug' temada ham o'qiladi. */
        .prem-hero {
          position: relative; overflow: hidden;
          text-align: left; display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-2);
          padding: var(--space-4); border-radius: var(--radius-xl, 20px);
          background: linear-gradient(135deg, var(--brand), var(--brand-active));
          border: 1px solid var(--vip-border);
          color: var(--on-brand);
          flex-shrink: 0; width: 100%;
        }
        .prem-hero__item {
          display: flex; align-items: center; gap: var(--space-2);
          font-size: var(--text-sm); color: var(--on-brand); opacity: 0.92;
        }
        .prem-hero__title {
          font-size: var(--text-xl); font-weight: var(--weight-bold); line-height: 1.25; margin: 0;
          color: var(--on-brand);
        }
        .prem-hero__sub {
          font-size: var(--text-sm); color: var(--on-brand); opacity: 0.88; line-height: 1.5; margin: 0;
        }
        .prem-copy-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: var(--space-1-5);
          background: var(--primary-subtle); color: var(--primary); flex-shrink: 0;
          min-height: 44px; padding: 0 var(--space-3-5, 14px); border-radius: var(--radius-full); border: 1px solid var(--primary);
          font-size: var(--text-sm); font-weight: var(--weight-bold);
          transition: transform var(--t), background var(--t); white-space: nowrap;
        }
        .prem-copy-btn.copied { background: var(--success-bg); color: var(--success); border-color: var(--success); }
        .prem-copy-btn:active { transform: scale(0.97); }
        .prem-cta-btn {
          width: 100%; min-height: 48px; border-radius: var(--radius-full);
          display: flex; align-items: center; justify-content: center; gap: var(--space-2);
          font-size: var(--text-base); font-weight: var(--weight-bold);
          background: var(--brand); color: var(--on-brand);
          transition: transform var(--t), background var(--t);
        }
        .prem-cta-btn:active { transform: scale(0.98); background: var(--brand-active); }
      `}</style>
    </div>
  );
}
