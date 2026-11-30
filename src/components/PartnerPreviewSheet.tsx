import { Crown, MessageCircle, PhoneCall, PhoneIncoming, ThumbsUp, X } from 'lucide-react';
import Modal from './Modal';
import Avatar from './Avatar';
import { getLevelCode } from '../lib/utils';
import { useTr } from '../i18n';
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
  const tr = useTr();
  if (!p) return null;

  const levelCode = getLevelCode(p.level);
  const isNew = p.talksCount === 0;
  const gender = p.gender === 'female' ? tr('Female', 'Ayol') : p.gender === 'male' ? tr('Male', 'Erkak') : null;

  const stats = [
    { label: tr('Level', 'Daraja'), value: levelCode },
    { label: tr('Talks', 'Suhbatlar'), value: String(p.talksCount) },
    { label: tr('Liked', 'Ijobiy baho'), value: p.positivePct != null ? `${p.positivePct}%` : '—' },
  ];

  return (
    <Modal
      isOpen
      onClose={onClose}
      labelledBy="partner-preview-name"
      // Same layer as Modal's default: z-50 sat under the bottom nav (100) and the
      // home CTA dock (90), which covered the call button.
      backdropClassName="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end justify-center"
      className="w-full max-w-md rounded-t-3xl bg-[var(--surface)] border-t border-[var(--border)] px-5 pt-4 pb-[calc(24px+env(safe-area-inset-bottom,0px))] shadow-2xl"
    >
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] flex items-center justify-center"
          aria-label={tr('Close', 'Yopish')}
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex flex-col items-center text-center gap-2 -mt-2">
        <Avatar name={p.displayName} avatarUrl={p.avatarUrl ?? undefined} size={88} isPremium={p.isPremium} levelCode={levelCode} />
        <h2 id="partner-preview-name" className="mt-1 text-xl font-extrabold text-[var(--text-primary)] flex items-center gap-1.5">
          {p.isPremium && <Crown size={18} className="text-[var(--vip-text)]" fill="currentColor" aria-label="Premium" />}
          {p.displayName}
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          <span className="text-[var(--success)] font-semibold">● {ready ? tr('Searching now', 'Hozir qidiryapti') : tr('Online', 'Onlayn')}</span>
          {gender && <> · {gender}</>}
          {p.isFriend && <> · {tr('Your friend', "Do'stingiz")}</>}
        </p>
      </div>

      <dl className="mt-5 grid grid-cols-3 rounded-2xl border border-[var(--border)] divide-x divide-[var(--border)]">
        {stats.map((s) => (
          <div key={s.label} className="py-3 text-center">
            <dt className="text-xs text-[var(--text-tertiary)]">{s.label}</dt>
            <dd className="mt-0.5 text-lg font-extrabold text-[var(--text-primary)]">{s.value}</dd>
          </div>
        ))}
      </dl>

      {isNew ? (
        <p className="mt-4 rounded-2xl bg-[var(--success-bg)] px-4 py-3 text-sm text-[var(--text-primary)]">
          {tr(
            'This will be one of their first talks. Be kind — everyone starts somewhere.',
            "Bu uning ilk suhbatlaridan biri bo'ladi. Unga mehribon bo'ling — hamma shunday boshlagan."
          )}
        </p>
      ) : p.positivePct != null && p.positivePct >= 80 ? (
        <p className="mt-4 rounded-2xl bg-[var(--primary-subtle)] px-4 py-3 text-sm text-[var(--text-primary)] flex items-center gap-2">
          <ThumbsUp size={16} className="shrink-0 text-[var(--primary)]" aria-hidden="true" />
          {tr('People enjoy talking with this partner.', 'Odamlar bu sherik bilan gaplashishni yoqtiradi.')}
        </p>
      ) : null}

      <button
        type="button"
        disabled={connecting}
        onClick={() => onCall(p)}
        className={`mt-5 w-full min-h-[52px] rounded-2xl text-white text-base font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60 ${
          ready ? 'bg-emerald-700' : 'bg-[var(--primary)]'
        }`}
      >
        {ready ? <PhoneIncoming size={20} aria-hidden="true" /> : <PhoneCall size={20} aria-hidden="true" />}
        {ready ? tr('Talk now', 'Hozir gaplashish') : tr('Call', "Qo'ng'iroq qilish")}
      </button>
      {!ready && (
        <p className="mt-2 text-center text-xs text-[var(--text-tertiary)] flex items-center justify-center gap-1">
          <MessageCircle size={13} aria-hidden="true" />
          {tr('They get a call invite and can accept or skip.', "Unga taklif boradi, u qabul qilishi yoki o'tkazib yuborishi mumkin.")}
        </p>
      )}
    </Modal>
  );
}
