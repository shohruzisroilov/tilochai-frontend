import { useEffect } from 'react';
import { PhoneCall, PhoneOff } from 'lucide-react';
import Avatar from './Avatar';
import { getLevelCode } from '../lib/utils';
import useAppStore from '../store/useAppStore';
import { declineFriendCallInvite } from '../api/endpoints';
import { tapHaptic } from '../utils/haptics';
import { playCallDeclinedSound, playConfirmSound, stopAllCallLoops } from '../utils/audio';

export default function IncomingCallBanner() {
  // Mounted for the whole session, so it subscribes to its own fields only — reading
  // the whole store re-rendered it on every chat message and typing ping.
  const incomingCallInvite = useAppStore((s) => s.incomingCallInvite);
  const setIncomingCallInvite = useAppStore((s) => s.setIncomingCallInvite);
  const navigate = useAppStore((s) => s.navigate);

  useEffect(() => {
    if (!incomingCallInvite) {
      stopAllCallLoops();
      return;
    }
    const timer = window.setTimeout(() => {
      stopAllCallLoops();
      setIncomingCallInvite(null);
    }, 55_000);
    return () => {
      window.clearTimeout(timer);
      stopAllCallLoops();
    };
  }, [incomingCallInvite, setIncomingCallInvite]);

  if (!incomingCallInvite) return null;

  const { roomCode, from, isFriend } = incomingCallInvite;
  // Mockup 12a: "Aziz · B1 · Friend"
  const subtitle = [from.displayName, from.level ? getLevelCode(from.level) : null, isFriend ? 'Friend' : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      className="fixed top-[calc(12px+var(--safe-top))] left-1/2 -translate-x-1/2 z-[9998] w-[calc(100%-24px)] max-w-md rounded-2xl p-3.5 sm:p-4 bg-surface border border-success shadow-lg flex items-center justify-between gap-2.5 sm:gap-3 fade-in"
      role="alert"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative shrink-0">
          <span className="absolute bottom-0 right-0 z-10 w-3 h-3 rounded-full bg-success border-2 border-[var(--surface)]" aria-hidden="true" />
          <Avatar name={from.displayName} avatarUrl={from.avatarUrl || undefined} size={42} />
        </div>
        <div className="min-w-0">
          <div className="text-xs text-success font-semibold uppercase tracking-wide">
            {"Incoming voice call"}
          </div>
          <div className="text-base font-semibold text-content truncate">
            {subtitle}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            tapHaptic('light');
            stopAllCallLoops();
            playCallDeclinedSound();
            setIncomingCallInvite(null);
            declineFriendCallInvite(from.id).catch(() => {});
          }}
          className="w-11 h-11 rounded-full bg-danger text-on-brand flex items-center justify-center active:scale-95 transition-transform"
          aria-label={"Decline call"}
        >
          <PhoneOff size={20} />
        </button>
        <button
          type="button"
          onClick={() => {
            tapHaptic('medium');
            stopAllCallLoops();
            playConfirmSound();
            setIncomingCallInvite(null);
            navigate('matching', { roomCode });
          }}
          className="w-11 h-11 rounded-full bg-success-strong text-on-brand flex items-center justify-center active:scale-95 transition-transform"
          aria-label={"Answer"}
        >
          <PhoneCall size={20} />
        </button>
      </div>
    </div>
  );
}
