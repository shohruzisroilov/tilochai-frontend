import { useEffect } from 'react';
import { PhoneCall, PhoneOff } from 'lucide-react';
import Avatar from './Avatar';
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
    }, 35_000);
    return () => {
      window.clearTimeout(timer);
      stopAllCallLoops();
    };
  }, [incomingCallInvite, setIncomingCallInvite]);

  if (!incomingCallInvite) return null;

  const { roomCode, from } = incomingCallInvite;

  return (
    <div
      className="fixed top-[calc(12px+env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-[9998] w-[calc(100%-24px)] max-w-md rounded-2xl p-3 bg-surface border border-border-strong shadow-lg flex items-center justify-between gap-3 fade-in"
      role="alert"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative shrink-0">
          <span className="absolute -inset-1 rounded-full bg-success-soft animate-ping" />
          <Avatar name={from.displayName} avatarUrl={from.avatarUrl || undefined} size={42} />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-content truncate">
            {from.displayName}
          </div>
          <div className="text-xs text-success font-semibold">
            {"Incoming call…"}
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
          className="btn-icon bg-danger-soft text-danger-text"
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
          className="chip chip--success min-h-[44px] px-4"
        >
          <PhoneCall size={16} />
          <span>{"Answer"}</span>
        </button>
      </div>
    </div>
  );
}
