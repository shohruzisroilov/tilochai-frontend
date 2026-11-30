import React from 'react';
import { Gift, Crown } from 'lucide-react';
import { tapHaptic } from '../utils/haptics';

import { useTr } from '../i18n';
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
  dismissLabel = 'Maybe tomorrow',
}: DailyLimitPromptProps) {
  const tr = useTr();
  return (
    <div className="dlp">
      <div className="dlp__icon">
        <Gift size={28} />
      </div>

      <div className="dlp__copy">
        <h2 className="dlp__title">{tr(`Today's ${dailyLimit} mins used`, `Bugungi ${dailyLimit} daqiqa tugadi`)}</h2>
        <p className="dlp__desc">
          {tr('Get Premium for unlimited speaking time, or invite friends: you both get +15 bonus minutes for each friend who joins.', "Cheksiz suhbat uchun Premium oling yoki do'st taklif qiling: har bir qo'shilgan do'st uchun ikkalangizga +15 bonus daqiqa.")}
        </p>
      </div>

      <div className="dlp__actions">
        <button
          type="button"
          className="dlp__vip-btn"
          onClick={() => {
            tapHaptic('medium');
            onPremium();
          }}
        >
          <Crown size={17} />
          <span>{tr("Get Unlimited Premium", "Cheksiz Premium olish")}</span>
        </button>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            tapHaptic('light');
            onInvite();
          }}
        >
          <Gift size={16} />
          <span>{tr("Invite Friends (+15m)", "Do'st taklif qilish (+15 daq)")}</span>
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
          gap: 16px;
        }
        .dlp__icon {
          width: 60px;
          height: 60px;
          border-radius: 18px;
          background: var(--grad-primary);
          color: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: var(--primary-shadow);
        }
        .dlp__copy {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .dlp__title {
          font-size: 20px;
          font-weight: 800;
          color: var(--text-primary);
          letter-spacing: -0.02em;
        }
        .dlp__desc {
          font-size: 13px;
          color: var(--text-secondary);
          line-height: 1.5;
          max-width: 300px;
        }
        .dlp__desc strong {
          color: var(--text-primary);
        }
        .dlp__actions {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-top: 4px;
        }
        .dlp__vip-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          min-height: 48px;
          padding: 12px 18px;
          border-radius: var(--radius-md);
          background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
          color: #111827;
          font-size: 14px;
          font-weight: 800;
          box-shadow: 0 6px 20px rgba(245, 158, 11, 0.25);
          transition: transform var(--t), opacity var(--t);
        }
        .dlp__vip-btn:active {
          transform: scale(0.98);
        }
        .dlp__dismiss {
          width: 100%;
        }
      `}</style>
    </div>
  );
}
