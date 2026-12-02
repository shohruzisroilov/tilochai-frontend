import { useEffect, useState } from 'react';
import useAppStore from '../store/useAppStore';
import { notifyHaptic, tapHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';
import { getAppReviews, trackEvent } from '../api/endpoints';
import Avatar from '../components/Avatar';
import { LEVEL_CODES } from '../lib/utils';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Check,
  Send,
  Zap,
  Infinity as InfinityIcon,
  Star,
  SlidersHorizontal,
} from 'lucide-react';

const CARD_NUMBER = '9860190110799466';
const CARD_HOLDER = 'Shohruz Isroilov';
/**
 * Premium paketlari (egasi qarori, docs/qarorlar.md 2026-11-30). To'lov kartaga qo'lda bo'lgani uchun
 * paket faqat to'lov xabarida ko'rsatiladi: admin uni o'qib, admin panelda shuncha oy beradi.
 * Uzoq muddat arzonroq: 3 oy ~17%, 1 yil ~36% tejaydi.
 */
const PLANS = [
  { months: 1, amount: 26000, label: '1 month', save: '' },
  { months: 3, amount: 65000, label: '3 months', save: 'Save 17%' },
  { months: 12, amount: 199000, label: '1 year', save: 'Save 36%' },
] as const;

const formatUzs = (n: number) => `${n.toLocaleString('en-US')} UZS`;
const ADMIN_USERNAME = 'Shohruz_Isroilov';

export default function Premium() {
  const [planIdx, setPlanIdx] = useState(0);
  const plan = PLANS[planIdx];
  const AMOUNT_UZS = formatUzs(plan.amount);
  const { user, navigate, screenParams } = useAppStore();
  const [copied, setCopied] = useState(false);
  // Real app rating + one real learner review (design-reference/10._premium_paywall).
  // Only approved reviews with a comment and 4-5 stars are shown; nothing is invented.
  const [reviews, setReviews] = useState<{ avg: number; total: number; top: any | null } | null>(null);
  useEffect(() => {
    let cancelled = false;
    getAppReviews(10)
      .then((d) => {
        const total = Number(d?.stats?.total || 0);
        if (cancelled || total === 0) return;
        const top = (d?.reviews || []).find((r: any) => Number(r.rating) >= 4 && r.comment?.trim()) || null;
        setReviews({ avg: Number(d.stats.avg_rating || 0), total, top });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const back = () => navigate(screenParams?.from || 'home');
  useTelegramBackButton(back);

  useEffect(() => {
    trackEvent('premium_view', { from: screenParams?.from || 'unknown' });
  }, []);

  function handleCopyCard() {
    tapHaptic('light');
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(CARD_NUMBER).catch(() => { });
      }
    } catch { }
    notifyHaptic('success');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
      `Hello! I sent ${plan.amount.toLocaleString('en-US')} so'm for Tiloch Premium (${plan.label}).\n\n👤 Name: ${name}${usernamePart}\n\nHere is my payment receipt:`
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
            {isPremium ? 'No limits for you' : 'Unlimited talks & full filters'}
          </h2>
          {isPremium && expiryStr ? (
            <p className="prem-hero__sub">{`Your VIP is active until ${expiryStr}.`}</p>
          ) : null}
          <ul className="flex flex-col gap-1.5">
            <li className="prem-hero__item">
              <InfinityIcon size={17} className="text-accent-cyan shrink-0" />
              <span>{isUnlimited && !isPremium ? 'No daily limit' : `No ${freeMins}m daily limit`}</span>
            </li>
            {/* Same-gender + Top-rated filters became Premium-only on 2026-12-02 (docs/qarorlar.md);
                the server enforces it in start_matching. */}
            <li className="prem-hero__item">
              <SlidersHorizontal size={17} className="text-vip shrink-0" />
              <span>{'Gender & Top-Rated filters'}</span>
            </li>
            <li className="prem-hero__item">
              <Zap size={17} className="text-success shrink-0" />
              <span>{'Priority matching + VIP badge'}</span>
            </li>
          </ul>
        </section>

        {/* 1. Choose plan — the chosen plan sets the amount and the receipt message */}
        <section className="flex flex-col gap-2">
          <h2 className="eyebrow px-1">{'1. Choose plan'}</h2>
          <div role="radiogroup" aria-label={"Choose a plan"} className="grid grid-cols-2 gap-2">
            {PLANS.map((p, i) => {
              const on = planIdx === i;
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
                  className={`relative rounded-xl p-4 flex flex-col items-start gap-0.5 text-left transition-colors ${
                    on ? 'border-2 border-vip-border bg-surface-2' : 'border border-border bg-surface'
                  }`}
                >
                  {on && <CheckCircle2 size={18} className="absolute top-2.5 right-2.5 text-vip" aria-hidden="true" />}
                  <span className={`text-xs font-bold uppercase tracking-wide ${on || !p.save ? 'text-vip' : 'text-accent-cyan'}`}>
                    {p.save ? `${p.label} · ${p.save}` : p.label}
                  </span>
                  <span className="text-lg font-bold text-content tabular-nums">{formatUzs(p.amount)}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Pay & send receipt */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="eyebrow">{'2. Pay & send receipt'}</h2>
            <span className="text-sm font-semibold text-vip tabular-nums">{AMOUNT_UZS}</span>
          </div>
          <div className="rounded-xl bg-surface border border-border p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col min-w-0">
                <span className="text-lg font-semibold text-content tabular-nums whitespace-nowrap">
                  {CARD_NUMBER.replace(/(\d{4})/g, '$1 ').trim()}
                </span>
                <span className="text-sm text-content-secondary">{CARD_HOLDER}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyCard}
                className={`prem-copy-btn ${copied ? 'copied' : ''}`}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-sm text-content-secondary pt-2 border-t border-border">
              {'Send the receipt to'} <span className="text-accent-cyan font-semibold">@{ADMIN_USERNAME}</span>
              {'. Premium turns on after the admin checks it (within 24 hours).'}
            </p>
          </div>
        </section>

        {/* One real learner review */}
        {reviews?.top && (
          <article className="rounded-xl bg-surface border border-border p-4 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar name={reviews.top.display_name || 'Learner'} avatarUrl={reviews.top.avatar_url || undefined} size={28} />
              <span className="text-sm font-semibold text-content truncate">
                {reviews.top.display_name || 'Learner'}
                {reviews.top.level && LEVEL_CODES[reviews.top.level] ? ` · ${LEVEL_CODES[reviews.top.level]}` : ''}
              </span>
              <span className="text-xs font-semibold text-vip shrink-0">{`${Number(reviews.top.rating).toFixed(1)} ★`}</span>
            </div>
            <p className="text-sm text-content-secondary">{`“${reviews.top.comment.trim()}”`}</p>
          </article>
        )}
      </div>

      {/* Footer CTA */}
      <div className="px-4 pt-2 pb-[calc(16px+env(safe-area-inset-bottom,0px))] bg-bg shrink-0 max-w-[480px] w-full mx-auto">
        <button type="button" className="prem-cta-btn" onClick={handleSendReceipt}>
          <Send size={20} />
          <span>{`Send receipt · ${AMOUNT_UZS}`}</span>
        </button>
      </div>

      <style>{`
        .prem-page {
          display: flex; flex-direction: column; height: 100%;
          background: var(--bg); color: var(--text-primary);
        }
        /* Yuqori panel — mockup 10._premium_paywall: dumaloq orqaga tugmasi + katta sarlavha, chegarasiz. */
        .prem-topbar {
          display: flex; align-items: center; gap: var(--space-3);
          padding: calc(var(--space-4) + env(safe-area-inset-top, 0px)) var(--space-4) var(--space-2);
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
          letter-spacing: -0.01em;
        }
        .prem-scroll {
          flex: 1; overflow-y: auto;
          padding: var(--space-3) var(--space-4) calc(var(--space-7) + env(safe-area-inset-bottom, 0px));
          display: flex; flex-direction: column; gap: var(--space-4);
          max-width: 480px; margin: 0 auto; width: 100%;
        }
        /* VIP hero: indigo gradient + oltin chiziq. Ikkala uchi ham to'q indigo, shuning uchun
           oq matn yorug' temada ham o'qiladi. */
        .prem-hero {
          position: relative; overflow: hidden;
          text-align: left; display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-2);
          padding: var(--space-5); border-radius: var(--radius-xl, 20px);
          background: linear-gradient(135deg, var(--brand), var(--brand-active));
          border: 1px solid var(--vip-border);
          color: var(--on-brand);
          flex-shrink: 0; width: 100%;
        }
        .prem-hero__badge {
          display: inline-flex; align-items: center; justify-content: center; gap: var(--space-1-5);
          min-height: 28px; padding: 0 var(--space-3); border-radius: var(--radius-full);
          background: rgba(255, 255, 255, 0.14); color: var(--on-brand);
          font-size: var(--text-xs); font-weight: var(--weight-bold);
          margin-bottom: var(--space-3); flex-shrink: 0;
        }
        .prem-hero__badge--active { color: var(--on-brand); }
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
        .prem-cards-grid {
          display: flex; flex-direction: column; gap: var(--space-5);
          width: 100%;
        }
        .prem-tier-card {
          position: relative; border-radius: var(--radius-xl, 20px);
          padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-4);
          background: var(--surface); border: 1px solid var(--border);
          flex-shrink: 0; width: 100%;
        }
        /* Tavsiya etilgan tarif: ajratilgan Premium chegarasi, nur va gradientsiz. */
        .prem-tier-card--premium {
          border: 2px solid var(--vip-border);
        }
        .prem-premium-ribbon {
          position: absolute; top: -12px; right: var(--space-5);
          display: flex; align-items: center; gap: var(--space-1);
          background: var(--surface);
          border: 1px solid var(--vip-border);
          color: var(--vip-text); font-size: var(--text-2xs); font-weight: var(--weight-bold);
          padding: var(--space-1) var(--space-3); border-radius: var(--radius-full);
        }
        .prem-tier-header {
          display: flex; align-items: flex-start; justify-content: space-between;
        }
        .prem-tier-tag {
          font-size: var(--text-2xs); font-weight: var(--weight-bold); text-transform: uppercase;
          letter-spacing: 0.08em; color: var(--text-secondary);
        }
        .prem-tier-tag--gold { color: var(--vip-text); }
        .prem-tier-name {
          font-size: var(--text-lg); font-weight: var(--weight-heavy); margin: 2px 0 0; color: var(--text-primary);
        }
        .prem-tier-price {
          text-align: right; display: flex; flex-direction: column; align-items: flex-end;
        }
        .prem-tier-amount {
          font-size: var(--text-xl); font-weight: var(--weight-heavy); line-height: 1;
          font-variant-numeric: tabular-nums;
          color: var(--text-primary);
        }
        .prem-tier-period {
          font-size: var(--text-2xs); color: var(--text-secondary); font-weight: var(--weight-semi); margin-top: 2px;
        }
        .prem-features-list {
          list-style: none; padding: 0; margin: 0;
          display: flex; flex-direction: column; gap: var(--space-2);
        }
        .prem-features-list li {
          display: flex; align-items: center; gap: var(--space-2);
          font-size: var(--text-sm); color: var(--text-primary); line-height: 1.4;
        }
        .prem-feat-icon { flex-shrink: 0; }
        .prem-tier-btn {
          width: 100%; min-height: 48px; border-radius: var(--radius-full);
          display: flex; align-items: center; justify-content: center; gap: var(--space-2);
          font-size: var(--text-base); font-weight: var(--weight-bold);
          transition: transform var(--t), background var(--t);
        }
        .prem-tier-btn:active { transform: scale(0.98); }
        .prem-tier-btn--free {
          background: var(--surface-2); color: var(--text-primary);
          border: 1px solid var(--border);
        }

        /* To'lov kartasi: ilovadagi boshqa kartalar bilan bir xil yuza. */
        .prem-bank-card {
          border-radius: var(--radius-lg); padding: var(--space-4);
          background: var(--surface);
          border: 1px solid var(--border);
          color: var(--text-primary); display: flex; flex-direction: column; gap: var(--space-3);
          cursor: pointer;
          transition: transform var(--t);
        }
        .prem-bank-card:active { transform: scale(0.99); }
        .prem-bank-card__top {
          display: flex; align-items: center; justify-content: space-between;
        }
        .prem-bank-card__chip {
          font-size: var(--text-2xs); font-weight: var(--weight-bold); letter-spacing: 0.08em;
          color: var(--primary); text-transform: uppercase;
        }
        .prem-bank-card__badge {
          background: var(--surface-3); padding: 2px var(--space-2); border-radius: var(--radius-xs);
          font-size: var(--text-2xs); font-weight: var(--weight-bold); color: var(--text-primary);
        }
        .prem-bank-card__num-row {
          width: 100%; display: flex; align-items: center;
          padding: var(--space-1) 0;
        }
        .prem-bank-card__num {
          font-size: clamp(16px, 5.2vw, 20px); font-weight: var(--weight-heavy);
          font-variant-numeric: tabular-nums;
          letter-spacing: 0.08em; color: var(--text-primary); white-space: nowrap !important;
          word-break: keep-all; flex-shrink: 0;
        }
        .prem-bank-card__bot {
          display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-2);
          padding-top: var(--space-3); border-top: 1px solid var(--border);
          flex-wrap: wrap;
        }
        .prem-bank-card__sublabel {
          font-size: var(--text-2xs); text-transform: uppercase; color: var(--text-tertiary);
          letter-spacing: 0.08em; display: block;
        }
        .prem-bank-card__holder {
          font-size: var(--text-sm); font-weight: var(--weight-bold); color: var(--text-primary); margin: 2px 0 0;
        }
        .prem-copy-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: var(--space-1-5);
          background: var(--primary-subtle); color: var(--primary); flex-shrink: 0;
          min-height: 36px; padding: 0 var(--space-3); border-radius: var(--radius-full); border: 1px solid var(--primary);
          font-size: var(--text-sm); font-weight: var(--weight-bold);
          transition: transform var(--t), background var(--t); white-space: nowrap;
        }
        .prem-copy-btn.copied { background: var(--success-bg); color: var(--success); border-color: var(--success); }
        .prem-copy-btn:active { transform: scale(0.97); }

        .prem-steps {
          display: flex; flex-direction: column; gap: var(--space-2);
          background: var(--surface); padding: var(--space-3) var(--space-4); border-radius: var(--radius-lg);
          border: 1px solid var(--border);
        }
        .prem-step { display: flex; align-items: center; gap: var(--space-3); }
        .prem-step__num {
          width: 22px; height: 22px; border-radius: 50%;
          background: var(--primary-subtle); color: var(--primary);
          display: flex; align-items: center; justify-content: center;
          font-size: var(--text-2xs); font-weight: var(--weight-bold); flex-shrink: 0;
        }
        .prem-step p {
          font-size: var(--text-sm); color: var(--text-secondary); margin: 0; line-height: 1.4;
        }
        .prem-step p strong { color: var(--text-primary); }
        .prem-cta-btn {
          width: 100%; min-height: 48px; border-radius: var(--radius-full);
          display: flex; align-items: center; justify-content: center; gap: var(--space-2);
          font-size: var(--text-base); font-weight: var(--weight-bold);
          background: var(--brand); color: var(--on-brand);
          transition: transform var(--t), background var(--t);
        }
        .prem-cta-btn:active { transform: scale(0.98); background: var(--brand-active); }
        .prem-note {
          font-size: var(--text-xs); color: var(--text-secondary); text-align: center;
          margin: calc(var(--space-2) * -1) 0 0; line-height: 1.4;
        }
      `}</style>
    </div>
  );
}
