import { useState } from 'react';
import { createPortal } from 'react-dom';
import Modal from './Modal';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { MicOff, Settings, RefreshCw, X, CheckCircle2 } from 'lucide-react';
import { selectionHaptic, tapHaptic, notifyHaptic } from '../utils/haptics';

export default function MicPermissionModal() {
  // Mounted for the whole session: subscribe to this modal's state only.
  const micErrorModal = useAppStore((s) => s.micErrorModal);
  const setMicErrorModal = useAppStore((s) => s.setMicErrorModal);
  const t = useT();
  const [isRetrying, setIsRetrying] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  if (!micErrorModal || !micErrorModal.isOpen) return null;

  const handleClose = () => {
    tapHaptic('light');
    setMicErrorModal(null);
  };

  const handleTryAgain = async () => {
    selectionHaptic();
    setIsRetrying(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Unsupported');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());

      notifyHaptic('success');
      setPermissionGranted(true);
      setTimeout(() => {
        setMicErrorModal(null);
        setPermissionGranted(false);
        setIsRetrying(false);
      }, 800);
    } catch (err) {
      notifyHaptic('error');
      setIsRetrying(false);
    }
  };

  const modalContent = (
    <Modal
      isOpen
      onClose={handleClose}
      className="mic-modal-card"
      labelledBy="mic-modal-title"
    >
        {/* Close Icon Button */}
        <button
          type="button"
          className="btn-icon mic-modal-close-btn"
          onClick={handleClose}
          aria-label="Close"
        >
          <X size={20} />
        </button>

        {/* Animated Badge Icon */}
        <div className="mic-modal-badge-wrapper">
          <div className={`mic-modal-badge ${permissionGranted ? 'mic-modal-badge--success' : 'mic-modal-badge--error'}`}>
            {permissionGranted ? (
              <CheckCircle2 size={28} />
            ) : (
              <MicOff size={28} />
            )}
          </div>
        </div>

        {/* Title */}
        <h3 className="sheet-title" id="mic-modal-title">
          {permissionGranted ? t('mic.grantedTitle') : t('mic.modalTitle')}
        </h3>

        {/* Description */}
        <p className="sheet-desc">
          {permissionGranted
            ? t('mic.grantedDesc')
            : micErrorModal.errorMsg || t('mic.modalDesc')}
        </p>

        {/* Instructions Steps Card */}
        {!permissionGranted && (
          <div className="mic-modal-steps-card">
            <div className="mic-modal-steps-header">
              <Settings size={16} />
              <span>{t('mic.instructionsTitle')}</span>
            </div>
            <div className="mic-modal-step-item">
              <span className="mic-modal-step-num">1</span>
              <span className="mic-modal-step-text">{t('mic.step1')}</span>
            </div>
            <div className="mic-modal-step-item">
              <span className="mic-modal-step-num">2</span>
              <span className="mic-modal-step-text">{t('mic.step2')}</span>
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="mic-modal-actions">
          {!permissionGranted && (
            <button
              type="button"
              className="btn-primary"
              onClick={handleTryAgain}
              disabled={isRetrying}
            >
              <RefreshCw
                size={20}
                className={isRetrying ? 'spin-anim' : ''}
              />
              <span>{isRetrying ? t('mic.checking') : t('mic.tryAgain')}</span>
            </button>
          )}

          <button
            type="button"
            className="btn-secondary"
            onClick={handleClose}
          >
            {t('mic.close')}
          </button>
        </div>

      <style>{`
        /* Panel: global .dialog-panel (Modal 'dialog' varianti). Bu yerda faqat ichki joylashuv. */
        .mic-modal-card {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: var(--space-4);
          padding-top: var(--space-6);
        }
        .mic-modal-close-btn {
          position: absolute;
          top: var(--space-2);
          right: var(--space-2);
        }
        .mic-modal-badge-wrapper { display: flex; justify-content: center; }
        .mic-modal-badge {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          border: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .mic-modal-badge--error { background: var(--danger-bg); color: var(--danger-text); border-color: var(--danger-border); }
        .mic-modal-badge--success { background: var(--success-bg); color: var(--success); }
        .mic-modal-steps-card {
          width: 100%;
          text-align: left;
          background: var(--surface-2);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .mic-modal-steps-header {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-size: var(--text-xs);
          font-weight: var(--weight-bold);
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }
        .mic-modal-step-item { display: flex; align-items: flex-start; gap: var(--space-3); }
        .mic-modal-step-num {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: var(--primary-subtle);
          color: var(--primary);
          font-size: var(--text-2xs);
          font-weight: var(--weight-bold);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .mic-modal-step-text {
          font-size: var(--text-sm);
          color: var(--text-primary);
          line-height: 1.45;
        }
        .mic-modal-actions {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
          margin-top: var(--space-1);
        }
        .spin-anim { animation: spin 0.9s linear infinite; }
      `}</style>
    </Modal>
  );

  return createPortal(modalContent, document.body);
}
