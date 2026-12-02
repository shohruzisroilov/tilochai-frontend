import { useEffect } from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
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
    lower.includes('removed') ||
    lower.includes('saved') ||
    lower.includes('copied');
  const isInfo = !isSuccess && lower.includes(': ');
  const tone = isSuccess
    ? { color: 'var(--success)', borderColor: 'var(--border-strong)', Icon: CheckCircle2 }
    : isInfo
    ? { color: 'var(--accent-cyan)', borderColor: 'var(--vip-border)', Icon: Info }
    : { color: 'var(--danger-text)', borderColor: 'var(--danger-border)', Icon: AlertCircle };
  const ToneIcon = tone.Icon;

  return (
    <>
      <div
        className="toast-bar fade-up"
        style={{ borderColor: tone.borderColor }}
        onClick={() => setAppError(null)}
        role="alert"
        aria-live="assertive"
      >
        <ToneIcon size={18} className="shrink-0" style={{ color: tone.color }} aria-hidden="true" />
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
          border-radius: var(--radius-md);
          background: var(--surface-2);
          border: 1px solid var(--border-strong);
          box-shadow: var(--shadow-lg);
          white-space: nowrap;
          cursor: pointer;
          max-width: calc(100vw - 32px);
        }
        .toast-bar__text {
          color: var(--text-primary);
          font-size: var(--text-sm);
          font-weight: var(--weight-medium);
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>
    </>
  );
}
