import Modal from './Modal';
import { useT } from '../i18n';
import { playTapSound } from '../utils/audio';

interface EndSessionSheetProps {
  onConfirm: () => void;
  onCancel: () => void;
  isEnding?: boolean;
}

/** Suhbatni tugatishni tasdiqlash. Uslub: global .sheet-panel (docs/DESIGN_SYSTEM.md). */
export default function EndSessionSheet({ onConfirm, onCancel, isEnding }: EndSessionSheetProps) {
  const t = useT();
  return (
    <Modal
      isOpen
      variant="sheet"
      onClose={isEnding ? undefined : onCancel}
      labelledBy="end-sheet-title"
      describedBy="end-sheet-desc"
    >
      <div className="sheet-handle" aria-hidden="true" />
      <h3 id="end-sheet-title" className="sheet-title">{t('es.title')}</h3>
      <p id="end-sheet-desc" className="sheet-desc">{t('es.desc')}</p>
      <button type="button" className="btn-destructive" onClick={onConfirm} disabled={isEnding}>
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
    </Modal>
  );
}
