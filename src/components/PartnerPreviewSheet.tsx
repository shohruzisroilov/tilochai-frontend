import { Phone, X } from 'lucide-react';
import Avatar from './Avatar';
import Modal from './Modal';
import { getLevelCode } from '../lib/utils';
import type { LobbyPartner } from '../types';

interface PartnerPreviewSheetProps {
  partner: LobbyPartner | null;
  ready: boolean;
  connecting: boolean;
  onClose: () => void;
  onCall: (partner: LobbyPartner) => void;
}

/**
 * A short look at someone before calling them (design-reference/2._home_lobby).
 *
 * Name with level, ratings and talk count, their bio, then Cancel / Start call. Only fields the
 * lobby already returns are shown, so opening it makes no request.
 */
export default function PartnerPreviewSheet({ partner: p, ready, connecting, onClose, onCall }: PartnerPreviewSheetProps) {
  if (!p) return null;

  const levelCode = getLevelCode(p.level);
  const good = p.goodCount ?? 0;
  const bad = p.badCount ?? 0;
  const talks = `${p.talksCount} ${p.talksCount === 1 ? 'talk' : 'talks'}`;
  const meta = p.talksCount === 0 ? 'New here' : good + bad > 0 ? `👍 ${good} · 👎 ${bad} · ${talks}` : talks;

  return (
    <Modal
      isOpen
      onClose={onClose}
      labelledBy="partner-preview-name"
      variant="sheet"
    >
      <div className="sheet-handle" aria-hidden="true" />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            name={p.displayName}
            avatarUrl={p.avatarUrl ?? undefined}
            size={56}
            isPremium={p.isPremium}
          />
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h2 id="partner-preview-name" className="text-2xl font-bold text-content truncate">{p.displayName}</h2>
              <span className="shrink-0 px-2 py-0.5 rounded-sm bg-surface-2 text-accent-cyan text-sm font-semibold">{levelCode}</span>
            </div>
            <span className="text-sm text-content-secondary tabular-nums">{meta}</span>
          </div>
        </div>
        <button type="button" onClick={onClose} className="btn-icon shrink-0 bg-surface-2" aria-label={'Close'}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {p.bio && (
        <p className="text-sm text-content-secondary leading-relaxed">
          <span className="font-semibold text-content-tertiary">{'Goal: '}</span>
          {p.bio}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] rounded-full bg-surface-2 border border-border text-content font-semibold active:scale-[0.98] transition-transform"
        >
          {'Cancel'}
        </button>
        <button
          type="button"
          disabled={connecting}
          onClick={() => onCall(p)}
          className={`min-h-[48px] rounded-full text-on-brand font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform disabled:opacity-55 ${
            ready ? 'bg-success-strong' : 'bg-brand'
          }`}
        >
          <Phone size={18} aria-hidden="true" />
          {'Start call'}
        </button>
      </div>
    </Modal>
  );
}
