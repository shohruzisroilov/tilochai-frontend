import { useEffect } from 'react';
import useAppStore from '../store/useAppStore';

export default function Toast() {
  const appError = useAppStore((s) => s.appError);
  const setAppError = useAppStore((s) => s.setAppError);

  useEffect(() => {
    if (!appError) return;
    const t = setTimeout(() => setAppError(null), 4000);
    return () => clearTimeout(t);
  }, [appError, setAppError]);

  if (!appError) return null;

  const lower = appError.toLowerCase();
  const isSuccess =
    lower.includes('added') ||
    lower.includes('sent') ||
    lower.includes('now your friend') ||
    lower.includes('unblocked') ||
    lower.includes('saved') ||
    lower.includes('copied');
  const isInfo = !isSuccess && lower.includes(': ');
  const dotColor = isSuccess
    ? 'var(--success)'
    : isInfo
    ? 'var(--accent-cyan)'
    : 'var(--danger)';

  return (
    <>
      <div
        className="toast-bar fade-up"
        onClick={() => setAppError(null)}
        role="alert"
        aria-live="assertive"
      >
        <span
          className="toast-bar__dot"
          style={{ background: dotColor }}
        />
        <span className="toast-bar__text">{appError}</span>
      </div>
      <style>{`
        /* Toast: suzuvchi qatlam — yuza, chegara va soya boshqa suzuvchi qatlamlar bilan bir xil. */
        .toast-bar {
          position: fixed;
          bottom: calc(env(safe-area-inset-bottom, 0px) + 88px);
          left: 50%; transform: translateX(-50%);
          z-index: 9999;
          display: inline-flex; align-items: center; gap: var(--space-2);
          min-height: 44px;
          padding: 0 var(--space-4);
          border-radius: var(--radius-full);
          background: var(--surface);
          border: 1px solid var(--border-strong);
          box-shadow: var(--shadow-lg);
          white-space: nowrap;
          cursor: pointer;
          max-width: calc(100vw - 32px);
        }
        .toast-bar__dot {
          width: 8px; height: 8px; border-radius: 50%;
          background: var(--danger); flex-shrink: 0;
        }
        .toast-bar__text {
          color: var(--text-primary);
          font-size: var(--text-sm);
          font-weight: var(--weight-semi);
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>
    </>
  );
}
