import React, { useEffect, useState } from 'react';
import useAppStore from '../store/useAppStore';
import { selectionHaptic } from '../utils/haptics';
import { playTapSound } from '../utils/audio';
import { getFriends } from '../api/endpoints';
import { Home, MessageCircle, Trophy, User } from 'lucide-react';


interface Tab {
  key: string;
  label: string;
  icon: React.ReactNode;
}

const TABS: Tab[] = [
  {
    key: 'home',
    label: 'Home',
    icon: <Home size={20} />,
  },
  {
    key: 'friends',
    label: 'Chats',
    icon: <MessageCircle size={20} />,
  },
  {
    key: 'leaderboard',
    label: 'Ranking',
    icon: <Trophy size={20} />,
  },
  {
    key: 'profile',
    label: 'Profile',
    icon: <User size={20} />,
  },
];

interface BottomNavProps {
  active: string;
}

export default function BottomNav({ active }: BottomNavProps) {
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
              <span className="bottom-nav__label">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <style>{`
        /* Suzuvchi navigatsiya paneli: suzuvchi qatlam bo'lgani uchun soyasi bor, lekin shisha emas —
           tekis yuza va 1px chegara, qolgan ilova bilan bir xil (docs/DESIGN_SYSTEM.md). */
        .bottom-nav {
          position: fixed;
          left: 0;
          right: 0;
          bottom: calc(var(--space-2) + env(safe-area-inset-bottom, 0px));
          z-index: 100;
          pointer-events: none;
          padding: 0 var(--space-3);
        }
        .bottom-nav__inner {
          pointer-events: auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--space-0-5);
          height: 62px;
          max-width: 440px;
          margin: 0 auto;
          padding: var(--space-1);
          border-radius: var(--radius-full);
          background: var(--surface);
          border: 1px solid var(--border-strong);
          box-shadow: var(--shadow-md);
        }
        .bottom-nav__item {
          flex: 1;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          border-radius: var(--radius-full);
          color: var(--text-secondary);
          position: relative;
          transition: color var(--t), background var(--t), transform var(--t);
        }
        .bottom-nav__item:active { transform: scale(0.95); }
        .bottom-nav__item:focus-visible {
          outline: 2px solid var(--primary);
          outline-offset: 2px;
        }
        .bottom-nav__item.active {
          color: var(--primary);
          background: var(--primary-subtle);
        }
        .bottom-nav__icon-wrap {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
        }
        .bottom-nav__label {
          font-size: var(--text-2xs);
          font-weight: var(--weight-semi);
          line-height: 1.15;
        }
        .bottom-nav__item.active .bottom-nav__label { font-weight: var(--weight-bold); }
        .bottom-nav__badge {
          position: absolute;
          top: -3px;
          right: -7px;
          min-width: 16px;
          height: 16px;
          padding: 0 var(--space-1);
          border-radius: var(--radius-full);
          background: var(--danger);
          color: var(--on-brand);
          font-size: var(--text-2xs);
          font-weight: var(--weight-bold);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
          border: 2px solid var(--surface);
        }
      `}</style>
    </nav>
  );
}

