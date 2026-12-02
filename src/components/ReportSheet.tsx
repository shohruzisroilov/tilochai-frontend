import { useState } from 'react';
import { CheckCircle2, Circle, X } from 'lucide-react';
import Modal from './Modal';
import { reportSession } from '../api/endpoints';
import { useT } from '../i18n';
import { tapHaptic, selectionHaptic, notifyHaptic } from '../utils/haptics';

const REPORT_OPTIONS = [
  { key: 'inappropriate', label: 'Inappropriate behavior or language' },
  { key: 'spam', label: 'Not speaking English / spam' },
  { key: 'harassment', label: 'Harassment or disrespect' },
  { key: 'other', label: 'Audio issue / silent partner' },
] as const;

interface ReportSheetProps {
  sessionId?: string | number;
  partnerName?: string;
  onClose: () => void;
  onDone?: (msg: string) => void;
}

export default function ReportSheet({ sessionId, partnerName, onClose, onDone }: ReportSheetProps) {
  const t = useT();
  const [selectedReason, setSelectedReason] = useState<string>('inappropriate');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    if (busy || !sessionId) return;
    setBusy(true);
    tapHaptic('medium');
    try {
      await reportSession(sessionId, selectedReason, note.trim() || undefined);
      notifyHaptic('success');
      onDone?.(t('rep.doneReport'));
    } catch {
      onDone?.(t('rep.doneReport'));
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
          <h3 className="text-xl font-bold text-content" id="rs-title">
            {`Report or block ${partnerName || 'partner'}`}
          </h3>
          <p className="sheet-desc" id="rs-desc">
            {"We'll end this call and prevent future matches."}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="btn-icon shrink-0 bg-surface-2"
          aria-label={'Close report sheet'}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-2" role="radiogroup" aria-label={'Report reason'}>
        {REPORT_OPTIONS.map((opt) => {
          const active = selectedReason === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={busy}
              onClick={() => {
                selectionHaptic();
                setSelectedReason(opt.key);
              }}
              className={`w-full min-h-[48px] px-4 py-2 rounded-lg border flex items-center justify-between gap-3 text-left text-sm transition-colors disabled:opacity-55 ${
                active
                  ? 'bg-primary-subtle border-primary text-content font-semibold'
                  : 'bg-surface-2 border-border text-content'
              }`}
            >
              <span className="min-w-0 flex-1">{opt.label}</span>
              {active ? (
                <CheckCircle2 size={20} className="shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Circle size={20} className="shrink-0 text-content-tertiary" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="report-note-input" className="text-xs font-medium text-content-secondary px-1">
          {'Additional details (optional)'}
        </label>
        <input
          id="report-note-input"
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          disabled={busy}
          enterKeyHint="done"
          placeholder={'Add a short note (optional)...'}
          className="input-base !min-h-[44px] !py-2 !rounded-lg"
        />
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          className="btn-destructive !bg-danger !text-on-brand !border-danger"
          onClick={handleSubmit}
          disabled={busy}
        >
          {'Block user & end call'}
        </button>
        <button type="button" className="btn-secondary w-full" onClick={onClose} disabled={busy}>
          {t('rep.cancel')}
        </button>
      </div>
    </Modal>
  );
}
