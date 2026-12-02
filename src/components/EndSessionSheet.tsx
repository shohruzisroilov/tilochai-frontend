import Modal from './Modal';
import { useT } from '../i18n';
import { tapHaptic } from '../utils/haptics';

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
      <div className="flex flex-col gap-1">
        <h3 id="end-sheet-title" className="text-xl font-bold text-content">{t('es.title')}</h3>
        <p id="end-sheet-desc" className="sheet-desc">{t('es.desc')}</p>
      </div>
      {/* design-reference/4._voice_call: "Keep talking" and "End call" side by side. */}
      <div className="grid grid-cols-2 gap-3">
      <button
        type="button"
        className="btn-secondary"
        onClick={() => {
          tapHaptic('light');
          onCancel();
        }}
        disabled={isEnding}
      >
        {t('es.keep')}
      </button>
      <button type="button" className="btn-destructive !bg-danger !text-on-brand !border-danger" onClick={onConfirm} disabled={isEnding}>
        {isEnding ? t('es.ending') : t('es.end')}
      </button>
      </div>
    </Modal>
  );
}
