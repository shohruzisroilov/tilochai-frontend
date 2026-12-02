import Avatar from './Avatar';
import { useT } from '../i18n';
import { Flame, ChevronDown, Clock, Crown } from 'lucide-react';
import { User } from '../types';
import useAppStore from '../store/useAppStore';
import { tapHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';

interface HomeHeaderProps {
  user: User | null;
  streak?: number;
  doneToday?: boolean;
}

export default function HomeHeader({
  user,
  streak = 0,
  doneToday = false,
}: HomeHeaderProps) {
  const t = useT();
  const navigate = useAppStore((s) => s.navigate);

  const level = user?.level || 1;
  const shown = Math.max(streak, doneToday ? 1 : 0);
  const { isPremium, isUnlimited, availableMinutes } = getDailyQuota(user);

  return (
    <>
      <header className="hh">
        <button
          type="button"
          className="hh__avatar-wrapper hh__avatar-btn"
          onClick={() => { tapHaptic('light'); navigate('profile'); }}
          aria-label={t('nav.profile')}
        >
          <Avatar name={user?.displayName || undefined} avatarUrl={user?.avatarUrl || undefined} size={42} isPremium={isPremium} />
        </button>

        <button
          type="button"
          className="hh__info"
          onClick={() => {
            tapHaptic('light');
            navigate('settings', { from: 'home', section: 'level' });
          }}
          aria-label={`${user?.displayName || t('common.anonymous')}, ${t(`levelName.${level}`)}. ${t('hh.tapToChange')}`}
        >
          <span className="hh__name">{user?.displayName || t('common.anonymous')}</span>
          <span className="hh__level">
            {t(`level.${level}`)}
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </button>

        <div className="hh__actions">
          {isPremium ? (
            <button
              type="button"
              className="hh__pill hh__pill--vip"
              onClick={() => { tapHaptic('light'); navigate('premium', { from: 'home' }); }}
              aria-label="Tiloch VIP"
            >
              <Crown size={16} aria-hidden="true" />
              <span className="hh__pill-text hh__pill-text--vip">VIP</span>
            </button>
          ) : isUnlimited ? (
            <button
              type="button"
              className="hh__pill hh__pill--time"
              onClick={() => { tapHaptic('light'); navigate('premium', { from: 'home' }); }}
              aria-label={"Unlimited speaking"}
            >
              <Clock size={16} className="text-accent-cyan" aria-hidden="true" />
              <span className="hh__pill-text">∞</span>
            </button>
          ) : (
            <button
              type="button"
              className={`hh__pill hh__pill--time ${availableMinutes <= 3 ? 'hh__pill--low' : ''}`}
              onClick={() => { tapHaptic('light'); navigate('premium', { from: 'home' }); }}
              aria-label={"Available minutes today"}
            >
              <Clock size={16} style={{ color: availableMinutes <= 3 ? 'var(--warning)' : 'var(--accent-cyan)' }} aria-hidden="true" />
              <span className="hh__pill-text">{availableMinutes}{'m'}</span>
            </button>
          )}

          {shown > 0 && (
            <button
              type="button"
              className={`hh__pill hh__pill--streak ${doneToday ? 'hh__pill--streak-active' : ''}`}
              onClick={() => { tapHaptic('light'); navigate('profile'); }}
              aria-label={"Speaking streak"}
            >
              <Flame size={16} className="hh__flame-icon" aria-hidden="true" />
              <span className="hh__pill-text">{shown}{'d'}</span>
            </button>
          )}
        </div>
      </header>

      <style>{`
        /* Yuqori panel (design-reference/2._home_lobby): kanvas bilan bir xil fon, chegarasiz. */
        .hh {
          display: flex; align-items: center; gap: 10px;
          padding: calc(var(--space-3) + var(--safe-top)) var(--space-3) var(--space-2);
          background: var(--bg);
          flex-shrink: 0; z-index: 10;
        }
        @media (max-width: 359px) {
          .hh {
            gap: var(--space-2);
            padding-left: var(--space-2-5, 10px);
            padding-right: var(--space-2-5, 10px);
          }
        }
        .hh__avatar-wrapper { position: relative; flex-shrink: 0; }
        .hh__avatar-btn {
          display: flex; align-items: center; justify-content: center;
          border-radius: var(--radius-full);
          transition: transform var(--t);
        }
        .hh__avatar-btn:active { transform: scale(0.94); }
        .hh__info {
          flex: 1; display: flex; flex-direction: column; min-width: 0; gap: 2px;
          text-align: left; overflow: hidden;
        }
        .hh__name {
          font-size: var(--text-base); font-weight: var(--weight-bold);
          color: var(--text-primary);
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          flex-shrink: 1; min-width: 0;
        }
        .hh__level {
          display: inline-flex; align-items: center; gap: 1px; width: fit-content;
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--primary); line-height: 1.2;
        }
        .hh__actions { display: flex; align-items: center; gap: var(--space-1-5); flex-shrink: 0; }
        .hh__pill {
          display: inline-flex; align-items: center; gap: var(--space-1);
          height: 32px; padding: 0 var(--space-2); border-radius: var(--radius-full);
          background: var(--surface-2); border: 1px solid var(--border);
          color: var(--text-primary); flex-shrink: 0;
          transition: transform var(--t);
        }
        .hh__pill:active { transform: scale(0.96); }
        .hh__pill--vip,
        .hh__pill--streak {
          border-color: var(--vip-border);
          background: var(--vip-bg);
        }
        .hh__pill--low {
          border-color: var(--vip-border);
          background: var(--warning-bg);
        }
        .hh__pill-text {
          font-size: var(--text-xs); font-weight: var(--weight-bold); line-height: 1;
          color: var(--text-primary); font-variant-numeric: tabular-nums;
        }
        .hh__pill-text--vip { color: var(--vip-text); }
        .hh__flame-icon { color: var(--vip-text); }
      `}</style>
    </>
  );
}

