import React from 'react';
import { PhoneCall, X } from 'lucide-react';
import Avatar from './Avatar';
import useAppStore from '../store/useAppStore';

export default function IncomingCallBanner() {
  const { incomingCallInvite, setIncomingCallInvite, closeFriendsModal, navigate } = useAppStore();

  if (!incomingCallInvite) return null;

  const { roomCode, from } = incomingCallInvite;

  return (
    <div
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[9998] w-[calc(100%-24px)] max-w-md rounded-2xl p-3 bg-[var(--surface)] border border-[var(--primary)] shadow-2xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2"
      role="alert"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Avatar name={from.displayName} avatarUrl={from.avatarUrl || undefined} size={38} />
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
            {from.displayName}
          </div>
          <div className="text-[11px] text-[var(--primary)] font-semibold">
            Inviting you to an English call...
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            setIncomingCallInvite(null);
            closeFriendsModal();
            navigate('matching', { roomCode });
          }}
          className="h-9 px-3.5 rounded-full bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-transform"
        >
          <PhoneCall size={14} />
          <span>Join</span>
        </button>
        <button
          type="button"
          onClick={() => setIncomingCallInvite(null)}
          className="w-9 h-9 rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] flex items-center justify-center"
          aria-label="Decline call"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
