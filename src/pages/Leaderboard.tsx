import React, { useEffect, useState } from 'react';
import { getLeaderboard } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { selectionHaptic } from '../utils/haptics';
import { LEVEL_CODES as LEVEL_CODE } from '../lib/utils';
import Avatar from '../components/Avatar';
import SkeletonRow from '../components/SkeletonRow';
import { Flame, Star, Trophy, Crown, Calendar, BarChart3 } from 'lucide-react';

function Row({ row, index, me, valueText, isRated }: { row: any; index: number; me: any; valueText: React.ReactNode; isRated?: boolean }) {
  const t = useT();
  const isMe = me && row.id === me;
  const name = row.display_name || row.username || t('common.anonymous');
  const rank = index + 1;

  let rankBadge = null;
  if (rank === 1) {
    rankBadge = <Crown size={20} className="text-vip fill-[var(--vip-text)]" />;
  } else if (rank === 2) {
    rankBadge = <span className="lb-rank-badge lb-rank-badge--2">2</span>;
  } else if (rank === 3) {
    rankBadge = <span className="lb-rank-badge lb-rank-badge--3">3</span>;
  } else {
    rankBadge = <span className="lb-rank-num">#{rank}</span>;
  }

  return (
    <div className={`lb-row ${rank === 1 ? 'lb-row--rank-1' : ''} ${isMe ? 'me' : ''}`}>
      <div className="lb-rank-col">
        {rankBadge}
      </div>
      <Avatar name={name} avatarUrl={row.avatar_url} size={42} isPremium={Boolean(row.is_premium)} />
      <div className="lb-row__info">
        <div className="lb-row__name-line">
          <span className="lb-row__nametext">{name}</span>
          {isMe && <span className="lb-you">{t('lb.you')}</span>}
        </div>
        {LEVEL_CODE[row.level] && (
          <span className="lb-row__level">{LEVEL_CODE[row.level]}</span>
        )}
      </div>
      <div className="lb-row__value-col">
        {isRated ? (
          <Star size={16} fill="currentColor" className="text-vip" />
        ) : (
          <Flame size={16} className="text-vip" />
        )}
        <span className="lb-row__value">{valueText}</span>
      </div>
    </div>
  );
}

const SCOPES = [
  { key: 'today',   label: 'lb.scopeToday', icon: Calendar },
  { key: 'weekly',  label: 'lb.scopeWeekly', icon: BarChart3 },
  { key: 'monthly', label: 'lb.scopeMonthly', icon: Calendar },
];

const LEADERBOARD_STALE_MS = 60_000;
const scopeFetchedAt: Record<string, number> = {};

export default function Leaderboard() {
  const user = useAppStore((s) => s.user);
  const leaderboardCache = useAppStore((s) => s.leaderboardCache);
  const setLeaderboardScope = useAppStore((s) => s.setLeaderboardScope);
  const t = useT();
  const [tab, setTab] = useState<'active' | 'rated'>('active');
  const [scope, setScope] = useState<'today' | 'weekly' | 'monthly'>('today');

  const leaderboard = leaderboardCache[scope] || null;
  const loaded = leaderboard != null;

  useEffect(() => {
    const lastAt = scopeFetchedAt[scope] || 0;
    if (leaderboardCache[scope] && Date.now() - lastAt < LEADERBOARD_STALE_MS) {
      return;
    }
    let cancelled = false;
    getLeaderboard(scope)
      .then((d) => {
        if (cancelled) return;
        scopeFetchedAt[scope] = Date.now();
        setLeaderboardScope(scope, d);
      })
      .catch(() => {
        if (!cancelled && !leaderboardCache[scope]) {
          setLeaderboardScope(scope, { mostActive: [], topRated: [] });
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const mostActive = leaderboard?.mostActive || [];
  const topRated   = leaderboard?.topRated   || [];
  const activeList = tab === 'active' ? mostActive : topRated;

  function formatValue(row: any) {
    if (tab === 'active') {
      const mins = row.total_minutes || 0;
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      const timeStr = h === 0 ? `${m}m` : `${h}h ${m}m`;
      return <>{timeStr}</>;
    } else {
      const pct = Math.round((Number(row.avg_rating || 0) / 5) * 100);
      return <>👍 {pct}%</>;
    }
  }

  return (
    <div className="lb">
      {/* Header */}
      <div className="lb-head">
        <div className="lb-head__left">
          <div className="lb-head__icon">
            <Trophy size={24} />
          </div>
          <div>
            <h1 className="lb-title">{t('lb.title')}</h1>
          </div>
        </div>
      </div>

      {/* Scope filter (Time Period) */}
      <div className="lb-scope">
        {SCOPES.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.key}
              className={`lb-scope-btn ${scope === s.key ? 'on' : ''}`}
              onClick={() => { if (scope !== s.key) { selectionHaptic(); setScope(s.key as any); } }}
            >
              <Icon size={14} />
              <span>{t(s.label)}</span>
            </button>
          );
        })}
      </div>

      {/* Category Tabs */}
      <div className="segmented mx-4 mb-3">
        <button
          type="button"
          className={`segmented__item ${tab === 'active' ? 'segmented__item--active' : ''}`}
          onClick={() => { if (tab !== 'active') { selectionHaptic(); setTab('active'); } }}
        >
          <Flame size={16} className="text-vip" />
          <span>{t('lb.mostActive')}</span>
        </button>
        <button
          type="button"
          className={`segmented__item ${tab === 'rated' ? 'segmented__item--active' : ''}`}
          onClick={() => { if (tab !== 'rated') { selectionHaptic(); setTab('rated'); } }}
        >
          <Star size={16} className="text-vip" />
          <span>{t('lb.topRated')}</span>
        </button>
      </div>

      {/* SpeakPal-style motivational banner */}
      <div className="mx-4 mb-3 px-4 py-3 rounded-xl bg-primary-subtle text-primary flex items-center gap-3">
        <Trophy size={20} className="shrink-0" />
        <span className="text-sm font-semibold leading-snug">
          {"One talk puts you on the list."}
        </span>
      </div>

      <div className="lb-scroll">
        {!loaded ? (
          <div className="lb-list">
            {[0, 1, 2, 3, 4].map(i => <SkeletonRow key={i} rank avatar={40} />)}
          </div>
        ) : activeList.length > 0 ? (
          <div className="lb-list">
            {activeList.map((row: any, i: number) => (
              <Row
                key={row.id || i}
                row={row}
                index={i}
                me={user?.id}
                valueText={formatValue(row)}
                isRated={tab === 'rated'}
              />
            ))}
          </div>
        ) : (
          <p className="lb-empty">{t(tab === 'active' ? 'lb.emptyActive' : 'lb.emptyRated')}</p>
        )}
        <div className="lb-footer" />
      </div>

      <style>{`
        .lb {
          display: flex; flex-direction: column;
          height: 100%; overflow: hidden; background: var(--bg);
        }
        .lb-head {
          display: flex; align-items: center; justify-content: space-between;
          padding: calc(var(--space-4) + env(safe-area-inset-top, 0px)) var(--space-4) var(--space-3);
          position: relative;
        }
        .lb-head__left { display: flex; align-items: center; gap: var(--space-3); }
        .lb-head__icon {
          width: 44px; height: 44px; border-radius: var(--radius-md);
          display: flex; align-items: center; justify-content: center;
          background: var(--vip-bg);
          color: var(--vip-text);
          flex-shrink: 0;
        }
        .lb-title { font-size: var(--text-lg); font-weight: var(--weight-heavy); color: var(--text-primary); letter-spacing: -0.01em; }
        .lb-sub { font-size: var(--text-xs); color: var(--text-secondary); margin-top: 2px; }

        /* Davr va toifa filtrlari — global .chip bilan bir xil ko'rinish. */
        .lb-scope,
        .lb-tabs {
          display: flex; gap: var(--space-2);
          margin: 0 var(--space-4) var(--space-3);
        }
        .lb-scope-btn,
        .lb-tab {
          flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: var(--space-1-5);
          min-height: 36px; padding: 0 var(--space-3);
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--text-primary);
          background: var(--surface-2);
          border: 1px solid var(--border);
          border-radius: var(--radius-full);
          transition: background var(--t), color var(--t), border-color var(--t), transform var(--t);
        }
        .lb-scope-btn:active,
        .lb-tab:active { transform: scale(0.97); }
        .lb-scope-btn.on,
        .lb-tab.on {
          color: var(--on-brand);
          background: var(--brand);
          border-color: var(--brand);
        }

        .lb-scroll {
          flex: 1; overflow-y: auto;
          padding: 0 var(--space-4) calc(120px + env(safe-area-inset-bottom, 0px));
          display: flex; flex-direction: column; gap: var(--space-3);
        }
        .lb-list { display: flex; flex-direction: column; gap: var(--space-2); }

        .lb-row {
          display: flex; align-items: center; gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          transition: transform var(--t);
        }
        .lb-row:active { transform: scale(0.99); }
        .lb-row.me {
          border-color: var(--primary);
          background: var(--primary-subtle);
        }
        .lb-row--rank-1 { border-color: var(--vip-border); }

        .lb-rank-col {
          min-width: 28px; display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .lb-rank-num { font-size: var(--text-sm); font-weight: var(--weight-bold); color: var(--text-tertiary); }
        .lb-rank-badge {
          display: flex; align-items: center; justify-content: center;
          width: 26px; height: 26px; border-radius: 50%;
          font-size: var(--text-xs); font-weight: var(--weight-bold);
        }
        .lb-rank-badge--2 {
          background: var(--surface-2);
          color: var(--text-primary);
          border: 1px solid var(--border);
        }
        .lb-rank-badge--3 {
          background: var(--vip-bg);
          color: var(--vip-text);
          border: 1px solid var(--vip-border);
        }
        .lb-row__info { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .lb-row__name-line { display: flex; align-items: center; gap: var(--space-1-5); min-width: 0; }
        .lb-row__nametext {
          font-size: var(--text-sm); font-weight: var(--weight-bold); color: var(--text-primary);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0;
        }
        .lb-you,
        .lb-row__level {
          font-size: var(--text-2xs); font-weight: var(--weight-bold);
          padding: 2px var(--space-1-5); border-radius: var(--radius-full);
          background: var(--primary-subtle); color: var(--primary);
          flex-shrink: 0; width: fit-content;
        }
        .lb-row__value-col {
          display: flex; align-items: center; gap: var(--space-1);
          flex-shrink: 0; text-align: right;
        }
        .lb-row__value {
          font-size: var(--text-sm); font-weight: var(--weight-bold);
          color: var(--text-primary); white-space: nowrap;
        }
        .lb-empty {
          font-size: var(--text-sm); color: var(--text-secondary);
          text-align: center; padding: var(--space-6) var(--space-4);
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius-lg);
        }
        .lb-footer { padding-bottom: calc(92px + env(safe-area-inset-bottom, 0px)); }
      `}</style>
    </div>
  );
}
