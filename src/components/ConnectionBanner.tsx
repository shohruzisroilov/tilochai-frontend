import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { WifiOff } from 'lucide-react';

export default function ConnectionBanner() {
  const isConnected = useAppStore((s) => s.isConnected);
  const token = useAppStore((s) => s.token);
  const t = useT();

  if (isConnected || !token) return null;

  return (
    <>
      <div className="conn-banner" role="alert" aria-live="assertive">
        <div className="conn-banner__box">
          <WifiOff size={18} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{t('conn.disconnected')}</span>
        </div>
      </div>
      <style>{`
        /* Oqim ichida (fixed emas): ilgari ekranning yuqori panelini, jumladan "Orqaga"
           tugmasini yopib, bosishni o'ziga olardi. Endi #root (flex ustun) ichida joy
           egallaydi va ekran shu balandlikcha pastga suriladi. */
        .conn-banner {
          position: relative;
          flex-shrink: 0;
          z-index: 9999;
          padding: calc(env(safe-area-inset-top, 0px) + var(--space-2)) var(--space-4) var(--space-2);
          background: var(--bg);
          animation: fadeIn 0.2s ease both;
        }
        .conn-banner__box {
          display: flex; align-items: center; gap: var(--space-2);
          min-height: 44px;
          padding: var(--space-2) var(--space-3);
          border-radius: var(--radius-md);
          background: var(--danger-bg);
          border: 1px solid var(--danger-border);
          color: var(--danger-text);
          font-size: var(--text-sm);
          font-weight: var(--weight-semi);
        }
      `}</style>
    </>
  );
}
