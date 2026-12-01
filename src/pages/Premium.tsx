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
        <h1 className="prem-topbar-title">{'Premium'}</h1>
        <div style={{ width: 44 }} />
      </div>

      <div className="prem-scroll">
        {/* Header Hero */}
        <div className="prem-hero">
          <div className="prem-hero__glow" />
          <div className={`prem-hero__badge ${isPremium ? 'prem-hero__badge--active' : ''}`}>
            {isPremium ? (
              <Crown size={14} className="text-vip" />
            ) : (
              <Sparkles size={14} className="prem-sparkle" />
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
                  <Users size={16} className="prem-feat-icon text-sky-400" />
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
              <Crown size={12} />
              <span>{isPremium ? 'Active Plan' : 'Premium'}</span>
            </div>

            <div className="prem-tier-header">
              <div>
                <span className="prem-tier-tag prem-tier-tag--gold">{"Unlimited"}</span>
                <h3 className="prem-tier-name text-vip flex items-center gap-1.5">
                  <Crown size={18} className="text-vip" /> Premium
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
                      className={`min-h-[64px] rounded-2xl border px-2 py-2.5 text-center transition-colors ${
                        planIdx === i
                          ? 'border-vip-border bg-vip-soft'
                          : 'border-border bg-surface'
                      }`}
                    >
                      <div className="text-xs font-bold text-content-secondary">{p.label}</div>
                      <div className="text-sm font-extrabold text-content tabular-nums">
                        {p.amount.toLocaleString('en-US')}
                      </div>
                      <div className="text-2xs font-bold text-success min-h-[14px]">{p.save}</div>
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
                      {copied ? <Check size={14} /> : <Copy size={14} />}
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
                  <Send size={18} />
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
        .prem-topbar {
          display: flex; align-items: center; justify-content: space-between;
          padding: calc(12px + env(safe-area-inset-top, 0px)) 16px 12px;
          border-bottom: 1px solid var(--border);
          background: var(--chrome-bg);
          backdrop-filter: blur(20px);
          flex-shrink: 0; z-index: 10;
        }
        .prem-back {
          width: 44px; height: 44px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          color: var(--text-primary); background: transparent;
          border: none; cursor: pointer;
          transition: transform 0.15s, background 0.15s;
        }
        .prem-back:active { transform: scale(0.94); background: var(--surface-2); }
        .prem-topbar-title {
          font-size: var(--text-base); font-weight: 800; color: var(--text-primary);
        }
        .prem-scroll {
          flex: 1; overflow-y: auto;
          padding: 18px 16px calc(48px + env(safe-area-inset-bottom, 0px));
          display: flex; flex-direction: column; gap: 20px;
          max-width: 480px; margin: 0 auto; width: 100%;
        }

        .prem-hero {
          position: relative; overflow: hidden;
          text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
          padding: 24px 16px; border-radius: var(--radius-xl);
          background: var(--surface); border: 1px solid var(--border);
          flex-shrink: 0; width: 100%; box-sizing: border-box;
          min-height: fit-content;
        }
        .prem-hero__glow {
          position: absolute; top: -40px; left: 50%; transform: translateX(-50%);
          width: 220px; height: 110px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(var(--primary-rgb), 0.35) 0%, transparent 70%);
          pointer-events: none;
        }
        .prem-hero__badge {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          padding: 6px 14px; border-radius: var(--radius-full);
          background: rgba(var(--primary-rgb), 0.15); color: var(--primary);
          border: 1px solid rgba(var(--primary-rgb), 0.35);
          font-size: var(--text-xs); font-weight: 700; line-height: 1.3;
          margin-bottom: 12px; flex-shrink: 0;
          box-sizing: border-box;
        }
        .prem-hero__badge--active {
          background: rgba(245, 158, 11, 0.15);
          border-color: rgba(245, 158, 11, 0.45);
          color: var(--vip-text);
        }
        .prem-sparkle { color: var(--vip-text); }
        .prem-hero__title {
          font-size: var(--text-lg); font-weight: 800; line-height: 1.3; margin: 0 0 8px;
          color: var(--text-primary);
        }
        .prem-hero__sub {
          font-size: var(--text-sm); color: var(--text-secondary); line-height: 1.5; margin: 0;
          max-width: 320px;
        }

        .prem-cards-grid {
          display: flex; flex-direction: column; gap: 18px;
          width: 100%;
        }

        .prem-tier-card {
          position: relative; border-radius: var(--radius-xl);
          padding: 20px; display: flex; flex-direction: column; gap: 16px;
          background: var(--surface); border: 1px solid var(--border);
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
          flex-shrink: 0; width: 100%; box-sizing: border-box;
        }
        .prem-tier-card--premium {
          border: 2px solid rgba(245, 158, 11, 0.6);
          background: linear-gradient(180deg, rgba(245, 158, 11, 0.05) 0%, var(--surface) 35%);
          box-shadow: 0 12px 40px rgba(245, 158, 11, 0.15);
        }

        .prem-premium-ribbon {
          position: absolute; top: -11px; right: 20px;
          display: flex; align-items: center; gap: 5px;
          background: linear-gradient(135deg, var(--vip-text), var(--vip-text));
          color: #000; font-size: var(--text-2xs); font-weight: 800;
          padding: 4px 12px; border-radius: var(--radius-full);
          box-shadow: 0 4px 12px rgba(245, 158, 11, 0.4);
        }

        .prem-tier-header {
          display: flex; align-items: flex-start; justify-content: space-between;
        }
        .prem-tier-tag {
          font-size: var(--text-2xs); font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.5px; color: var(--text-secondary);
        }
        .prem-tier-tag--gold {
          color: var(--vip-text);
        }
        .prem-tier-name {
          font-size: var(--text-lg); font-weight: 800; margin: 2px 0 0; color: var(--text-primary);
        }
        .prem-tier-price {
          text-align: right; display: flex; flex-direction: column; align-items: flex-end;
        }
        .prem-tier-amount {
          font-size: var(--text-xl); font-weight: 900; line-height: 1; font-family: monospace;
          color: var(--text-primary);
        }
        .prem-tier-period {
          font-size: var(--text-2xs); color: var(--text-secondary); font-weight: 600; margin-top: 2px;
        }

        .prem-features-list {
          list-style: none; padding: 0; margin: 0;
          display: flex; flex-direction: column; gap: 10px;
        }
        .prem-features-list li {
          display: flex; align-items: center; gap: 10px;
          font-size: var(--text-sm); color: var(--text-primary); line-height: 1.4;
        }
        .prem-feat-icon { flex-shrink: 0; }

        .prem-tier-btn {
          width: 100%; height: 46px; border-radius: var(--radius-md);
          display: flex; align-items: center; justify-content: center; gap: 8px;
          font-size: var(--text-sm); font-weight: 700; border: none; cursor: pointer;
          transition: transform 0.15s, opacity 0.15s;
        }
        .prem-tier-btn:active { transform: scale(0.98); }
        .prem-tier-btn--free {
          background: var(--surface-2); color: var(--text-primary);
          border: 1px solid var(--border);
        }

        /* Bank card visual */
        .prem-bank-card {
          border-radius: var(--radius-lg); padding: 18px 20px;
          background: linear-gradient(135deg, #181829 0%, #1c2638 50%, #1e1b4b 100%);
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #FFF; display: flex; flex-direction: column; gap: 14px;
          box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4);
          cursor: pointer;
          transition: transform 0.15s ease;
        }
        .prem-bank-card:active {
          transform: scale(0.99);
        }
        .prem-bank-card__top {
          display: flex; align-items: center; justify-content: space-between;
        }
        .prem-bank-card__chip {
          font-size: var(--text-2xs); font-weight: 800; letter-spacing: 0.5px;
          color: var(--accent-cyan); text-transform: uppercase;
        }
        .prem-bank-card__badge {
          background: rgba(255, 255, 255, 0.14); padding: 3px 10px; border-radius: var(--radius-sm);
          font-size: var(--text-2xs); font-weight: 700; color: #FFF;
        }
        .prem-bank-card__num-row {
          width: 100%; display: flex; align-items: center;
          padding: 4px 0;
        }
        .prem-bank-card__num {
          font-family: monospace; font-size: clamp(16px, 5.2vw, 20px); font-weight: 900;
          letter-spacing: 2px; color: #FFF; white-space: nowrap !important;
          word-break: keep-all; flex-shrink: 0;
          text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
        }
        .prem-bank-card__bot {
          display: flex; align-items: flex-end; justify-content: space-between; gap: 10px;
          padding-top: 10px; border-top: 1px solid rgba(255, 255, 255, 0.12);
          flex-wrap: wrap;
        }
        .prem-bank-card__sublabel {
          font-size: var(--text-2xs); text-transform: uppercase; color: rgba(255, 255, 255, 0.5);
          letter-spacing: 0.5px; display: block;
        }
        .prem-bank-card__holder {
          font-size: var(--text-sm); font-weight: 700; color: #FFF; margin: 2px 0 0;
        }
        .prem-copy-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          background: var(--brand); color: #FFF; border: none; flex-shrink: 0;
          padding: 8px 14px; border-radius: var(--radius-sm); font-size: var(--text-xs); font-weight: 700;
          cursor: pointer; transition: all 0.15s; white-space: nowrap;
          box-shadow: 0 4px 12px rgba(var(--primary-rgb), 0.35);
        }
        .prem-copy-btn.copied { background: var(--success); }
        .prem-copy-btn:active { transform: scale(0.94); }

        /* Instruction steps */
        .prem-steps {
          display: flex; flex-direction: column; gap: 8px;
          background: var(--surface-2); padding: 12px 14px; border-radius: var(--radius-md);
          border: 1px solid var(--border);
        }
        .prem-step {
          display: flex; align-items: center; gap: 10px;
        }
        .prem-step__num {
          width: 20px; height: 20px; border-radius: 50%;
          background: rgba(245, 158, 11, 0.2); color: var(--vip-text);
          display: flex; align-items: center; justify-content: center;
          font-size: var(--text-2xs); font-weight: 800; flex-shrink: 0;
        }
        .prem-step p {
          font-size: var(--text-xs); color: var(--text-secondary); margin: 0; line-height: 1.4;
        }
        .prem-step p strong { color: var(--text-primary); }

        .prem-cta-btn {
          width: 100%; height: 50px; border-radius: var(--radius-md);
          display: flex; align-items: center; justify-content: center; gap: 8px;
          font-size: var(--text-base); font-weight: 800; border: none; cursor: pointer;
          background: var(--brand);
          color: #FFF; box-shadow: 0 6px 20px rgba(var(--primary-rgb), 0.4);
          transition: transform 0.15s, opacity 0.15s;
        }
        .prem-cta-btn:active { transform: scale(0.98); opacity: 0.95; }
        .prem-note {
          font-size: var(--text-2xs); color: var(--text-secondary); text-align: center;
          margin: -6px 0 0; line-height: 1.4;
        }
      `}</style>
    </div>
  );
}
