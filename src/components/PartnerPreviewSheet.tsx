import { Crown, MessageCircle, PhoneCall, PhoneIncoming, ThumbsUp, X } from 'lucide-react';
import Modal from './Modal';
import Avatar from './Avatar';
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
 * A short look at someone before calling them.
 *
 * Calling a stranger is the scariest step in the app for this audience. Seeing who
 * they are — level, how many talks they have had, how others rated them — lowers that
 * bar, and the call button sits right there so it costs no extra navigation.
 * Only fields the lobby already returns are shown, so opening it makes no request.
 */
export default function PartnerPreviewSheet({ partner: p, ready, connecting, onClose, onCall }: PartnerPreviewSheetProps) {
  if (!p) return null;

  const levelCode = getLevelCode(p.level);
  const isNew = p.talksCount === 0;
  const gender = p.gender === 'female' ? 'Female' : p.gender === 'male' ? 'Male' : null;

  const good = p.goodCount ?? 0;
  const bad = p.badCount ?? 0;
  const stats = [
    { label: 'Level', value: levelCode },
    { label: 'Talks', value: String(p.talksCount) },
    { label: 'Ratings', value: good + bad > 0 ? `👍 ${good} · 👎 ${bad}` : '—' },
  ];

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
          <Avatar name={p.displayName} avatarUrl={p.avatarUrl ?? undefined} size={56} isPremium={p.isPremium} />
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              {p.isPremium && <Crown size={18} className="shrink-0 text-vip" fill="currentColor" aria-label="Premium" />}
              <h2 id="partner-preview-name" className="text-xl font-bold text-content truncate">{p.displayName}</h2>
              <span className="shrink-0 px-2 py-0.5 rounded-sm bg-surface-2 text-accent-cyan text-sm font-semibold">{levelCode}</span>
            </div>
            <p className="text-sm text-content-secondary truncate">
              <span className={`font-semibold ${ready ? "text-success" : "text-vip"}`}>● {ready ? "Searching now" : "Online"}</span>
              {gender && <> · {gender}</>}
              {p.isFriend && <> · {"Your friend"}</>}
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="btn-icon shrink-0 bg-surface-2" aria-label={"Close"}>
          <X size={20} />
        </button>
      </div>

      <dl className="grid grid-cols-3 rounded-2xl bg-surface-2 border border-border divide-x divide-border">
        {stats.map((s) => (
          <div key={s.label} className="py-3 text-center">
            <dt className="text-xs text-content-tertiary">{s.label}</dt>
            <dd className="mt-0.5 text-md font-bold text-content">{s.value}</dd>
          </div>
        ))}
      </dl>

      {isNew ? (
        <p className="rounded-xl bg-success-soft px-4 py-3 text-sm text-content">
          {'They are new here. Be kind. Everyone starts somewhere.'}
        </p>
      ) : good >= 3 && good >= bad * 4 ? (
        <p className="rounded-xl bg-primary-subtle px-4 py-3 text-sm text-content flex items-center gap-2">
          <ThumbsUp size={16} className="shrink-0 text-primary" aria-hidden="true" />
          {'People like talking with them.'}
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] rounded-full bg-surface-2 border border-border text-content font-semibold active:scale-[0.98] transition-transform"
        >
          {"Cancel"}
        </button>
        <button
          type="button"
          disabled={connecting}
          onClick={() => onCall(p)}
          className={`min-h-[48px] rounded-full text-on-brand font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform disabled:opacity-55 ${ready ? "bg-success-strong" : "bg-brand"}`}
        >
          {ready ? <PhoneIncoming size={18} aria-hidden="true" /> : <PhoneCall size={18} aria-hidden="true" />}
          {ready ? "Talk now" : "Call"}
        </button>
      </div>
      {!ready && (
        <p className="-mt-1 text-center text-xs text-content-tertiary flex items-center justify-center gap-1.5">
          <MessageCircle size={16} aria-hidden="true" />
          {'They get your call and can say yes or no.'}
        </p>
      )}
    </Modal>
  );
}
