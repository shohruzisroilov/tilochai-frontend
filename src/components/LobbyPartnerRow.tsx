import { Crown, ThumbsDown, ThumbsUp } from 'lucide-react';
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
 * One row of the home lobby, drawn as its own card (design-reference/2._home_lobby).
 *
 * Laid out so the decision "do I want to talk to this person?" can be made without
 * opening anything: face with a status dot, name with level/VIP/friend tags, ratings
 * and talk count, and the action pill on the right. Tapping the rest of the row opens
 * their profile first.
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
    <li className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-lg bg-surface border border-border transition-colors">
      <button
        type="button"
        onClick={() => onOpen(p)}
        className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 text-left rounded-lg active:opacity-70 transition-opacity"
        aria-label={`${p.displayName}, level ${levelCode}. Open profile`}
      >
        <div className="relative shrink-0">
          <Avatar name={p.displayName} avatarUrl={p.avatarUrl ?? undefined} size={48} isPremium={p.isPremium} />
          {/* Searching = green dot, idle in the app = amber dot (as in the mockup). */}
          <span
            className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-surface ${
              ready ? 'bg-success' : 'bg-vip'
            }`}
            aria-hidden="true"
          />
          <span className="sr-only">{ready ? 'searching' : 'online'}</span>
        </div>

        <div className="min-w-0 flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span className="text-base font-semibold text-content truncate">{p.displayName}</span>
            <span className="shrink-0 px-1.5 py-0.5 rounded-sm bg-surface-2 text-accent-cyan text-2xs font-bold leading-none">
              {levelCode}
            </span>
            {p.isPremium && (
              <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-vip-soft text-vip text-2xs font-bold leading-none">
                <Crown size={10} fill="currentColor" aria-hidden="true" />
                {'VIP'}
              </span>
            )}
            {p.isFriend && (
              <span className="shrink-0 px-1.5 py-0.5 rounded-sm bg-primary-subtle text-primary text-2xs font-bold leading-none">
                {'Friend'}
              </span>
            )}
          </div>
          <div className="text-sm text-content-secondary truncate tabular-nums">
            {isNew ? (
              <span className="font-semibold text-success">{'New here'}</span>
            ) : (
              <>
                {rated && (
                  <>
                    <span className="inline-flex items-center gap-0.5 text-success">
                      <ThumbsUp size={12} aria-hidden="true" />
                      {good}
                    </span>
                    {' · '}
                    <span className="inline-flex items-center gap-0.5">
                      <ThumbsDown size={12} aria-hidden="true" />
                      {bad}
                    </span>
                    {' · '}
                  </>
                )}
                <span>{`${p.talksCount} ${p.talksCount === 1 ? 'talk' : 'talks'}`}</span>
              </>
            )}
            {gender && <span>{' · '}{gender}</span>}
          </div>
        </div>
      </button>

      <button
        type="button"
        disabled={connecting}
        onClick={() => onCall(p)}
        className={`shrink-0 inline-flex items-center justify-center min-h-[44px] px-3 sm:px-4 rounded-full text-sm font-semibold text-on-brand active:scale-95 transition-transform disabled:opacity-55 ${
          ready ? 'bg-success-strong' : 'bg-brand'
        }`}
        aria-label={ready ? `Talk now with ${p.displayName}` : `Call ${p.displayName}`}
      >
        {ready ? 'Talk now' : 'Call'}
      </button>
    </li>
  );
}
