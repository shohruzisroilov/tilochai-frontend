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
        >
          <div className="hh__name-row">
            <span className="hh__name">{user?.displayName || t('common.anonymous')}</span>
            <span className="hh__level-pill">
              {t(`level.${level}`)}
              <ChevronDown size={10} style={{ marginLeft: 2, opacity: 0.8 }} />
            </span>
          </div>
          <span className="hh__sub">{t(`levelName.${level}`)} • {t('hh.tapToChange')}</span>
        </button>

        <div className="hh__actions">
          {isPremium ? (
            <button
              type="button"
              className="hh__pill hh__pill--vip"
              onClick={() => { tapHaptic('light'); navigate('premium', { from: 'home' }); }}
              aria-label="Premium"
            >
              <Crown size={14} />
              <span className="hh__pill-text hh__pill-text--vip">Premium</span>
            </button>
          ) : isUnlimited ? (
            <button
              type="button"
              className="hh__pill hh__pill--time"
              onClick={() => { tapHaptic('light'); navigate('premium', { from: 'home' }); }}
              aria-label={"Unlimited speaking"}
            >
              <Clock size={14} className="text-accent-cyan" />
              <span className="hh__pill-text">∞</span>
            </button>
          ) : (
            <button
              type="button"
              className={`hh__pill hh__pill--time ${availableMinutes <= 3 ? 'hh__pill--low' : ''}`}
              onClick={() => { tapHaptic('light'); navigate('premium', { from: 'home' }); }}
              aria-label={"Available minutes today"}
            >
              <Clock size={14} style={{ color: availableMinutes <= 3 ? 'var(--warning)' : 'var(--accent-cyan)' }} />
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
              <Flame size={14} className="hh__flame-icon" />
              <span className="hh__pill-text">{shown}{'d'}</span>
            </button>
          )}
        </div>
      </header>

      <style>{`
        /* Yuqori panel: global .app-bar bilan bir xil fon va chegara (docs/DESIGN_SYSTEM.md). */
        .hh {
          display: flex; align-items: center; gap: var(--space-3);
          padding: calc(var(--space-2) + env(safe-area-inset-top, 0px)) var(--space-4) var(--space-2);
          border-bottom: 1px solid var(--border);
          background: var(--chrome-bg);
          flex-shrink: 0; z-index: 10;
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
        .hh__name-row { display: flex; align-items: center; gap: var(--space-1-5); min-width: 0; max-width: 100%; }
        .hh__name {
          font-size: var(--text-base); font-weight: var(--weight-bold);
          color: var(--text-primary);
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          flex-shrink: 1; min-width: 0;
        }
        .hh__level-pill {
          display: inline-flex; align-items: center;
          font-size: var(--text-2xs); font-weight: var(--weight-bold);
          color: var(--primary); background: var(--primary-subtle);
          padding: 2px var(--space-1-5); border-radius: var(--radius-full);
          flex-shrink: 0;
        }
        .hh__sub {
          font-size: var(--text-xs); color: var(--text-secondary);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          display: block; max-width: 100%; line-height: 1.3;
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

