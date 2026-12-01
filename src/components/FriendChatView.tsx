import React from 'react';
import { ArrowLeft, PhoneCall, Send, UserMinus } from 'lucide-react';
import Avatar from './Avatar';
import { LEVEL_CODES } from '../lib/utils';
import { tapHaptic } from '../utils/haptics';

const QUICK_STARTERS = ['Free to talk now?', "Let's practice!", 'In 10 mins?'];

function formatMsgTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

interface FriendChatViewProps {
  activeFriend: {
    userId: string;
    displayName: string;
    avatarUrl?: string;
    level?: number;
    online?: boolean;
    isPremium?: boolean;
  };
  currentUserId?: string | number;
  messages: any[];
  chatLoading: boolean;
  draft: string;
  setDraft: (val: string) => void;
  sending: boolean;
  busyId: string | null;
  confirmUnfriend: boolean;
  setConfirmUnfriend: (val: boolean) => void;
  scrollRef: React.RefObject<HTMLDivElement>;
  onClose: () => void;
  onCall: (friendUserId: string) => void;
  onUnfriend: () => void;
  onSend: (textToSend?: string) => void;
}

export default function FriendChatView({
  activeFriend,
  currentUserId,
  messages,
  chatLoading,
  draft,
  setDraft,
  sending,
  busyId,
  confirmUnfriend,
  setConfirmUnfriend,
  scrollRef,
  onClose,
  onCall,
  onUnfriend,
  onSend,
}: FriendChatViewProps) {
  return (
    <div className="fixed inset-0 w-full max-w-[540px] mx-auto flex flex-col overflow-hidden bg-bg">
      <header className="flex items-center justify-between gap-2.5 px-3.5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] bg-surface border-b border-border shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              tapHaptic('light');
              onClose();
            }}
            className="w-11 h-11 rounded-full flex items-center justify-center bg-surface-2 text-content shrink-0"
            aria-label={"Back to chats"}
          >
            <ArrowLeft size={18} />
          </button>

          <div className="relative shrink-0">
            <Avatar
              name={activeFriend.displayName}
              avatarUrl={activeFriend.avatarUrl}
              size={38}
              isPremium={activeFriend.isPremium}
            />
            <span
              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[var(--surface)] ${
                activeFriend.online ? 'bg-success' : 'bg-slate-400'
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="text-sm font-extrabold text-content truncate">
              {activeFriend.displayName}
            </div>
            <div className="text-2xs font-medium flex items-center gap-1.5">
              <span className={activeFriend.online ? 'text-success font-bold' : 'text-content-secondary'}>
                {activeFriend.online ? 'Online now' : 'Offline'}
              </span>
              {activeFriend.level ? (
                <span className="text-content-tertiary">· {LEVEL_CODES[activeFriend.level] || ''}</span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeFriend.online && (
            <button
              type="button"
              disabled={busyId === `call:${activeFriend.userId}`}
              onClick={() => onCall(activeFriend.userId)}
              className="h-9 px-3.5 rounded-full bg-success-strong text-on-brand text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform disabled:opacity-60"
            >
              <PhoneCall size={14} />
              <span>{"Call"}</span>
            </button>
          )}
          {confirmUnfriend ? (
            <button
              type="button"
              onClick={onUnfriend}
              className="h-9 px-3 rounded-full bg-danger-soft text-danger-text text-xs font-bold"
            >
              {"Remove?"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmUnfriend(true)}
              className="w-11 h-11 rounded-full flex items-center justify-center text-content-secondary hover:bg-surface-2"
              aria-label={"Remove friend"}
            >
              <UserMinus size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-2.5">
        {chatLoading ? (
          <div className="text-center text-xs text-content-secondary py-12">{"Loading chat…"}</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 px-6 space-y-2">
            <p className="text-sm font-bold text-content">
              Say hello to {activeFriend.displayName}
            </p>
            <p className="text-xs text-content-secondary">
              {activeFriend.online
                ? 'Online now. Call or say hi!'
                : 'Offline now. Leave a message. They will see it later.'}
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.senderId === currentUserId;
            return (
              <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-sm leading-relaxed break-words ${
                    isMine
                      ? 'bg-brand text-on-brand rounded-br-sm'
                      : 'bg-surface text-content border border-border rounded-bl-sm'
                  }`}
                >
                  <div>{m.body}</div>
                  <div
                    className={`text-2xs mt-0.5 text-right ${
                      isMine ? 'text-white/70' : 'text-content-tertiary'
                    }`}
                  >
                    {formatMsgTime(m.createdAt)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Starter Chips + Composer */}
      <div className="px-3.5 pt-2 pb-[calc(12px+env(safe-area-inset-bottom,0px))] border-t border-border bg-surface space-y-2 shrink-0">
        {!draft && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_STARTERS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onSend(q)}
                className="shrink-0 px-3 py-1.5 rounded-full bg-primary-subtle text-primary text-2xs font-bold active:scale-95 transition-transform"
              >
                {q}
              </button>
            ))}
          </div>
        )}
        <form
          className="flex items-center gap-2 min-w-0 w-full"
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={1000}
            placeholder={"Write a message…"}
            className="flex-1 min-w-0 h-11 px-4 rounded-full bg-surface-2 border border-border text-sm text-content outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="w-11 h-11 rounded-full bg-brand text-on-brand flex items-center justify-center shrink-0 disabled:opacity-40 active:scale-95 transition-transform"
            aria-label={"Send message"}
          >
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}
