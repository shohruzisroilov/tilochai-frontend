import React, { useEffect } from 'react';
import { PhoneCall, PhoneOff } from 'lucide-react';
import Avatar from './Avatar';
import useAppStore from '../store/useAppStore';
import { declineFriendCallInvite } from '../api/endpoints';
import { tapHaptic } from '../utils/haptics';
import { playCallDeclinedSound, playConfirmSound, stopAllCallLoops } from '../utils/audio';

import { useTr } from '../i18n';
export default function IncomingCallBanner() {
  const tr = useTr();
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
      className="fixed top-[calc(12px+env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-[9998] w-[calc(100%-24px)] max-w-md rounded-2xl p-3.5 bg-[var(--surface)] border border-emerald-500/60 shadow-2xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2"
      role="alert"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative shrink-0">
          <span className="absolute -inset-1 rounded-full bg-emerald-500/25 animate-ping" />
          <Avatar name={from.displayName} avatarUrl={from.avatarUrl || undefined} size={42} />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-extrabold text-[var(--text-primary)] truncate">
            {from.displayName}
          </div>
          <div className="text-xs text-emerald-500 font-bold">
            {tr("Incoming speaking call...", "Kiruvchi qo'ng'iroq...")}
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
          className="w-11 h-11 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center active:scale-95 transition-transform"
          aria-label={tr("Decline call", "Rad etish")}
        >
          <PhoneOff size={17} />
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
          className="h-11 px-4 rounded-full bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-transform"
        >
          <PhoneCall size={15} />
          <span>{tr("Answer", "Javob berish")}</span>
        </button>
      </div>
    </div>
  );
}
