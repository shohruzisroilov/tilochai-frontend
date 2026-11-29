import React from 'react';
import Modal from './Modal';
import { useT } from '../i18n';
import { playTapSound } from '../utils/audio';

interface EndSessionSheetProps {
  onConfirm: () => void;
  onCancel: () => void;
  isEnding?: boolean;
}

export default function EndSessionSheet({ onConfirm, onCancel, isEnding }: EndSessionSheetProps) {
  const t = useT();
  return (
    <Modal
      isOpen
      onClose={isEnding ? undefined : onCancel}
      backdropClassName="end-sheet-overlay"
      className="end-sheet"
      labelledBy="end-sheet-title"
      describedBy="end-sheet-desc"
    >
      <div className="end-sheet__handle" aria-hidden="true" />
      <h3 id="end-sheet-title">{t('es.title')}</h3>
      <p id="end-sheet-desc">{t('es.desc')}</p>
      <button
        type="button"
        className="btn-destructive"
        onClick={onConfirm}
        disabled={isEnding}
      >
        {isEnding ? t('es.ending') : t('es.end')}
      </button>
      <button
        type="button"
        className="btn-secondary"
        onClick={() => {
          playTapSound();
          onCancel();
        }}
        disabled={isEnding}
      >
        {t('es.keep')}
      </button>

      <style>{`
        .end-sheet-overlay {
          position: fixed; inset: 0; background: rgba(0, 0, 0, 0.55);
          backdrop-filter: blur(6px);
          display: flex; align-items: flex-end;
          z-index: 100; animation: fadeIn 0.2s ease;
        }
        .end-sheet {
          background: var(--bg-secondary); width: 100%;
          border-radius: 24px 24px 0 0;
          border: 1px solid var(--border-strong); border-bottom: none;
          padding: var(--space-1) var(--space-5) calc(env(safe-area-inset-bottom, 0px) + var(--space-7));
          display: flex; flex-direction: column; gap: var(--space-3);
          animation: slideUp 0.28s var(--ease-spring);
          box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.25);
        }
        .end-sheet__handle {
          width: 40px; height: 4px; border-radius: 2px;
          background: var(--border-strong); margin: 12px auto var(--space-2);
        }
        .end-sheet h3 { font-size: var(--text-md); font-weight: var(--weight-bold); letter-spacing: -0.3px; color: var(--text-primary); }
        .end-sheet p  { font-size: var(--text-sm); color: var(--text-secondary); line-height: 1.5; }
      `}</style>
    </Modal>
  );
}
