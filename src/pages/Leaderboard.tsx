import React, { useEffect, useState } from 'react';
import { getLeaderboard } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { selectionHaptic } from '../utils/haptics';
import { LEVEL_CODES as LEVEL_CODE } from '../lib/utils';
import Avatar from '../components/Avatar';
import SkeletonRow from '../components/SkeletonRow';
import { Trophy, Crown } from 'lucide-react';

// Ranked row (#4 and below, or everyone when there are fewer than 3 people).
// Mockup 7._leaderboard: plain rank number on the left, name + level tag, value right.
function Row({ row, index, me, valueText }: { row: any; index: number; me: any; valueText: React.ReactNode }) {
  const t = useT();
  const isMe = me && row.id === me;
  const name = row.display_name || row.username || t('common.anonymous');
  const rank = index + 1;

  return (
    <div className={`lb-row ${isMe ? 'me' : ''}`}>
      <span className="lb-rank-num">{rank}</span>
      <Avatar name={name} avatarUrl={row.avatar_url} size={40} isPremium={Boolean(row.is_premium)} />
      <div className="lb-row__info">
        <div className="lb-row__name-line">
          <span className="lb-row__nametext">{name}</span>
          {LEVEL_CODE[row.level] && (
            <span className="lb-row__level">{LEVEL_CODE[row.level]}</span>
          )}
          {isMe && <span className="lb-you">{t('lb.you')}</span>}
        </div>
      </div>
      <span className="lb-row__value">{valueText}</span>
    </div>
  );
}

// Top-3 podium card. #1 sits in the middle, a little taller, with a gold border
// and crown (vip tokens); #2 and #3 get a small rank pill.
function PodiumCard({ row, rank, me, valueText }: { row: any; rank: 1 | 2 | 3; me: any; valueText: React.ReactNode }) {
  const t = useT();
  const name = row.display_name || row.username || t('common.anonymous');
  const isMe = me && row.id === me;
  const first = rank === 1;
  return (
    <div
      className={`flex flex-col items-center text-center gap-1.5 px-2 py-4 min-w-0 border ${
        first ? 'rounded-2xl bg-surface-2 border-vip-border' : 'rounded-lg bg-surface border-border'
      } ${isMe ? '!border-primary' : ''}`}
    >
      {first ? (
        <Crown size={20} className="text-vip fill-[var(--vip-text)]" aria-label="#1" />
      ) : (
        <span className="px-2 py-0.5 rounded-full bg-surface-2 text-content-secondary text-xs font-semibold tabular-nums">
          #{rank}
        </span>
      )}
      <Avatar name={name} avatarUrl={row.avatar_url} size={first ? 52 : 44} isPremium={Boolean(row.is_premium)} />
      <span className="text-sm font-semibold text-content truncate w-full">{name}</span>
      <span className={`text-xs font-semibold tabular-nums ${first ? 'text-vip' : 'text-accent-cyan'}`}>
        {valueText}
      </span>
    </div>
  );
}

const SCOPES = [
  { key: 'today',   label: 'lb.scopeToday' },
  { key: 'weekly',  label: 'lb.scopeWeekly' },
  { key: 'monthly', label: 'lb.scopeMonthly' },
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
      return <>👍 {Number(row.good_count || 0)} · 👎 {Number(row.bad_count || 0)}</>;
    }
  }

  // Podium only when there are 3+ people; with fewer, a plain list reads better.
  const showPodium = activeList.length >= 3;
  const restList = showPodium ? activeList.slice(3) : activeList;
  const myIndex = user?.id ? activeList.findIndex((r: any) => r.id === user.id) : -1;

  return (
    <div className="lb">
      {/* Header — mockup 7._leaderboard: big title, "your rank" on the right */}
      <div className="lb-head">
        <h1 className="lb-title">{t('lb.title')}</h1>
        {myIndex >= 0 && (
          <span className="text-sm font-semibold text-vip tabular-nums">
            {"Your rank"}: #{myIndex + 1}
          </span>
        )}
      </div>

      {/* Category tabs — pill segmented control */}
      <div className="lb-cat" role="tablist">
        {([
          ['active', 'lb.mostActive'],
          ['rated', 'lb.topRated'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`lb-cat-btn ${tab === key ? 'on' : ''}`}
            onClick={() => { if (tab !== key) { selectionHaptic(); setTab(key); } }}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {/* Scope filter (time period) */}
      <div className="lb-scope" role="tablist">
        {SCOPES.map((s) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={scope === s.key}
            className={`lb-scope-btn ${scope === s.key ? 'on' : ''}`}
            onClick={() => { if (scope !== s.key) { selectionHaptic(); setScope(s.key as any); } }}
          >
            {t(s.label)}
          </button>
        ))}
      </div>

      <div className="lb-scroll">
        {!loaded ? (
          <div className="lb-list">
            {[0, 1, 2, 3, 4].map(i => <SkeletonRow key={i} rank avatar={40} />)}
          </div>
        ) : activeList.length > 0 ? (
          <>
            {showPodium && (
              <div className="grid grid-cols-3 gap-2 items-end">
                <PodiumCard row={activeList[1]} rank={2} me={user?.id} valueText={formatValue(activeList[1])} />
                <PodiumCard row={activeList[0]} rank={1} me={user?.id} valueText={formatValue(activeList[0])} />
                <PodiumCard row={activeList[2]} rank={3} me={user?.id} valueText={formatValue(activeList[2])} />
              </div>
            )}
            {restList.length > 0 && (
              <div className="lb-list">
                {restList.map((row: any, i: number) => (
                  <Row
                    key={row.id || i}
                    row={row}
                    index={showPodium ? i + 3 : i}
                    me={user?.id}
                    valueText={formatValue(row)}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="lb-empty">{t(tab === 'active' ? 'lb.emptyActive' : 'lb.emptyRated')}</p>
        )}

        {/* Motivational nudge — kept from the old banner, now a quiet hairline card */}
        <div className="px-4 py-3 rounded-lg bg-surface border border-border text-content-secondary flex items-center gap-3">
          <Trophy size={18} className="shrink-0 text-vip" />
          <span className="text-sm leading-snug">{"One talk puts you on the list."}</span>
        </div>
        <div className="lb-footer" />
      </div>

      <style>{`
        .lb {
          display: flex; flex-direction: column;
          height: 100%; overflow: hidden; background: var(--bg);
        }
        .lb-head {
          display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
          padding: calc(var(--space-5) + env(safe-area-inset-top, 0px)) var(--space-4) var(--space-4);
        }
        .lb-title { font-size: var(--text-2xl); font-weight: var(--weight-bold); color: var(--text-primary); letter-spacing: -0.01em; }

        /* Category: pill segmented (active = indigo). */
        .lb-cat {
          display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-1);
          margin: 0 var(--space-4) var(--space-3);
          padding: var(--space-1);
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius-full);
        }
        .lb-cat-btn {
          min-height: 40px; border-radius: var(--radius-full);
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--text-secondary);
          transition: background var(--t), color var(--t);
        }
        .lb-cat-btn.on { background: var(--brand); color: var(--on-brand); }

        /* Time period: quieter outline pills (active = raised surface + indigo hairline). */
        .lb-scope {
          display: flex; gap: var(--space-2);
          margin: 0 var(--space-4) var(--space-4);
        }
        .lb-scope-btn {
          flex: 1; min-height: 36px; padding: 0 var(--space-3);
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--text-secondary);
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-full);
          transition: background var(--t), color var(--t), border-color var(--t), transform var(--t);
        }
        .lb-scope-btn:active { transform: scale(0.97); }
        .lb-scope-btn.on {
          color: var(--text-primary);
          background: var(--surface-2);
          border-color: var(--primary);
        }

        .lb-scroll {
          flex: 1; overflow-y: auto;
          padding: 0 var(--space-4) calc(120px + env(safe-area-inset-bottom, 0px));
          display: flex; flex-direction: column; gap: var(--space-4);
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

        .lb-rank-num {
          width: 24px; flex-shrink: 0; text-align: center;
          font-size: var(--text-base); font-weight: var(--weight-semi);
          color: var(--text-secondary); font-variant-numeric: tabular-nums;
        }
        .lb-row__info { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .lb-row__name-line { display: flex; align-items: center; gap: var(--space-1-5); min-width: 0; }
        .lb-row__nametext {
          font-size: var(--text-base); font-weight: var(--weight-semi); color: var(--text-primary);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0;
        }
        .lb-you,
        .lb-row__level {
          font-size: var(--text-2xs); font-weight: var(--weight-bold);
          padding: 2px var(--space-1-5); border-radius: var(--radius-sm);
          background: var(--surface-2); color: var(--accent-cyan);
          flex-shrink: 0; width: fit-content;
        }
        .lb-you { background: var(--primary-subtle); color: var(--primary); }
        .lb-row__value {
          flex-shrink: 0;
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--accent-cyan); white-space: nowrap; font-variant-numeric: tabular-nums;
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
