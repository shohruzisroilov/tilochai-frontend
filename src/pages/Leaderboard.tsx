import React, { useEffect, useState } from 'react';
import { getLeaderboard } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import { selectionHaptic } from '../utils/haptics';
import { LEVEL_CODES as LEVEL_CODE } from '../lib/utils';
import Avatar from '../components/Avatar';
import SkeletonRow from '../components/SkeletonRow';
import { Crown, ThumbsDown, ThumbsUp } from 'lucide-react';

// 👍/👎 line (plus spoken minutes in Top-rated mode) under the name (design-reference/7._leaderboard).
function Thumbs({ row, center = false, showMinutes = false }: { row: any; center?: boolean; showMinutes?: boolean }) {
  const hasThumbs = row?.good_count != null;
  const mins = row?.total_minutes != null ? Number(row.total_minutes) : null;
  if (!hasThumbs && mins == null) return null;
  return (
    <span className={`flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs tabular-nums ${center ? 'justify-center' : ''}`}>
      {hasThumbs && (
        <>
          <span className="inline-flex items-center gap-0.5 text-success"><ThumbsUp size={12} aria-hidden="true" />{Number(row.good_count)}</span>
          <span className="inline-flex items-center gap-0.5 text-content-secondary"><ThumbsDown size={11} aria-hidden="true" />{Number(row.bad_count || 0)}</span>
        </>
      )}
      {showMinutes && mins != null && (
        <span className="text-accent-cyan font-semibold">{`${mins}m`}</span>
      )}
    </span>
  );
}

function formatDisplayName(row: any, fallback: string) {
  const dn = typeof row?.display_name === 'string' ? row.display_name.trim() : '';
  if (dn) return dn;
  const un = typeof row?.username === 'string' ? row.username.trim().replace(/^@/, '') : '';
  if (un) return `@${un}`;
  return fallback;
}

// Ranked row (#4 and below, or everyone when there are fewer than 3 people).
// Mockup 7._leaderboard: rank number, avatar, name + level tag, value on the right.
function Row({ row, index, me, valueText, thumbs = false, showMinutes = false, pinned = false }: { row: any; index: number; me: any; valueText: React.ReactNode; thumbs?: boolean; showMinutes?: boolean; pinned?: boolean }) {
  const t = useT();
  const isMe = pinned || (me && row.id === me);
  const name = formatDisplayName(row, t('common.anonymous'));
  const rank = index + 1;

  return (
    <div className={`lb-row ${isMe ? 'me' : ''}`}>
      <span className="lb-rank-num">{rank}</span>
      <Avatar
        name={name}
        avatarUrl={row.avatar_url || undefined}
        size={40}
        isPremium={Boolean(row.is_premium)}
      />
      <div className="lb-row__info">
        <div className="lb-row__name-line">
          <span className="lb-row__nametext">{isMe ? `${name} (${t('lb.you')})` : name}</span>
          {LEVEL_CODE[row.level] && (
            <span className="lb-row__level">{LEVEL_CODE[row.level]}</span>
          )}
        </div>
        {(thumbs || showMinutes) && <Thumbs row={row} showMinutes={showMinutes} />}
      </div>
      <span className="lb-row__value">{valueText}</span>
    </div>
  );
}

// Top-3 podium card with avatar and readable name (design-reference/7._leaderboard).
function PodiumCard({ row, rank, me, valueText, thumbs = false, showMinutes = false }: { row: any; rank: 1 | 2 | 3; me: any; valueText: React.ReactNode; thumbs?: boolean; showMinutes?: boolean }) {
  const t = useT();
  const name = formatDisplayName(row, t('common.anonymous'));
  const levelCode = LEVEL_CODE[row.level];
  const isMe = me && row.id === me;
  const first = rank === 1;
  const isPrem = Boolean(row.is_premium);
  return (
    <div
      className={`flex flex-col items-center text-center gap-2 px-1.5 sm:px-2 py-3 sm:py-4 min-w-0 border ${
        first ? 'rounded-2xl bg-surface-2 border-vip-border' : 'rounded-xl bg-surface border-border'
      } ${isMe ? '!border-primary' : ''}`}
    >
      <div className="inline-flex items-center justify-center gap-1 min-h-[22px]">
        {first ? (
          <Crown size={18} className="text-vip fill-[var(--vip-text)]" aria-label="#1" />
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-surface-2 text-content-secondary text-[11px] font-bold tabular-nums">
            #{rank}
          </span>
        )}
        {levelCode && (
          <span className="px-1.5 py-0.5 rounded-full bg-surface-2 text-accent-cyan text-[11px] font-bold leading-none">
            {levelCode}
          </span>
        )}
      </div>

      <div
        className={`inline-flex items-center justify-center rounded-full shrink-0 ${
          !isPrem
            ? first
              ? 'ring-2 ring-[var(--vip-text)] ring-offset-2 ring-offset-[var(--surface-2)]'
              : 'ring-1 ring-border-strong ring-offset-2 ring-offset-[var(--surface)]'
            : ''
        }`}
      >
        <Avatar
          name={name}
          avatarUrl={row.avatar_url || undefined}
          size={first ? 52 : 44}
          isPremium={isPrem}
        />
      </div>

      <span
        className="text-xs sm:text-sm font-semibold text-content leading-tight line-clamp-2 break-words w-full"
        title={name}
      >
        {name}
      </span>
      <span className={`text-sm font-semibold tabular-nums ${first ? 'text-vip' : 'text-accent-cyan'}`}>
        {valueText}
      </span>
      {(thumbs || showMinutes) && <Thumbs row={row} center showMinutes={showMinutes} />}
    </div>
  );
}

// Mockup timeframes: Daily / Weekly / All-time (backend scopes today / weekly / all).
const SCOPES = [
  { key: 'today',  label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'all',    label: 'All-time' },
] as const;

const LEADERBOARD_STALE_MS = 60_000;
const scopeFetchedAt: Record<string, number> = {};

export default function Leaderboard() {
  const user = useAppStore((s) => s.user);
  const leaderboardCache = useAppStore((s) => s.leaderboardCache);
  const setLeaderboardScope = useAppStore((s) => s.setLeaderboardScope);
  const t = useT();
  const [tab, setTab] = useState<'active' | 'rated'>('active');
  const [scope, setScope] = useState<'today' | 'weekly' | 'all'>('weekly');
  const [error, setError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const leaderboard = leaderboardCache[scope] || null;
  const loaded = leaderboard != null;

  useEffect(() => {
    if (!user?.id) {
      for (const k of Object.keys(scopeFetchedAt)) {
        delete scopeFetchedAt[k];
      }
    }
  }, [user?.id]);

  useEffect(() => {
    const lastAt = scopeFetchedAt[scope] || 0;
    if (leaderboardCache[scope] && Date.now() - lastAt < LEADERBOARD_STALE_MS) {
      setError(false);
      return;
    }
    let cancelled = false;
    setError(false);
    getLeaderboard(scope)
      .then((d) => {
        if (cancelled) return;
        scopeFetchedAt[scope] = Date.now();
        setLeaderboardScope(scope, d);
      })
      .catch(() => {
        if (!cancelled && !leaderboardCache[scope]) {
          setError(true);
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, retryKey]);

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
      const good = Number(row.good_count || 0);
      const bad = Number(row.bad_count || 0);
      const total = good + bad;
      const pct = total > 0 ? Math.round((good / total) * 100) : Math.round((Number(row.avg_rating || 0) / 5) * 100);
      return <>{`${pct}% 👍`}</>;
    }
  }

  // Podium only when there are 3+ people; with fewer, a plain list reads better.
  const showPodium = activeList.length >= 3;
  const restList = showPodium ? activeList.slice(3) : activeList;
  const myIndex = user?.id ? activeList.findIndex((r: any) => r.id === user.id) : -1;
  // Backend "me" / "meRated" = caller's place even outside the top N.
  const meRank: any = tab === 'active' ? leaderboard?.me ?? null : leaderboard?.meRated ?? null;
  const myRank = myIndex >= 0 ? myIndex + 1 : meRank?.rank ?? null;
  const thumbs = true;
  const showMinutes = tab === 'rated';

  return (
    <div className="lb">
      {/* Header — mockup 7._leaderboard: big title, "Your rank" on the right */}
      <div className="lb-head">
        <h1 className="lb-title">{'Leaderboard'}</h1>
        {myRank != null && (
          <span className="text-sm font-semibold text-vip tabular-nums">
            {"Your rank"}: #{myRank}
          </span>
        )}
      </div>

      {/* Ranking criteria — pill segmented control */}
      <div className="lb-cat" role="tablist" aria-label={'Ranking criteria'}>
        {([
          ['active', 'Spoken time'],
          ['rated', 'Top rated'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`lb-cat-btn ${tab === key ? 'on' : ''}`}
            onClick={() => { if (tab !== key) { selectionHaptic(); setTab(key); } }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Timeframe */}
      <div className="lb-scope" role="tablist" aria-label={'Timeframe'}>
        {SCOPES.map((s) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={scope === s.key}
            className={`lb-scope-btn ${scope === s.key ? 'on' : ''}`}
            onClick={() => { if (scope !== s.key) { selectionHaptic(); setScope(s.key); } }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="lb-scroll">
        {error && !loaded ? (
          <div className="empty-state">
            <p className="empty-state__title">{'Could not load leaderboard'}</p>
            <p className="empty-state__text">{'Check your connection and try again.'}</p>
            <button
              type="button"
              onClick={() => {
                selectionHaptic();
                setRetryKey((k) => k + 1);
              }}
              className="btn-secondary !w-auto min-h-[44px] px-5 mt-1"
            >
              {t('common.tryAgain')}
            </button>
          </div>
        ) : !loaded ? (
          <div className="lb-list">
            {[0, 1, 2, 3, 4].map(i => <SkeletonRow key={i} rank avatar={40} />)}
          </div>
        ) : activeList.length > 0 ? (
          <>
            {showPodium && (
              <div className="grid grid-cols-3 gap-2 items-end">
                <PodiumCard row={activeList[1]} rank={2} me={user?.id} valueText={formatValue(activeList[1])} thumbs={thumbs} showMinutes={showMinutes} />
                <PodiumCard row={activeList[0]} rank={1} me={user?.id} valueText={formatValue(activeList[0])} thumbs={thumbs} showMinutes={showMinutes} />
                <PodiumCard row={activeList[2]} rank={3} me={user?.id} valueText={formatValue(activeList[2])} thumbs={thumbs} showMinutes={showMinutes} />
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
                    thumbs={thumbs}
                    showMinutes={showMinutes}
                  />
                ))}
              </div>
            )}
            {/* Highlighted "You" row when the user is ranked but outside the top list */}
            {myIndex < 0 && meRank && user && (
              <div className="mt-2">
                <Row
                  row={{
                    id: user.id,
                    display_name: user.displayName,
                    username: user.username,
                    avatar_url: user.avatarUrl,
                    is_premium: user.isPremium,
                    level: user.level,
                    good_count: meRank.good_count,
                    bad_count: meRank.bad_count,
                    total_minutes: meRank.total_minutes,
                  }}
                  index={meRank.rank - 1}
                  me={user.id}
                  pinned
                  thumbs={showMinutes && meRank.good_count != null}
                  showMinutes={showMinutes}
                  valueText={formatValue(meRank)}
                />
              </div>
            )}
          </>
        ) : (
          <p className="lb-empty">{t(tab === 'active' ? 'lb.emptyActive' : 'lb.emptyRated')}</p>
        )}
        <div className="lb-footer" />
      </div>

      <style>{`
        .lb {
          display: flex; flex-direction: column;
          flex: 1 1 0%; min-height: 0; width: 100%;
          overflow: hidden; background: var(--bg);
        }
        .lb-head {
          display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2) var(--space-3);
          padding: calc(var(--space-4) + var(--safe-top)) var(--space-3) var(--space-3);
        }
        .lb-title { font-size: var(--text-2xl); font-weight: var(--weight-bold); color: var(--text-primary); letter-spacing: -0.01em; }

        /* Category: pill segmented (active = indigo). */
        .lb-cat {
          display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-1);
          margin: 0 var(--space-3) var(--space-2-5, 10px);
          padding: var(--space-1);
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius-full);
        }
        .lb-cat-btn {
          min-height: 44px; border-radius: var(--radius-full);
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--text-secondary);
          transition: background var(--t), color var(--t);
        }
        .lb-cat-btn.on { background: var(--brand); color: var(--on-brand); }

        /* Time period: quieter outline pills (active = raised surface + indigo hairline). */
        .lb-scope {
          display: flex; gap: var(--space-2);
          margin: 0 var(--space-3) var(--space-3);
        }
        .lb-scope-btn {
          flex: 1; min-height: 44px; padding: 0 var(--space-3);
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--text-secondary);
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-full);
          white-space: nowrap;
          transition: background var(--t), color var(--t), border-color var(--t), transform var(--t);
        }
        @media (max-width: 359px) {
          .lb-scope-btn { padding: 0 var(--space-2); font-size: var(--text-xs); }
        }
        .lb-scope-btn:active { transform: scale(0.97); }
        .lb-scope-btn.on {
          color: var(--text-primary);
          background: var(--surface-2);
          border-color: var(--primary);
        }

        .lb-scroll {
          flex: 1 1 0%; min-height: 0; overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-y: contain;
          padding: 0 var(--space-3) calc(120px + var(--safe-bottom));
          display: flex; flex-direction: column; gap: var(--space-3);
        }
        .lb-list { display: flex; flex-direction: column; gap: var(--space-2); }

        .lb-row {
          display: flex; align-items: center; gap: 10px;
          padding: 10px var(--space-3);
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          transition: transform var(--t);
        }
        .lb-row:active { transform: scale(0.99); }
        .lb-row.me {
          border-width: 2px;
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
        .lb-row.me .lb-row__level { background: var(--brand); color: var(--on-brand); }
        .lb-row.me .lb-rank-num { color: var(--primary); }
        .lb-row__value {
          flex-shrink: 0;
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--text-primary); white-space: nowrap; font-variant-numeric: tabular-nums;
        }
        .lb-empty {
          font-size: var(--text-sm); color: var(--text-secondary);
          text-align: center; padding: var(--space-6) var(--space-4);
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius-lg);
        }
        .lb-footer { padding-bottom: calc(92px + var(--safe-bottom)); }
      `}</style>
    </div>
  );
}
