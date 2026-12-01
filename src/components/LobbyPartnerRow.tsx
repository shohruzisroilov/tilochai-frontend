import { Crown, PhoneCall, PhoneIncoming } from 'lucide-react';
import Avatar from './Avatar';
import { getLevelCode } from '../lib/utils';
import type { LobbyPartner } from '../types';

interface LobbyPartnerRowProps {
  partner: LobbyPartner;
  /**
   * 'ready' — this person is searching right now, so a tap pairs instantly (green).
   * 'online' — idle in the app; a tap rings them (brand colour).
   */
  variant: 'ready' | 'online';
  connecting: boolean;
  onCall: (partner: LobbyPartner) => void;
  onOpen: (partner: LobbyPartner) => void;
}

/**
 * One row of the home lobby.
 *
 * Laid out so the decision "do I want to talk to this person?" can be made without
 * opening anything: face with level, name, rating, how experienced they are, and the
 * action on the right. Tapping the rest of the row opens their profile first.
 *
 * Two separate buttons rather than one clickable row with a nested button: a button
 * inside a button is invalid HTML and screen readers announce it unpredictably.
 */
export default function LobbyPartnerRow({ partner: p, variant, connecting, onCall, onOpen }: LobbyPartnerRowProps) {
  const isNew = p.talksCount === 0;
  const good = p.goodCount ?? 0;
  const bad = p.badCount ?? 0;
  const rated = good + bad > 0;
  const levelCode = getLevelCode(p.level);
  const gender = p.gender === 'female' ? 'Female' : p.gender === 'male' ? 'Male' : null;
  const ready = variant === 'ready';

  return (
    <li className="flex items-center gap-3 py-3 px-3.5">
      <button
        type="button"
        onClick={() => onOpen(p)}
        className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl active:opacity-70 transition-opacity"
        aria-label={`${p.displayName}, level ${levelCode}. Open profile`}
      >
        <div className="flex flex-col items-center gap-1 shrink-0">
          <Avatar name={p.displayName} avatarUrl={p.avatarUrl ?? undefined} size={52} isPremium={p.isPremium} levelCode={levelCode} />
          <span className="text-2xs font-semibold text-success leading-none">
            {ready ? 'searching' : 'online'}
          </span>
        </div>

        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            {p.isPremium && <Crown size={16} className="shrink-0 text-vip" fill="currentColor" aria-hidden="true" />}
            <span className="text-base font-bold text-content truncate">{p.displayName}</span>
            {p.isFriend && (
              <span className="shrink-0 px-1.5 py-0.5 rounded-sm bg-primary-subtle text-primary text-2xs font-bold leading-none">
                {'Friend'}
              </span>
            )}
          </div>
          <div className="text-sm text-content-secondary truncate">
            {isNew ? (
              <span className="font-semibold text-success">{'New here'}</span>
            ) : rated ? (
              <span>👍 {good} · 👎 {bad}</span>
            ) : null}
            {gender && <span>{isNew || rated ? ' · ' : ''}{gender}</span>}
          </div>
          {!isNew && (
            <div className="text-sm text-content-tertiary">
              {`${p.talksCount} ${p.talksCount === 1 ? 'talk' : 'talks'}`}
            </div>
          )}
        </div>
      </button>

      <button
        type="button"
        disabled={connecting}
        onClick={() => onCall(p)}
        // Fixed width so "Talk now" and "Call" rows keep their buttons in one column.
        className="flex flex-col items-center gap-1 shrink-0 w-[76px] active:scale-95 transition-transform disabled:opacity-55"
        aria-label={ready ? `Talk now with ${p.displayName}` : `Call ${p.displayName}`}
      >
        <span
          className={`w-12 h-12 rounded-full text-on-brand flex items-center justify-center ${
            ready ? 'bg-success-strong' : 'bg-brand'
          }`}
        >
          {ready ? <PhoneIncoming size={20} aria-hidden="true" /> : <PhoneCall size={20} aria-hidden="true" />}
        </span>
        <span className="text-2xs font-bold text-content-secondary uppercase tracking-wide">
          {ready ? 'Talk now' : 'Call'}
        </span>
      </button>
    </li>
  );
}
