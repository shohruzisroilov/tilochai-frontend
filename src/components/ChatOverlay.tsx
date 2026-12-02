import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useT } from '../i18n';
import { Message } from '../types';

const QUICK_PHRASES = ['Say it slower?', 'Nice point!', 'Can you type it?'];

function msgTime(d: string) {
  return new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

interface ChatOverlayProps {
  messages: Message[];
  isPartnerTyping?: boolean;
  sessionId?: string | number;
  onClose: () => void;
  sendMessage: (sessionId: string | number, text: string) => void;
  sendTyping: (sessionId: string | number) => void;
}

export default function ChatOverlay({
  messages,
  isPartnerTyping,
  sessionId,
  onClose,
  sendMessage,
  sendTyping,
}: ChatOverlayProps) {
  const t = useT();
  const [input, setInput] = useState('');
  const messagesRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const scrollToBottom = useCallback((smooth = true) => {
    const container = messagesRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    }
  }, []);

  useEffect(() => {
    scrollToBottom(false);
    const isTouch =
      typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (!isTouch) {
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 100);
    }
  }, [scrollToBottom]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    scrollToBottom(true);
  }, [messages, isPartnerTyping, scrollToBottom]);

  const handleSend = useCallback(() => {
    const c = input.trim();
    if (!c || !sessionId) return;
    sendMessage(sessionId, c);
    setInput('');

    const textarea = inputRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
    }

    inputRef.current?.focus();
  }, [input, sessionId, sendMessage]);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInput(e.target.value);

      const textarea = inputRef.current;
      if (textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = `${Math.min(textarea.scrollHeight, 100)}px`;
      }

      if (!sessionId) return;
      sendTyping(sessionId);
    },
    [sessionId, sendTyping]
  );

  const handleKey = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  return (
    <div className="chat-overlay">
      <div className="chat-overlay__header">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="chat-overlay__title">{t('co.title')}</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-soft border border-success/30 text-success text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
            {'In call'}
          </span>
        </div>
        <button className="chat-overlay__close" onClick={onClose} aria-label={"Close chat"}>
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div ref={messagesRef} className="chat-overlay__messages" role="log">
        <div className="self-center px-3 py-1 my-1 rounded-full bg-surface-2 border border-border text-xs font-medium text-content-secondary">
          {'Call started · Messages clear when you hang up'}
        </div>
        {messages.length === 0 && <div className="chat-overlay__empty">{t('co.empty')}</div>}
        {messages.map((msg, i) => {
          const isOwn = msg.is_own ?? msg.isOwn ?? false;
          const timeStr = msg.sent_at || msg.sentAt || new Date().toISOString();
          const prevTimeStr = i > 0 ? (messages[i - 1].sent_at || messages[i - 1].sentAt || '') : '';
          const showTime =
            i === 0 ||
            (prevTimeStr && Math.abs(new Date(timeStr).getTime() - new Date(prevTimeStr).getTime()) > 300000);
          return (
            <React.Fragment key={msg.id || i}>
              {showTime && <div className="chat-overlay__timesep">{msgTime(timeStr)}</div>}
              <div className={`co-msg ${isOwn ? 'co-msg--own' : 'co-msg--other'}`}>
                <div className={`co-bubble ${isOwn ? 'co-bubble--own' : 'co-bubble--other'}`}>
                  <p>{msg.content}</p>
                </div>
              </div>
            </React.Fragment>
          );
        })}
        {isPartnerTyping && (
          <div className="co-msg co-msg--other">
            <div className="co-bubble co-bubble--other co-typing">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </div>

      <div className="chat-overlay__composer px-3 pt-2.5 pb-[calc(14px+var(--safe-bottom))] border-t border-border bg-surface flex flex-col gap-2 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {QUICK_PHRASES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => {
                if (!sessionId) return;
                sendMessage(sessionId, phrase);
              }}
              className="min-h-[36px] px-3 rounded-full bg-surface border border-border text-xs font-medium text-content-secondary hover:text-content active:scale-95 transition-transform"
            >
              {phrase}
            </button>
          ))}
        </div>
        <div className="flex items-end gap-2">
          <div className="chat-overlay__input-wrap">
            <textarea
              ref={inputRef}
              className="chat-overlay__input"
              value={input}
              onChange={handleInput}
              onKeyDown={handleKey}
              onFocus={() => setTimeout(() => scrollToBottom(true), 240)}
              placeholder={'Send a quick word or note...'}
              enterKeyHint="send"
              rows={1}
              maxLength={2000}
            />
          </div>
          <button
            className={`chat-overlay__send${input.trim() ? ' active' : ''}`}
            onClick={handleSend}
            disabled={!input.trim()}
            aria-label={"Send"}
          >
            <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
            </svg>
          </button>
        </div>
      </div>

      <style>{`
        /* fixed: absolute bo'lganda input fokus olgach ota konteyner aylanib, sarlavha va yopish
           tugmasi ekran tepasidan chiqib ketardi. Kenglik ilova ustuni bilan bir xil. */
        /* design-reference/4._voice_call: chat opens as a bottom sheet over the call. */
        .chat-overlay {
          position: fixed; left: 0; right: 0; bottom: 0;
          height: min(75dvh, 620px);
          max-height: calc(var(--visual-vh, 100dvh) - var(--safe-top) - 12px);
          max-width: 680px; margin: 0 auto;
          border-top-left-radius: var(--radius-xl); border-top-right-radius: var(--radius-xl);
          border-top: 1px solid var(--border-strong);
          box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.45);
          overflow: hidden;
          background: var(--bg-secondary);
          display: flex; flex-direction: column;
          z-index: 50;
          animation: slideUp 0.26s var(--ease-out);
        }
        html.keyboard-open .chat-overlay {
          height: calc(var(--visual-vh, 100dvh) - var(--safe-top) - 12px);
        }
        html.keyboard-open .chat-overlay__composer {
          padding-bottom: 10px;
        }

        .chat-overlay__header {
          display: flex; align-items: center; justify-content: space-between;
          min-height: 60px;
          padding: 0 var(--space-3) 0 var(--space-4);
          border-bottom: 1px solid var(--border);
          background: var(--bg-secondary);
          flex-shrink: 0;
        }
        .chat-overlay__title {
          font-size: var(--text-lg); font-weight: var(--weight-bold);
        }
        .chat-overlay__close {
          width: 44px; height: 44px; border-radius: 50%;
          background: var(--surface-2);
          color: var(--text-secondary);
          display: flex; align-items: center; justify-content: center;
          transition: background var(--t), color var(--t);
        }
        .chat-overlay__close:active { background: var(--surface-2); color: var(--text-primary); }

        .chat-overlay__messages {
          flex: 1; min-height: 0; overflow-y: auto;
          padding: var(--space-3) 0 var(--space-2);
          display: flex; flex-direction: column; gap: var(--space-0-5);
          overscroll-behavior: contain;
        }
        .chat-overlay__empty {
          flex: 1; display: flex; align-items: center; justify-content: center;
          color: var(--text-secondary); font-size: var(--text-sm); padding: var(--space-7);
          text-align: center;
        }
        .chat-overlay__timesep {
          text-align: center; font-size: var(--text-xs);
          color: var(--text-secondary); padding: var(--space-1-5) 0;
        }

        .co-msg { display: flex; padding: var(--space-0-5) var(--space-3); }
        .co-msg--own   { justify-content: flex-end; }
        .co-msg--other { justify-content: flex-start; }
        .co-bubble {
          max-width: 80%; padding: var(--space-2) var(--space-3); border-radius: var(--radius-md);
          word-break: break-word;
          animation: fadeUp 0.15s ease forwards;
        }
        .co-bubble--own {
          background: var(--brand); color: var(--on-brand);
          border-bottom-right-radius: var(--radius-xs);
        }
        .co-bubble--other {
          background: var(--surface-2); color: var(--text-primary);
          border-bottom-left-radius: var(--radius-xs);
        }
        .co-bubble p { font-size: var(--text-base); line-height: 1.45; }
        .co-typing {
          display: flex; gap: var(--space-1); align-items: center;
          padding: var(--space-3) var(--space-4);
        }
        .co-typing span {
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--text-secondary);
          animation: typingDot 1.2s infinite;
        }
        .co-typing span:nth-child(2) { animation-delay: 0.2s; }
        .co-typing span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes typingDot {
          0%,60%,100% { transform: translateY(0); }
          30%          { transform: translateY(-5px); }
        }

        .chat-overlay__input-wrap {
          flex: 1; min-width: 0; background: var(--surface-2);
          border: 1px solid var(--border); border-radius: var(--radius-full);
          padding: var(--space-2) var(--space-4); min-height: 44px;
          display: flex; align-items: center;
          transition: border-color var(--t), box-shadow var(--t);
        }
        .chat-overlay__input-wrap:focus-within {
          border-color: var(--primary);
          box-shadow: 0 0 0 3px var(--primary-subtle);
        }
        .chat-overlay__input {
          width: 100%; background: transparent; color: var(--text-primary);
          font-size: max(16px, var(--text-base)); resize: none; max-height: 100px; line-height: 1.4;
          border: none !important; outline: none !important; box-shadow: none !important;
          font-family: inherit; -webkit-tap-highlight-color: transparent;
        }
        .chat-overlay__input:focus {
          border: none !important; outline: none !important; box-shadow: none !important;
        }
        .chat-overlay__input::placeholder { color: var(--text-tertiary); }
        .chat-overlay__send {
          width: 44px; height: 44px; border-radius: var(--radius-full);
          background: var(--surface-2); color: var(--text-tertiary);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; transition: all var(--t);
          border: none; outline: none;
        }
        .chat-overlay__send.active {
          background: var(--brand); color: var(--on-brand);
        }
        .chat-overlay__send:active:not(:disabled) { transform: scale(0.94); }
      `}</style>
    </div>
  );
}
