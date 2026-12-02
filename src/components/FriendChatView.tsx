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

function dayLabel(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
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
  onUnfriend: () => void;
  scrollRef: React.RefObject<HTMLDivElement>;
  onClose: () => void;
  onCall: (friendUserId: string) => void;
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
  onUnfriend,
  scrollRef,
  onClose,
  onCall,
  onSend,
}: FriendChatViewProps) {
  return (
    <div className="fixed top-[var(--visual-top,0px)] left-0 right-0 h-[var(--visual-vh,100dvh)] w-full max-w-[680px] mx-auto flex flex-col overflow-hidden bg-bg">
      <header className="app-bar gap-2 px-3 bg-bg">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              tapHaptic('light');
              onClose();
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content shrink-0"
            aria-label={"Back to chats"}
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>

          <div className="relative shrink-0">
            <Avatar
              name={activeFriend.displayName}
              avatarUrl={activeFriend.avatarUrl}
              size={40}
              isPremium={activeFriend.isPremium}
            />
            <span
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-bg ${
                activeFriend.online ? 'bg-success' : 'bg-content-tertiary'
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-base sm:text-lg font-semibold text-content truncate leading-tight">
              {activeFriend.displayName}
            </div>
            {/* Mockup 6b: "B1 · Online" in one line */}
            <div className={`text-xs font-semibold truncate ${activeFriend.online ? 'text-success' : 'text-content-secondary'}`}>
              {[activeFriend.level ? LEVEL_CODES[activeFriend.level] : null, activeFriend.online ? 'Online' : 'Offline']
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeFriend.online && (
            <button
              type="button"
              disabled={busyId === `call:${activeFriend.userId}`}
              onClick={() => onCall(activeFriend.userId)}
              className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 rounded-full bg-success-strong text-on-brand text-sm font-semibold inline-flex items-center gap-1.5 active:scale-[0.97] transition-transform disabled:opacity-45"
            >
              <PhoneCall size={16} aria-hidden="true" />
              <span>{"Call"}</span>
            </button>
          )}
          {/* Not in mockup 6b, but the owner kept it: the only place to remove a friend.
              Two taps (icon → red "Remove?") so it can't happen by accident. */}
          {confirmUnfriend ? (
            <button
              type="button"
              disabled={busyId === `unfriend:${activeFriend.userId}`}
              onClick={onUnfriend}
              className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 rounded-full bg-danger-soft border border-danger-border text-danger-text text-sm font-semibold disabled:opacity-45"
            >
              {"Remove?"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmUnfriend(true)}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface border border-border inline-flex items-center justify-center text-content-secondary"
              aria-label={"Remove friend"}
            >
              <UserMinus size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-3 space-y-3">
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
          messages.map((m, i) => {
            const isMine = m.senderId === currentUserId;
            // Day chip ("Today", "Yesterday", "Nov 28") before the first message of each day.
            const day = dayLabel(m.createdAt);
            const showDay = day && day !== dayLabel(messages[i - 1]?.createdAt);
            return (
              <React.Fragment key={m.id}>
              {showDay && (
                <div className="flex justify-center">
                  <span className="px-3 py-1 rounded-full bg-surface border border-border text-xs text-content-secondary">{day}</span>
                </div>
              )}
              <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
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
              </React.Fragment>
            );
          })
        )}
      </div>

      {/* Quick Starter Chips + Composer */}
      <div className="px-3 pt-2.5 pb-[calc(12px+var(--safe-bottom))] border-t border-border bg-bg space-y-2 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {QUICK_STARTERS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => onSend(q)}
              className="shrink-0 min-h-[36px] px-3.5 rounded-full bg-surface border border-border text-xs font-semibold text-content-secondary active:scale-95 transition-transform disabled:opacity-45"
            >
              {q}
            </button>
          ))}
        </div>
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
            onFocus={() => {
              window.setTimeout(() => {
                if (scrollRef.current) {
                  scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                }
              }, 240);
            }}
            maxLength={1000}
            enterKeyHint="send"
            aria-label={`Message ${activeFriend.displayName}`}
            placeholder={`Message ${activeFriend.displayName}...`}
            className="input-base flex-1 min-w-0 min-h-[44px] !rounded-full bg-surface py-0 px-4 sm:px-5"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="w-11 h-11 rounded-full bg-brand text-on-brand flex items-center justify-center shrink-0 disabled:opacity-40 active:scale-95 transition-transform"
            aria-label={"Send message"}
          >
            <Send size={16} aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
