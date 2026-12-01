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
        <WifiOff size={16} />
        <span>{t('conn.disconnected')}</span>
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
          background: var(--danger);
          color: var(--on-brand);
          font-size: var(--text-xs);
          font-weight: var(--weight-bold);
          text-align: center;
          display: flex; align-items: center; justify-content: center; gap: var(--space-1-5);
          animation: fadeIn 0.2s ease both;
        }
      `}</style>
    </>
  );
}
