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
          <WifiOff size={20} className="shrink-0" aria-hidden="true" />
          <span className="conn-banner__text">
            <span className="conn-banner__title">{t('conn.disconnected')}</span>
            <span className="conn-banner__sub">{'Reconnecting · Weak network'}</span>
          </span>
          {/* useSocket 'online' hodisasida ulanish uzilgan bo'lsa socketni qayta ulaydi. */}
          <button
            type="button"
            className="conn-banner__retry"
            onClick={() => window.dispatchEvent(new Event('online'))}
          >
            {'Retry'}
          </button>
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
        }
        .conn-banner__text {
          flex: 1; min-width: 0;
          display: flex; flex-direction: column;
        }
        .conn-banner__sub {
          font-size: var(--text-xs);
          font-weight: var(--weight-semi);
          color: var(--danger-text);
        }
        .conn-banner__title {
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          color: var(--text-primary);
          font-size: var(--text-sm);
          font-weight: var(--weight-semi);
        }
        .conn-banner__retry {
          flex-shrink: 0;
          min-height: 40px;
          padding: 0 var(--space-3);
          border-radius: var(--radius-full);
          background: var(--surface-2);
          border: 1px solid var(--border);
          color: var(--text-primary);
          font-size: var(--text-xs);
          font-weight: var(--weight-semi);
        }
      `}</style>
    </>
  );
}
