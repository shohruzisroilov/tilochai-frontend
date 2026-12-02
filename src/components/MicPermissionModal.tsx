import { useState } from 'react';
import { createPortal } from 'react-dom';
import Modal from './Modal';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { Mic, RefreshCw, CheckCircle2 } from 'lucide-react';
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
        {/* Animated Badge Icon */}
        <div className="mic-modal-badge-wrapper">
          <div className={`mic-modal-badge ${permissionGranted ? 'mic-modal-badge--success' : 'mic-modal-badge--idle'}`}>
            {permissionGranted ? (
              <CheckCircle2 size={28} aria-hidden="true" />
            ) : (
              <Mic size={28} aria-hidden="true" />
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

        {/* Buttons */}
        <div className="mic-modal-actions">
          {!permissionGranted && (
            <button
              type="button"
              className="btn-primary"
              onClick={handleTryAgain}
              disabled={isRetrying}
            >
              {isRetrying && <RefreshCw size={20} className="spin-anim" aria-hidden="true" />}
              <span>{isRetrying ? t('mic.checking') : 'Enable microphone'}</span>
            </button>
          )}

          <button
            type="button"
            className="btn-secondary"
            onClick={handleClose}
          >
            {'Not now'}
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
        .mic-modal-badge--idle { background: var(--primary-subtle); color: var(--primary); }
        .mic-modal-badge--success { background: var(--success-bg); color: var(--success); }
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
