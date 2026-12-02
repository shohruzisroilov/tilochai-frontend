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
      <div className="toast-wrap">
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
      </div>
      <style>{`
        /* Toast: suzuvchi qatlam — tashqi flex konteyner markazlaydi, shunda fade-up transform
           markazlashni buzmaydi. */
        .toast-wrap {
          position: fixed;
          bottom: calc(var(--safe-bottom) + 88px);
          left: 0;
          right: 0;
          z-index: 9999;
          display: flex;
          justify-content: center;
          padding: 0 var(--space-4);
          pointer-events: none;
        }
        .toast-bar {
          pointer-events: auto;
          display: inline-flex; align-items: center; gap: var(--space-2);
          min-height: 44px;
          padding: 10px var(--space-4);
          border-radius: var(--radius-md);
          background: var(--surface-2);
          border: 1px solid var(--border-strong);
          box-shadow: var(--shadow-lg);
          white-space: normal;
          cursor: pointer;
          max-width: min(560px, 100%);
        }
        .toast-bar__text {
          color: var(--text-primary);
          font-size: var(--text-sm);
          font-weight: var(--weight-medium);
          line-height: 1.35;
          word-break: break-word;
        }
      `}</style>
    </>
  );
}
