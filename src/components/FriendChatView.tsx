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
      <header className="app-bar gap-3 px-4 bg-bg">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              tapHaptic('light');
              onClose();
            }}
            className="w-11 h-11 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content shrink-0"
            aria-label={"Back to chats"}
          >
            <ArrowLeft size={20} />
          </button>

          <div className="relative shrink-0">
            <Avatar
              name={activeFriend.displayName}
              avatarUrl={activeFriend.avatarUrl}
              size={38}
              isPremium={activeFriend.isPremium}
            />
            <span
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-bg ${
                activeFriend.online ? 'bg-success' : 'bg-content-tertiary'
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="text-lg font-semibold text-content truncate leading-tight">
              {activeFriend.displayName}
            </div>
            <div className="text-xs flex items-center gap-1.5">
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
              className="min-h-[40px] px-4 rounded-full bg-success-strong text-on-brand text-sm font-semibold inline-flex items-center gap-1.5 active:scale-[0.97] transition-transform disabled:opacity-45"
            >
              <PhoneCall size={16} />
              <span>{"Call"}</span>
            </button>
          )}
          {confirmUnfriend ? (
            <button
              type="button"
              onClick={onUnfriend}
              className="chip bg-danger-soft text-danger-text border-danger-border"
            >
              {"Remove?"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmUnfriend(true)}
              className="w-10 h-10 rounded-full border border-border bg-surface inline-flex items-center justify-center text-content-secondary"
              aria-label={"Remove friend"}
            >
              <UserMinus size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-3 space-y-3">
        {chatLoading ? (
          <div className="text-center text-sm text-content-secondary py-12">{"Loading chat…"}</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 px-6 space-y-2">
            <p className="empty-state__title">
              Say hello to {activeFriend.displayName}
            </p>
            <p className="empty-state__text mx-auto">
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
                  className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-base leading-snug break-words ${
                    isMine
                      ? 'bg-brand text-on-brand rounded-tr-sm'
                      : 'bg-surface text-content border border-border rounded-tl-sm'
                  }`}
                >
                  <div>{m.body}</div>
                  <div
                    className={`text-xs mt-0.5 text-right tabular-nums ${
                      isMine ? 'text-on-brand opacity-75' : 'text-content-tertiary'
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
      <div className="px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))] border-t border-border bg-bg space-y-2 shrink-0">
        {!draft && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_STARTERS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onSend(q)}
                className="chip shrink-0 bg-surface text-content-secondary text-xs"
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
            className="input-base flex-1 min-w-0 min-h-[44px] !rounded-full bg-surface py-0 px-5"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="w-11 h-11 rounded-full bg-brand text-on-brand flex items-center justify-center shrink-0 disabled:opacity-40 active:scale-95 transition-transform"
            aria-label={"Send message"}
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
