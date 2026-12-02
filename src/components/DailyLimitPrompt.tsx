import { Gift, Crown } from 'lucide-react';
import { tapHaptic } from '../utils/haptics';

interface DailyLimitPromptProps {
  dailyLimit: number;
  onPremium: () => void;
  onInvite: () => void;
  onDismiss?: () => void;
  dismissLabel?: string;
}

/**
 * Shared prompt shown when a user has used their daily free speaking minutes.
 * Used in Home (inside a dialog), Matching, and SessionEnd so copy and actions stay consistent.
 */
export default function DailyLimitPrompt({
  dailyLimit,
  onPremium,
  onInvite,
  onDismiss,
  dismissLabel,
}: DailyLimitPromptProps) {
  dismissLabel = dismissLabel ?? 'Maybe tomorrow'
  return (
    <div className="dlp">
      <div className="dlp__icon">
        <Gift size={28} aria-hidden="true" />
      </div>

      <div className="dlp__copy">
        <h2 className="dlp__title">{`Awesome job! You finished today's ${dailyLimit} free minutes.`}</h2>
        <p className="dlp__desc">
          {'Keep your streak alive! Go unlimited with Tiloch VIP, or invite a friend to get +15 free minutes each.'}
        </p>
      </div>

      <div className="dlp__actions">
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            tapHaptic('medium');
            onPremium();
          }}
        >
          <Crown size={20} aria-hidden="true" />
          <span>{"Keep talking with Tiloch VIP"}</span>
        </button>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            tapHaptic('light');
            onInvite();
          }}
        >
          <Gift size={20} aria-hidden="true" />
          <span>{"Invite a friend (+15 min)"}</span>
        </button>

        {onDismiss && (
          <button
            type="button"
            className="btn-quiet dlp__dismiss"
            onClick={() => {
              tapHaptic('light');
              onDismiss();
            }}
          >
            {dismissLabel}
          </button>
        )}
      </div>

      <style>{`
        .dlp {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: var(--space-4);
        }
        .dlp__icon {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: var(--vip-bg);
          border: 1px solid var(--vip-border);
          color: var(--vip-text);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .dlp__copy {
          display: flex;
          flex-direction: column;
          gap: var(--space-1-5);
        }
        .dlp__title {
          font-size: var(--text-lg);
          font-weight: var(--weight-bold);
          line-height: 1.3;
          color: var(--text-primary);
          letter-spacing: -0.01em;
        }
        .dlp__desc {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          line-height: 1.5;
          max-width: 300px;
        }
        .dlp__actions {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
          margin-top: var(--space-1);
        }
        .dlp__dismiss {
          width: 100%;
        }
      `}</style>
    </div>
  );
}
