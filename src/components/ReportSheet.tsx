import { useState } from 'react';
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
      <h3 className="sheet-title" id="rs-title">{t('rep.title', { name: partnerName })}</h3>
      <p className="sheet-desc" id="rs-desc">{t('rep.desc')}</p>

      <div className="flex flex-col gap-2">
        {REASONS.map((r) => (
          <button key={r} type="button" className="option" onClick={() => handleReport(r)} disabled={busy}>
            {t(`rep.reason.${r}`)}
          </button>
        ))}
      </div>

      <button type="button" className="btn-destructive mt-1" onClick={handleBlockOnly} disabled={busy}>
        {t('rep.blockOnly')}
      </button>
      <button type="button" className="btn-ghost w-full" onClick={onClose} disabled={busy}>
        {t('rep.cancel')}
      </button>
    </Modal>
  );
}
