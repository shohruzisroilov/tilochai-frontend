import React from 'react';
import { Mic } from 'lucide-react';

interface LoadingScreenProps {
  compact?: boolean;
  label?: string;
}

export default function LoadingScreen({ compact = false, label }: LoadingScreenProps) {
  if (compact) {
    return (
      <div className="loading-inline" role="status" aria-label={label || 'Loading'}>
        <div className="loading-spinner" />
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
            animation: fadeIn 0.2s ease both;
          }
          .loading-spinner {
            width: 30px;
            height: 30px;
            border-radius: 50%;
            border: 2.5px solid var(--primary-subtle);
            border-top-color: var(--primary);
            border-right-color: var(--accent-cyan);
            animation: spin 0.75s linear infinite;
          }
          .loading-inline__text {
            font-size: 12px;
            font-weight: 600;
            color: var(--text-secondary);
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="loading-screen" role="status" aria-label="Loading Tiloch AI">
      <div className="loading-brand">
        <div className="loading-emblem">
          <div className="loading-orbit" aria-hidden="true" />
          <div className="loading-logo">
            <Mic size={28} strokeWidth={2.4} />
          </div>
        </div>

        <div className="loading-copy">
          <span className="loading-name">Tiloch AI</span>
          <span className="loading-sub">{label || 'Preparing your speaking space...'}</span>
        </div>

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
            radial-gradient(circle at 50% 42%, var(--primary-subtle) 0%, transparent 58%),
            var(--bg);
        }
        .loading-brand {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 18px;
          animation: fadeIn 0.28s ease both;
        }
        .loading-emblem {
          position: relative;
          width: 84px;
          height: 84px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .loading-orbit {
          position: absolute;
          inset: 0;
          border-radius: 26px;
          padding: 2px;
          background: linear-gradient(135deg, rgba(124, 58, 237, 0.7), rgba(0, 178, 254, 0.2), rgba(0, 178, 254, 0.75));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          animation: loadingBreath 2s ease-in-out infinite;
        }
        .loading-logo {
          width: 68px;
          height: 68px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 21px;
          background: var(--grad-primary);
          box-shadow: var(--primary-shadow);
          color: #FFFFFF;
        }
        .loading-copy {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          text-align: center;
        }
        .loading-name {
          font-size: 18px;
          font-weight: 800;
          letter-spacing: -0.02em;
          color: var(--text-primary);
        }
        .loading-sub {
          font-size: 12px;
          font-weight: 500;
          color: var(--text-secondary);
        }
        .loading-track {
          width: 128px;
          height: 3.5px;
          border-radius: 999px;
          background: var(--surface-3);
          overflow: hidden;
          position: relative;
        }
        .loading-track__bar {
          position: absolute;
          inset: 0;
          width: 45%;
          border-radius: 999px;
          background: var(--grad-primary);
          animation: loadingSlide 1.15s ease-in-out infinite;
        }

        @keyframes loadingBreath {
          0%, 100% { transform: scale(1); opacity: 0.72; }
          50% { transform: scale(1.06); opacity: 1; }
        }
        @keyframes loadingSlide {
          0% { transform: translateX(-110%); }
          100% { transform: translateX(240%); }
        }

        @media (prefers-reduced-motion: reduce) {
          .loading-orbit,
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
