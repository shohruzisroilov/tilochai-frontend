import React, { useEffect, useState } from 'react';
import useAppStore from '../store/useAppStore';
import { selectionHaptic } from '../utils/haptics';
import { playTapSound } from '../utils/audio';
import { getFriends } from '../api/endpoints';
import { Home, Users, BarChart2, User } from 'lucide-react';


interface Tab {
  key: string;
  label: string;
  icon: React.ReactNode;
}

const TABS: Tab[] = [
  {
    key: 'home',
    label: 'Home',
    icon: <Home size={22} aria-hidden="true" />,
  },
  {
    key: 'friends',
    label: 'Friends',
    icon: <Users size={22} aria-hidden="true" />,
  },
  {
    key: 'leaderboard',
    label: 'Leaderboard',
    icon: <BarChart2 size={22} aria-hidden="true" />,
  },
  {
    key: 'profile',
    label: 'Profile',
    icon: <User size={22} aria-hidden="true" />,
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
    <nav className="bottom-nav max-w-[540px] mx-auto" aria-label="Primary navigation">
      <div className="bottom-nav__inner">
        {TABS.map((tab) => {
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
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
                    <span aria-hidden="true">{chatsBadge > 9 ? '9+' : chatsBadge}</span>
                    <span className="sr-only">{`, ${chatsBadge} unread`}</span>
                  </span>
                )}
              </div>
              <span className="bottom-nav__label">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <style>{`
        /* Pastga yopishgan navigatsiya paneli (design-reference/2._home_lobby): tekis yuza,
           yuqorida 1px chegara, 4 ta teng ustun. Faol tab faqat rang bilan ajraladi. */
        .bottom-nav {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 100;
          background: var(--bg-secondary);
          border-top: 1px solid var(--border);
          padding: var(--space-2) var(--space-2) calc(var(--space-2) + env(safe-area-inset-bottom, 0px));
        }
        .bottom-nav__inner {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          align-items: center;
          max-width: 440px;
          margin: 0 auto;
        }
        .bottom-nav__item {
          min-height: 48px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          position: relative;
          transition: color var(--t), transform var(--t);
        }
        .bottom-nav__item:active { transform: scale(0.95); }
        .bottom-nav__item:focus-visible {
          outline: 2px solid var(--primary);
          outline-offset: 2px;
        }
        .bottom-nav__item.active { color: var(--primary); }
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
          border: 2px solid var(--bg-secondary);
        }
      `}</style>
    </nav>
  );
}

