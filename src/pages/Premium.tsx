import { useEffect, useState } from 'react';
import useAppStore from '../store/useAppStore';
import { notifyHaptic, tapHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';
import { trackEvent } from '../api/endpoints';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  Copy,
  Check,
  Send,
  Users,
  Sparkles,
  Zap,
  ChevronDown,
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
const MONTHLY_UZS = formatUzs(PLANS[0].amount);
const ADMIN_USERNAME = 'Shohruz_Isroilov';

export default function Premium() {
  const [planIdx, setPlanIdx] = useState(0);
  const plan = PLANS[planIdx];
  const AMOUNT_UZS = formatUzs(plan.amount);
  const { user, navigate, screenParams } = useAppStore();
  const [copied, setCopied] = useState(false);
  const [showRenew, setShowRenew] = useState(false);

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
      {/* Top Bar */}
      <div className="prem-topbar">
        <button type="button" className="prem-back" onClick={() => { tapHaptic('light'); back(); }} aria-label={"Back"}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="prem-topbar-title flex-1">{'Premium'}</h1>
      </div>

      <div className="prem-scroll">
        {/* Header Hero */}
        <div className="prem-hero">
          <div className={`prem-hero__badge ${isPremium ? 'prem-hero__badge--active' : ''}`}>
            {isPremium ? (
              <Crown size={16} className="text-vip" />
            ) : (
              <Sparkles size={16} className="prem-sparkle" />
            )}
            <span>{isPremium ? 'Premium is on' : 'Choose your plan'}</span>
          </div>
          <h2 className="prem-hero__title">
            {isPremium ? 'No limits for you' : 'Speak as much as you want'}
          </h2>
          <p className="prem-hero__sub">
            {isPremium
              ? expiryStr
                ? `Your Premium is active until ${expiryStr}.`
                : 'You can talk without limits and find partners faster.'
              : isUnlimited
                ? `Enjoy unlimited free speaking, or upgrade for priority matching (${MONTHLY_UZS}/month).`
                : `The more you speak, the faster you grow. ${freeMins} minutes a day are free. Premium has no limit: ${MONTHLY_UZS}/month.`}
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="prem-cards-grid">
          {/* FREE PLAN — shown only for non-premium users */}
          {!isPremium && (
            <div className="prem-tier-card prem-tier-card--free">
              <div className="prem-tier-header">
                <div>
                  <span className="prem-tier-tag">{"Free Plan"}</span>
                  <h3 className="prem-tier-name">{"Free"}</h3>
                </div>
                <div className="prem-tier-price">
                  <span className="prem-tier-amount">0</span>
                  <span className="prem-tier-period">{'UZS'}</span>
                </div>
              </div>

              <ul className="prem-features-list">
                <li>
                  <CheckCircle2 size={16} className="prem-feat-icon text-success" />
                  <span>
                    {isUnlimited ? (
                      <>{'Unlimited free speaking right now'}</>
                    ) : (
                      <><strong>{`${freeMins} free minutes`}</strong> {'every day'}</>
                    )}
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={16} className="prem-feat-icon text-success" />
                  <span>{"Real people, not bots"}</span>
                </li>
                <li>
                  <Users size={16} className="prem-feat-icon text-accent-cyan" />
                  <span>{'Invite a friend: you both get +15 minutes'}</span>
                </li>
              </ul>

              <button
                type="button"
                className="prem-tier-btn prem-tier-btn--free"
                onClick={() => {
                  tapHaptic('light');
                  navigate('invite', { from: 'premium' });
                }}
              >
                <Users size={16} />
                <span>{"Invite a friend (+15 min)"}</span>
              </button>
            </div>
          )}

          {/* PREMIUM PLAN */}
          <div className="prem-tier-card prem-tier-card--premium">
            <div className="prem-premium-ribbon">
              <Crown size={16} />
              <span>{isPremium ? 'Active Plan' : 'Premium'}</span>
            </div>

            <div className="prem-tier-header">
              <div>
                <span className="prem-tier-tag prem-tier-tag--gold">{"Unlimited"}</span>
                <h3 className="prem-tier-name text-vip flex items-center gap-1.5">
                  <Crown size={20} className="text-vip" /> Premium
                </h3>
              </div>
              <div className="prem-tier-price">
                <span className="prem-tier-amount text-vip">26 000</span>
                <span className="prem-tier-period">{"UZS / month"}</span>
              </div>
            </div>

            <ul className="prem-features-list">
              <li>
                <Zap size={16} className="prem-feat-icon text-vip" />
                <span><strong>{'Unlimited speaking time'}</strong> {'(no daily limit)'}</span>
              </li>
              <li>
                <Zap size={16} className="prem-feat-icon text-vip" />
                <span><strong>{'Priority matching'}</strong> {'— connect faster'}</span>
              </li>
              <li>
                <Crown size={16} className="prem-feat-icon text-vip" />
                <span><strong>{'Crown badge'}</strong> {'on your profile'}</span>
              </li>
              <li>
                <CheckCircle2 size={16} className="prem-feat-icon text-vip" />
                <span>{"Your talk never stops in the middle"}</span>
              </li>
            </ul>

            {isPremium && (
              <button
                type="button"
                className="prem-tier-btn prem-tier-btn--free"
                onClick={() => {
                  tapHaptic('light');
                  setShowRenew((v) => !v);
                }}
              >
                <span>{showRenew ? 'Hide' : 'Extend Premium'}</span>
                <ChevronDown
                  size={16}
                  style={{
                    transform: showRenew ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease',
                  }}
                />
              </button>
            )}

            {(!isPremium || showRenew) && (
              <>
                {/* Paket tanlash: summa karta blokida va to'lov xabarida shu paketdan olinadi */}
                <div role="radiogroup" aria-label={"Choose a plan"} className="grid grid-cols-3 gap-2">
                  {PLANS.map((p, i) => (
                    <button
                      key={p.months}
                      type="button"
                      role="radio"
                      aria-checked={planIdx === i}
                      onClick={() => {
                        tapHaptic('light');
                        setPlanIdx(i);
                      }}
                      className={`relative min-h-[68px] rounded-xl px-2 py-2.5 text-left transition-colors ${
                        planIdx === i
                          ? 'border-2 border-vip-border bg-surface-2'
                          : 'border border-border bg-surface'
                      }`}
                    >
                      <div className={`text-2xs font-bold uppercase tracking-wide ${planIdx === i ? 'text-vip' : 'text-content-secondary'}`}>{p.label}</div>
                      <div className="text-base font-bold text-content tabular-nums">
                        {p.amount.toLocaleString('en-US')}
                      </div>
                      <div className="text-2xs font-bold text-accent-cyan min-h-[14px]">{p.save}</div>
                    </button>
                  ))}
                </div>

                {/* Bank Card Box */}
                <div className="prem-bank-card" onClick={handleCopyCard}>
                  <div className="prem-bank-card__top">
                    <span className="prem-bank-card__chip">Uzcard / Humo</span>
                    <span className="prem-bank-card__badge">{AMOUNT_UZS}</span>
                  </div>

                  <div className="prem-bank-card__num-row">
                    <span className="prem-bank-card__num">
                      {CARD_NUMBER.replace(/(\d{4})/g, '$1 ').trim()}
                    </span>
                  </div>

                  <div className="prem-bank-card__bot">
                    <div>
                      <span className="prem-bank-card__sublabel">{"Card Holder"}</span>
                      <p className="prem-bank-card__holder">{CARD_HOLDER}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyCard();
                      }}
                      className={`prem-copy-btn ${copied ? 'copied' : ''}`}
                    >
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                      <span>{copied ? 'Copied!' : 'Copy Card'}</span>
                    </button>
                  </div>
                </div>

                {/* Instruction Steps */}
                <div className="prem-steps">
                  <div className="prem-step">
                    <span className="prem-step__num">1</span>
                    <p>{'Transfer'} <strong>{AMOUNT_UZS}</strong> {'to the card above'}</p>
                  </div>
                  <div className="prem-step">
                    <span className="prem-step__num">2</span>
                    <p>{"Take a screenshot of your payment receipt"}</p>
                  </div>
                  <div className="prem-step">
                    <span className="prem-step__num">3</span>
                    <p>{'Send the receipt on Telegram to'} <strong>@{ADMIN_USERNAME}</strong></p>
                  </div>
                </div>

                <button
                  type="button"
                  className="prem-cta-btn"
                  onClick={handleSendReceipt}
                >
                  <Send size={20} />
                  <span>{"Send Receipt to Admin"}</span>
                </button>
                <p className="prem-note">
                  {"Premium turns on after the admin checks your receipt (within 24 hours)."}
                </p>
              </>
            )}
          </div>
        </div>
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
          display: flex; flex-direction: column; gap: var(--space-5);
          max-width: 480px; margin: 0 auto; width: 100%;
        }
        /* VIP hero: indigo gradient + oltin chiziq. Ikkala uchi ham to'q indigo, shuning uchun
           oq matn yorug' temada ham o'qiladi. */
        .prem-hero {
          position: relative; overflow: hidden;
          text-align: left; display: flex; flex-direction: column; align-items: flex-start;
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
        .prem-sparkle { color: var(--vip-text); }
        .prem-hero__title {
          font-size: var(--text-xl); font-weight: var(--weight-bold); line-height: 1.25; margin: 0 0 var(--space-2);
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
