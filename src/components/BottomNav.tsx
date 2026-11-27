import React from 'react';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { selectionHaptic } from '../utils/haptics';
import { playTapSound } from '../utils/audio';
import { Home, Users, Clapperboard, Trophy, User } from 'lucide-react';

interface Tab {
  key: string;
  label: string;
  icon: React.ReactNode;
}

const TABS: Tab[] = [
  {
    key: 'home',
    label: 'nav.home',
    icon: <Home size={20} strokeWidth={2.2} />,
  },
  {
    key: 'listings',
    label: 'nav.listings',
    icon: <Users size={20} strokeWidth={2.2} />,
  },
  {
    key: 'videos',
    label: 'nav.videos',
    icon: <Clapperboard size={20} strokeWidth={2.2} />,
  },
  {
    key: 'leaderboard',
    label: 'nav.leaderboard',
    icon: <Trophy size={20} strokeWidth={2.2} />,
  },
  {
    key: 'profile',
    label: 'nav.profile',
    icon: <User size={20} strokeWidth={2.2} />,
  },
];

interface BottomNavProps {
  active: string;
}

export default function BottomNav({ active }: BottomNavProps) {
  const { navigate } = useAppStore();
  const t = useT();

  return (
    <nav className="bottom-nav">
      <div className="bottom-nav__inner">
        {TABS.map((tab) => {
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              className={`bottom-nav__item ${isActive ? 'active' : ''}`}
              onClick={() => {
                if (!isActive) {
                  selectionHaptic();
                  playTapSound();
                  navigate(tab.key);
                }
              }}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="bottom-nav__icon-wrap">
                {tab.icon}
                {isActive && <span className="bottom-nav__active-glow" />}
              </div>
              <span className="bottom-nav__label">{t(tab.label)}</span>
            </button>
          );
        })}
      </div>

      <style>{`
        .bottom-nav {
          position: fixed;
          left: 0;
          right: 0;
          bottom: calc(10px + env(safe-area-inset-bottom, 0px));
          z-index: 100;
          pointer-events: none;
          padding: 0 12px;
        }
        .bottom-nav__inner {
          pointer-events: auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 2px;
          height: 62px;
          max-width: 440px;
          margin: 0 auto;
          padding: 5px;
          border-radius: 9999px;
          background: rgba(24, 24, 30, 0.64);
          backdrop-filter: blur(28px) saturate(190%);
          -webkit-backdrop-filter: blur(28px) saturate(190%);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow:
            0 12px 36px rgba(0, 0, 0, 0.45),
            inset 0 1px 0 rgba(255, 255, 255, 0.22),
            inset 0 -1px 0 rgba(255, 255, 255, 0.06);
        }
        .light .bottom-nav__inner {
          background: rgba(255, 255, 255, 0.72);
          border-color: rgba(15, 23, 42, 0.08);
          box-shadow:
            0 12px 32px rgba(15, 23, 42, 0.12),
            inset 0 1px 0 rgba(255, 255, 255, 0.9);
        }
        .bottom-nav__item {
          flex: 1;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          border-radius: 9999px;
          color: rgba(255, 255, 255, 0.85);
          position: relative;
          transition: color 0.18s var(--ease-out), background 0.22s var(--ease-out), transform 0.12s var(--ease-out);
        }
        .light .bottom-nav__item {
          color: rgba(15, 23, 42, 0.72);
        }
        .bottom-nav__item:active { transform: scale(0.92); }
        .bottom-nav__item.active {
          color: #38BDF8;
          background: rgba(255, 255, 255, 0.14);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
          font-weight: 700;
        }
        .light .bottom-nav__item.active {
          color: #0284C7;
          background: rgba(2, 132, 199, 0.12);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7);
        }

        .bottom-nav__icon-wrap {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          transition: transform 0.2s var(--ease-out);
        }
        .bottom-nav__item.active .bottom-nav__icon-wrap {
          transform: translateY(-1px);
        }
        .bottom-nav__active-glow {
          display: none;
        }
        .bottom-nav__label {
          font-size: 10.5px;
          font-weight: 600;
          letter-spacing: 0.01em;
          line-height: 1.1;
          transition: color 0.18s var(--ease-out);
        }
      `}</style>
    </nav>
  );
}

