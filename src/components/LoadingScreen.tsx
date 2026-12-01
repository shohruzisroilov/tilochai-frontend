
interface LoadingScreenProps {
  compact?: boolean;
  label?: string;
}

function TilochMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={Math.round((size * 52) / 46)}
      height={size}
      viewBox="0 2 52 46"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="tiloch-mark"
    >
      {/* Left arm + vertical stem of the stylized T */}
      <path
        d="M 6 5 H 26 Q 29 5 29 8 V 44 Q 29 48 25 48 H 20 Q 16 48 16 44 V 19.5 Q 16 17 13.5 17 H 6 Q 2 17 2 13 V 9 Q 2 5 6 5 Z"
        fill="currentColor"
      />
      {/* Cyan speech-bubble wing completing the T */}
      <path
        className="tiloch-mark__bubble"
        d="M 35 5 H 46 Q 49 5 49 8 V 16 Q 49 19 46 19 H 38.5 L 33.2 24.2 Q 32 25.2 32 23.6 V 8 Q 32 5 35 5 Z"
        fill="var(--accent-cyan)"
      />
    </svg>
  );
}

export default function LoadingScreen({ compact = false, label }: LoadingScreenProps) {
  if (compact) {
    return (
      <div className="loading-inline" role="status" aria-label={label || 'Loading'}>
        <div className="loading-inline__mark">
          <TilochMark size={32} />
        </div>
        {label && <span className="loading-inline__text">{label}</span>}
        <style>{`
          .loading-inline {
            flex: 1;
            min-height: 220px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 12px;
            color: var(--text-primary);
            animation: fadeIn 0.2s ease both;
          }
          .loading-inline__mark {
            display: flex;
            align-items: center;
            justify-content: center;
            animation: tilochFloat 1.5s ease-in-out infinite;
          }
          .loading-inline__text {
            font-size: var(--text-xs);
            font-weight: 600;
            color: var(--text-secondary);
          }
          @keyframes tilochFloat {
            0%, 100% { transform: scale(1); opacity: 0.85; }
            50% { transform: scale(1.06); opacity: 1; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="loading-screen" role="status" aria-label="Loading Tiloch">
      <div className="loading-brand">
        <div className="tiloch-lockup">
          <TilochMark size={40} />
          <span className="tiloch-wordmark">
            iloch<span className="tiloch-wordmark__dot">.</span>
          </span>
        </div>

        <span className="loading-sub">{label || 'English Speaking Club'}</span>

        <div className="loading-track" aria-hidden="true">
          <div className="loading-track__bar" />
        </div>
      </div>

      <style>{`
        .loading-screen {
          flex: 1;
          min-height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          background:
            radial-gradient(circle at 50% 45%, rgba(55, 20, 182, 0.34) 0%, transparent 60%),
            var(--bg);
        }
        .light .loading-screen {
          background:
            radial-gradient(circle at 50% 45%, rgba(var(--primary-rgb), 0.12) 0%, transparent 60%),
            var(--bg);
        }
        .loading-brand {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          animation: fadeIn 0.28s ease both;
        }
        .tiloch-lockup {
          display: inline-flex;
          align-items: baseline;
          color: #FFFFFF;
          user-select: none;
        }
        .light .tiloch-lockup {
          color: #2E1065;
        }
        .tiloch-mark {
          display: block;
          flex-shrink: 0;
        }
        .tiloch-mark__bubble {
          transform-box: fill-box;
          transform-origin: bottom left;
          animation: bubblePulse 1.8s ease-in-out infinite;
        }
        .tiloch-wordmark {
          font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
          font-size: 46px;
          font-weight: 800;
          line-height: 1;
          letter-spacing: -0.045em;
          margin-left: -1px;
        }
        .tiloch-wordmark__dot {
          color: currentColor;
        }
        .loading-sub {
          font-size: var(--text-sm);
          font-weight: 600;
          letter-spacing: 0.03em;
          color: var(--text-secondary);
          margin-top: -10px;
        }
        .loading-track {
          width: 118px;
          height: 3.5px;
          border-radius: var(--radius-full);
          background: var(--surface-3);
          overflow: hidden;
          position: relative;
        }
        .loading-track__bar {
          position: absolute;
          inset: 0;
          width: 45%;
          border-radius: var(--radius-full);
          background: linear-gradient(90deg, #360CA8 0%, var(--accent-cyan) 100%);
          animation: loadingSlide 1.15s ease-in-out infinite;
        }

        @keyframes bubblePulse {
          0%, 100% { transform: scale(1); opacity: 0.92; }
          50% { transform: scale(1.08); opacity: 1; }
        }
        @keyframes loadingSlide {
          0% { transform: translateX(-110%); }
          100% { transform: translateX(240%); }
        }

        @media (prefers-reduced-motion: reduce) {
          .tiloch-mark__bubble,
          .loading-inline__mark,
          .loading-track__bar {
            animation: none;
          }
          .loading-track__bar {
            width: 100%;
            transform: none;
            opacity: 0.65;
          }
        }
      `}</style>
    </div>
  );
}
