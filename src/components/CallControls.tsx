import { useT } from '../i18n';
import { tapHaptic } from '../utils/haptics';
import { playMicToggleSound, playTapSound } from '../utils/audio';

function MicIcon({ off }: { off: boolean }) {
  if (off) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="2" y1="2" x2="22" y2="22" />
        <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" />
        <path d="M5 10v2a7 7 0 0 0 12 5" />
        <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" />
        <path d="M9 9v3a3 3 0 0 0 5.12 2.12" />
        <line x1="12" y1="19" x2="12" y2="22" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="22" />
    </svg>
  );
}

function CamIcon({ off }: { off: boolean }) {
  if (off) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="2" y1="2" x2="22" y2="22" />
        <path d="M10.66 6H14a2 2 0 0 1 2 2v2.5l5.25-3.15A1 1 0 0 1 23 8.2v7.6a1 1 0 0 1-1.75.85L16 13.5V16a2 2 0 0 1-2 2H6.66" />
        <rect x="2" y="6" width="14" height="12" rx="2" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m22 8-6 4 6 4V8Z" />
      <rect width="14" height="12" x="2" y="6" rx="2" />
    </svg>
  );
}

function ChatBubbleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      <circle cx="8.5" cy="11.5" r="1" fill="currentColor" />
      <circle cx="12" cy="11.5" r="1" fill="currentColor" />
      <circle cx="15.5" cy="11.5" r="1" fill="currentColor" />
    </svg>
  );
}

function PhoneHangupIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08C.11 12.9 0 12.65 0 12.37c0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.66c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.1-.7-.28-.79-.73-1.68-1.36-2.66-1.85-.33-.16-.56-.51-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z" />
    </svg>
  );
}

interface CallControlsProps {
  micOn: boolean;
  camOn: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onEnd: () => void;
  onOpenChat: () => void;
  unread?: number;
  speaking?: boolean;
  hidden?: boolean;
  showCamera?: boolean;
  elapsedText?: string;
  partnerConnected?: boolean;
}

export default function CallControls({
  micOn,
  camOn,
  onToggleMic,
  onToggleCam,
  onEnd,
  onOpenChat,
  unread = 0,
  speaking = false,
  hidden = false,
  showCamera = true,
  elapsedText,
  partnerConnected = false,
}: CallControlsProps) {
  const t = useT();

  const handleMic = () => {
    tapHaptic();
    playMicToggleSound(!micOn);
    onToggleMic();
  };
  const handleCam = () => {
    tapHaptic();
    playTapSound();
    onToggleCam();
  };
  const handleEnd = () => {
    tapHaptic('medium');
    playTapSound();
    onEnd();
  };
  const handleChat = () => {
    tapHaptic();
    playTapSound();
    onOpenChat();
  };

  if (elapsedText) {
    // Voice & video call dock (design-reference/4._voice_call & 4a._video_call):
    // four equal tiles — Mute, Camera, Chat, End.
    return (
      <div className={`cc-dock${hidden ? ' cc-bar--hidden' : ''}`} aria-hidden={hidden}>
        <span className="sr-only" aria-live="polite">
          {partnerConnected ? "You're talking" : t('call.waiting')} {elapsedText}
        </span>
        <div className="cc-dock__inner">
          <button
            type="button"
            className={`cc-tile${!micOn ? ' cc-tile--muted' : ''}${speaking ? ' cc-tile--speaking' : ''}`}
            onClick={handleMic}
            aria-label={micOn ? t('cc.mute') : t('cc.unmute')}
            aria-pressed={!micOn}
          >
            <MicIcon off={!micOn} />
            <span className="cc-tile__label">{micOn ? t('cc.mute') : t('cc.unmute')}</span>
          </button>
          {showCamera && (
            <button
              type="button"
              className={`cc-tile${camOn ? ' cc-tile--cam-on' : ''}`}
              onClick={handleCam}
              aria-label={camOn ? t('cc.stop') : t('cc.camera')}
              aria-pressed={camOn}
            >
              <CamIcon off={!camOn} />
              <span className="cc-tile__label">{t('cc.camera')}</span>
            </button>
          )}
          <button
            type="button"
            className="cc-tile"
            onClick={handleChat}
            aria-label={t('cc.chat')}
          >
            <ChatBubbleIcon />
            <span className="cc-tile__label">{t('cc.chat')}</span>
            {unread > 0 && <span className="cc-badge">{unread > 9 ? '9+' : unread}</span>}
          </button>
          <button
            type="button"
            className="cc-tile cc-tile--end"
            onClick={handleEnd}
            aria-label={t('cc.end')}
          >
            <PhoneHangupIcon />
            <span className="cc-tile__label">{t('cc.end')}</span>
          </button>
        </div>
        <style>{`
          /* Ovozli/video qo'ng'iroq paneli: pastda suzuvchi karta, ichida 4 ta teng plitka
             (design-reference/4._voice_call & 4a._video_call). */
          .cc-dock {
            position: absolute;
            left: var(--space-4);
            right: var(--space-4);
            bottom: calc(var(--space-3) + env(safe-area-inset-bottom, 0px));
            z-index: 25;
            transition: transform 0.24s var(--ease-out), opacity 0.24s ease;
          }
          .cc-bar--hidden {
            transform: translateY(140%);
            opacity: 0;
            pointer-events: none;
          }
          .cc-dock__inner {
            max-width: 440px;
            margin: 0 auto;
            display: grid;
            grid-auto-flow: column;
            grid-auto-columns: minmax(0, 1fr);
            gap: var(--space-2);
            padding: var(--space-3);
            border-radius: var(--radius-xl);
            background: var(--bg-secondary);
            border: 1px solid var(--border);
            box-shadow: var(--shadow-md);
          }
          .cc-tile {
            position: relative;
            min-height: 56px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 4px;
            border-radius: var(--radius-md);
            background: var(--surface-2);
            color: var(--text-primary);
            transition: transform var(--t), background var(--t), color var(--t);
          }
          .cc-tile:active { transform: scale(0.96); }
          .cc-tile__label {
            font-size: var(--text-2xs);
            font-weight: var(--weight-semi);
            line-height: 1;
          }
          .cc-tile--cam-on {
            background: var(--brand);
            color: var(--on-brand);
          }
          /* Mikrofon o'chiq: teskari rang — holat bir qarashda ko'rinsin. */
          .cc-tile--muted {
            background: var(--text-primary);
            color: var(--bg);
          }
          .cc-tile--speaking { color: var(--success); }
          .cc-tile--end {
            background: var(--danger);
            color: var(--on-brand);
          }
          .cc-badge {
            position: absolute;
            top: 6px;
            right: 10px;
            min-width: 16px;
            height: 16px;
            padding: 0 var(--space-1);
            border-radius: var(--radius-full);
            background: var(--danger);
            color: var(--on-brand);
            font-size: var(--text-2xs);
            font-weight: var(--weight-bold);
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2px solid var(--surface-2);
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className={`cc-bar${hidden ? ' cc-bar--hidden' : ''}`} aria-hidden={hidden}>
      <div className="cc-capsule">
        {/* Mic Column */}
        <button
          className={`cc-col${!micOn ? ' cc-col--muted' : ''}${speaking ? ' cc-col--speaking' : ''}`}
          onClick={handleMic}
          aria-label={micOn ? t('cc.mute') : t('cc.unmute')}
        >
          <div className="cc-icon-box">
            <MicIcon off={!micOn} />
          </div>
          <span className="cc-label">{micOn ? t('cc.mute') : t('cc.unmute')}</span>
        </button>

        {showCamera && (
          <>
            <div className="cc-divider" aria-hidden="true" />
            {/* Camera Column */}
            <button
              className={`cc-col${camOn ? ' cc-col--active' : ' cc-col--muted'}`}
              onClick={handleCam}
              aria-label={camOn ? t('cc.stop') : t('cc.camera')}
            >
              <div className="cc-icon-box">
                <CamIcon off={!camOn} />
              </div>
              <span className="cc-label">{camOn ? t('cc.stop') : t('cc.camera')}</span>
            </button>
          </>
        )}

        <div className="cc-divider" aria-hidden="true" />

        {/* Chat Column */}
        <button className="cc-col cc-col--chat" onClick={handleChat} aria-label={t('cc.chat')}>
          <div className="cc-icon-box">
            <ChatBubbleIcon />
            {unread > 0 && <span className="cc-badge">{unread > 9 ? '9+' : unread}</span>}
          </div>
          <span className="cc-label">{t('cc.chat')}</span>
        </button>

        <div className="cc-divider" aria-hidden="true" />

        {/* End Call Column */}
        <button className="cc-col cc-col--end" onClick={handleEnd} aria-label={t('cc.end')}>
          <div className="cc-end-btn">
            <PhoneHangupIcon />
          </div>
          <span className="cc-label cc-label--end">{t('cc.end')}</span>
        </button>
      </div>

      <style>{`
        /* Video rejimidagi boshqaruv kapsulasi: suzuvchi qatlam, tekis yuza. */
        .cc-bar {
          position: absolute;
          bottom: calc(env(safe-area-inset-bottom, 0px) + var(--space-4));
          left: var(--space-4);
          right: var(--space-4);
          z-index: 25;
          display: flex;
          justify-content: center;
          pointer-events: none;
          transition: transform 0.3s var(--ease-out), opacity 0.3s ease;
        }
        .cc-bar--hidden {
          transform: translateY(140%);
          opacity: 0;
        }
        .cc-capsule {
          pointer-events: auto;
          width: 100%;
          max-width: 375px;
          background: var(--surface);
          border: 1px solid var(--border-strong);
          border-radius: var(--radius-full);
          padding: var(--space-2) var(--space-3);
          display: flex;
          align-items: center;
          justify-content: space-between;
          box-shadow: var(--shadow-lg);
        }
        .cc-col {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--space-1);
          flex: 1;
          padding: var(--space-1) 0;
          color: var(--text-secondary);
          transition: transform var(--t), color var(--t);
          position: relative;
        }
        .cc-col:active { transform: scale(0.94); }
        .cc-icon-box {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          position: relative;
          color: currentColor;
          transition: background var(--t), color var(--t);
        }
        .cc-col--muted .cc-icon-box {
          background: var(--surface-2);
        }
        .cc-col--speaking .cc-icon-box {
          color: var(--success);
          animation: ccPulse 1.4s infinite;
        }
        @keyframes ccPulse {
          0% { box-shadow: 0 0 0 0 var(--success-bg); }
          70% { box-shadow: 0 0 0 8px transparent; }
          100% { box-shadow: 0 0 0 0 transparent; }
        }
        .cc-col--active .cc-icon-box { color: var(--primary); }
        .cc-divider {
          width: 1px;
          height: 28px;
          background: var(--border);
          flex-shrink: 0;
        }
        .cc-end-btn {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--danger);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--on-brand);
          transition: transform var(--t);
        }
        .cc-col--end:active .cc-end-btn { transform: scale(0.94); }
        .cc-label {
          font-size: var(--text-2xs);
          font-weight: var(--weight-semi);
          color: var(--text-secondary);
          line-height: 1;
        }
        .cc-label--end { color: var(--danger-text); }
        .cc-badge {
          position: absolute;
          top: 0;
          right: 0;
          background: var(--danger);
          color: var(--on-brand);
          font-size: var(--text-2xs);
          font-weight: var(--weight-bold);
          min-width: 16px;
          height: 16px;
          border-radius: var(--radius-full);
          padding: 0 var(--space-1);
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid var(--surface);
        }
      `}</style>
    </div>
  );
}
