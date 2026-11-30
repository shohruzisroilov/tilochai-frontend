import React from 'react';
import { ArrowLeft, PhoneCall, Send, UserMinus } from 'lucide-react';
import Avatar from './Avatar';
import { LEVEL_CODES } from '../lib/utils';
import { tapHaptic } from '../utils/haptics';

import { useTr } from '../i18n';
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
  const tr = useTr();
  return (
    <div className="fixed inset-0 w-full max-w-[540px] mx-auto flex flex-col overflow-hidden bg-[var(--bg)]">
      <header className="flex items-center justify-between gap-2.5 px-3.5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] bg-[var(--surface)] border-b border-[var(--border)] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              tapHaptic('light');
              onClose();
            }}
            className="w-11 h-11 rounded-full flex items-center justify-center bg-[var(--surface-2)] text-[var(--text-primary)] shrink-0"
            aria-label={tr("Back to chats", "Chatlarga qaytish")}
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
                activeFriend.online ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="text-sm font-extrabold text-[var(--text-primary)] truncate">
              {activeFriend.displayName}
            </div>
            <div className="text-[11px] font-medium flex items-center gap-1.5">
              <span className={activeFriend.online ? 'text-emerald-500 font-bold' : 'text-[var(--text-secondary)]'}>
                {activeFriend.online ? tr('Online now', 'Hozir onlayn') : tr('Offline', 'Oflayn')}
              </span>
              {activeFriend.level ? (
                <span className="text-[var(--text-tertiary)]">· {LEVEL_CODES[activeFriend.level] || ''}</span>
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
              className="h-9 px-3.5 rounded-full bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform disabled:opacity-60"
            >
              <PhoneCall size={14} />
              <span>{tr("Call", "Qo'ng'iroq")}</span>
            </button>
          )}
          {confirmUnfriend ? (
            <button
              type="button"
              onClick={onUnfriend}
              className="h-9 px-3 rounded-full bg-rose-500/15 text-rose-500 text-xs font-bold"
            >
              {tr("Remove?", "O'chirilsinmi?")}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmUnfriend(true)}
              className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
              aria-label={tr("Remove friend", "Do'stni o'chirish")}
            >
              <UserMinus size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-2.5">
        {chatLoading ? (
          <div className="text-center text-xs text-[var(--text-secondary)] py-12">{tr("Loading chat…", "Chat yuklanmoqda…")}</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 px-6 space-y-2">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              Say hello to {activeFriend.displayName}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {activeFriend.online
                ? tr('Online now. Tap Call or send a message.', "Hozir onlayn. Qo'ng'iroq qiling yoki xabar yozing.")
                : tr('Offline now. Leave a message for later.', 'Hozir oflayn. Keyinroq uchun xabar qoldiring.')}
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.senderId === currentUserId;
            return (
              <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-[13.5px] leading-relaxed break-words ${
                    isMine
                      ? 'bg-[var(--primary)] text-white rounded-br-sm'
                      : 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-bl-sm'
                  }`}
                >
                  <div>{m.body}</div>
                  <div
                    className={`text-[10px] mt-0.5 text-right ${
                      isMine ? 'text-white/70' : 'text-[var(--text-tertiary)]'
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
      <div className="px-3.5 pt-2 pb-[calc(12px+env(safe-area-inset-bottom,0px))] border-t border-[var(--border)] bg-[var(--surface)] space-y-2 shrink-0">
        {!draft && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_STARTERS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onSend(q)}
                className="shrink-0 px-3 py-1.5 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-[11px] font-bold active:scale-95 transition-transform"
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
            placeholder={tr("Write a message…", "Xabar yozing…")}
            className="flex-1 min-w-0 h-11 px-4 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="w-11 h-11 rounded-full bg-[var(--primary)] text-white flex items-center justify-center shrink-0 disabled:opacity-40 active:scale-95 transition-transform"
            aria-label={tr("Send message", "Yuborish")}
          >
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}
