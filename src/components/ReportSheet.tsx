import { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import Modal from './Modal';
import { reportSession, blockSession } from '../api/endpoints';
import { useT } from '../i18n';
import { tapHaptic, notifyHaptic } from '../utils/haptics';

const REASONS = ['inappropriate', 'harassment', 'spam', 'fake', 'other'];

interface ReportSheetProps {
  sessionId?: string | number;
  partnerName?: string;
  onClose: () => void;
  onDone?: (msg: string) => void;
}

export default function ReportSheet({ sessionId, partnerName, onClose, onDone }: ReportSheetProps) {
  const t = useT();
  const [busy, setBusy] = useState(false);

  async function handleReport(reason: string) {
    if (busy || !sessionId) return;
    setBusy(true);
    tapHaptic('medium');
    try {
      await reportSession(sessionId, reason);
      notifyHaptic('success');
      onDone?.(t('rep.doneReport'));
    } catch {
      onDone?.(t('rep.doneReport'));
    }
  }

  async function handleBlockOnly() {
    if (busy || !sessionId) return;
    setBusy(true);
    tapHaptic('medium');
    try {
      await blockSession(sessionId);
      notifyHaptic('success');
      onDone?.(t('rep.doneBlock'));
    } catch {
      onDone?.(t('rep.doneBlock'));
    }
  }

  return (
    <Modal
      isOpen
      variant="sheet"
      onClose={busy ? undefined : onClose}
      labelledBy="rs-title"
      describedBy="rs-desc"
    >
      <div className="sheet-handle" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <h3 className="text-xl font-bold text-content" id="rs-title">{t('rep.title', { name: partnerName })}</h3>
          <p className="sheet-desc" id="rs-desc">{t('rep.desc')}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="btn-icon shrink-0 bg-surface-2"
          aria-label={t('rep.cancel')}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {REASONS.map((r) => (
          <button
            key={r}
            type="button"
            className="w-full min-h-[48px] px-4 py-2 rounded-lg bg-surface-2 border border-border flex items-center justify-between gap-3 text-left text-base text-content active:scale-[0.99] transition-transform disabled:opacity-55"
            onClick={() => handleReport(r)}
            disabled={busy}
          >
            <span>{t(`rep.reason.${r}`)}</span>
            <ChevronRight size={18} className="shrink-0 text-content-tertiary" aria-hidden="true" />
          </button>
        ))}
      </div>

      <button type="button" className="btn-destructive mt-1 !bg-danger !text-on-brand !border-danger" onClick={handleBlockOnly} disabled={busy}>
        {t('rep.blockOnly')}
      </button>
      <button type="button" className="btn-secondary w-full" onClick={onClose} disabled={busy}>
        {t('rep.cancel')}
      </button>
    </Modal>
  );
}
