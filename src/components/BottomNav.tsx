import React, { useEffect, useState } from 'react';
import useAppStore from '../store/useAppStore';
import { selectionHaptic } from '../utils/haptics';
import { playTapSound } from '../utils/audio';
import { getFriends } from '../api/endpoints';
import { Home, MessageCircle, Trophy, BookUser, User } from 'lucide-react';

import { useTr } from '../i18n';

/** Pastki menyu yorliqlarining o'zbekchasi (tab.key bo'yicha). */
const NAV_UZ: Record<string, string> = { home: 'Asosiy', friends: 'Chatlar', leaderboard: 'Reyting', contacts: 'Kontaktlar', profile: 'Profil' };
interface Tab {
  key: string;
  label: string;
  icon: React.ReactNode;
}

const TABS: Tab[] = [
  {
    key: 'home',
    label: 'Home',
    icon: <Home size={20} strokeWidth={2.2} />,
  },
  {
    key: 'friends',
    label: 'Chats',
    icon: <MessageCircle size={20} strokeWidth={2.2} />,
  },
  {
    key: 'leaderboard',
    label: 'Ranking',
    icon: <Trophy size={20} strokeWidth={2.2} />,
  },
  {
    key: 'contacts',
    label: 'Contacts',
    icon: <BookUser size={20} strokeWidth={2.2} />,
  },
  {
    key: 'profile',
    label: 'Profile',
    icon: <User size={20} strokeWidth={2.2} />,
  },
];

interface BottomNavProps {
  active: string;
}

export default function BottomNav({ active }: BottomNavProps) {
  const tr = useTr();
  const navigate = useAppStore((s) => s.navigate);
  const friendsRefreshKey = useAppStore((s) => s.friendsRefreshKey);
  const token = useAppStore((s) => s.token);
  const [chatsBadge, setChatsBadge] = useState(0);

  useEffect(() => {
    if (!token) return;
    getFriends()
      .then((res) => {
        const total = Number(res?.unreadTotal || 0) + Number(res?.pendingCount || 0);
        setChatsBadge(total);
      })
      .catch(() => {});
  }, [token, friendsRefreshKey]);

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
                {tab.key === 'friends' && chatsBadge > 0 && (
                  <span className="bottom-nav__badge">
                    {chatsBadge > 9 ? '9+' : chatsBadge}
                  </span>
                )}
              </div>
              <span className="bottom-nav__label">{tr(tab.label, NAV_UZ[tab.key] ?? tab.label)}</span>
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
          backdrop-filter: blur(16px) saturate(170%);
          -webkit-backdrop-filter: blur(16px) saturate(170%);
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
        .bottom-nav__item:focus-visible {
          outline: 2px solid var(--primary);
          outline-offset: 2px;
        }
        .bottom-nav__item.active {
          color: #A78BFA;
          background: var(--primary-subtle);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
          font-weight: 700;
        }
        .light .bottom-nav__item.active {
          color: var(--primary);
          background: var(--primary-subtle);
          box-shadow: none;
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
        .bottom-nav__label {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.01em;
          line-height: 1.15;
          transition: color 0.18s var(--ease-out);
        }
        .bottom-nav__badge {
          position: absolute;
          top: -3px;
          right: -7px;
          min-width: 16px;
          height: 16px;
          padding: 0 4px;
          border-radius: 9999px;
          background: #EF4444;
          color: #FFFFFF;
          font-size: 9.5px;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
          border: 1.5px solid var(--bg);
        }
      `}</style>
    </nav>
  );
}

