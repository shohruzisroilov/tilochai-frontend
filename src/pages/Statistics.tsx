import { useEffect, useState, useRef } from 'react';
import { getActivity } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useT, useLang, useTr } from '../i18n';
import StatsRow from '../components/StatsRow';
import { ArrowLeft } from 'lucide-react';

const RANGES = ['week', 'month', 'all'];

function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
}

function useTimeFmt() {
  const t = useT();
  const tr = useTr();
  return (totalMinutes: number) => {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    if (h === 0) return t('lb.minutesShort', { n: m });
    if (m === 0) return t('lb.hoursShort', { n: h });
    return t('lb.hm', { h, m });
  };
}

export default function Statistics() {
  const tr = useTr();
  const t = useT();
  const lang = useLang();
  const fmtTime = useTimeFmt();
  const { stats, homeLoaded, navigate, screenParams } = useAppStore();

  const [range, setRange] = useState('week');
  const [cache, setCache] = useState<Record<string, any[]>>({});
  const [granByRange, setGranByRange] = useState<Record<string, string>>({});
  const [activityError, setActivityError] = useState<Record<string, boolean>>({});

  const back = () => navigate(screenParams?.from || 'profile');

  const fetchedRangesRef = useRef<Set<string>>(new Set());

  function fetchRange(targetRange: string) {
    if (fetchedRangesRef.current.has(targetRange)) return;
    fetchedRangesRef.current.add(targetRange);
    setActivityError((e) => ({ ...e, [targetRange]: false }));
    getActivity(targetRange)
      .then((d) => {
        setCache((c) => ({ ...c, [targetRange]: d.buckets || [] }));
        setGranByRange((g) => ({ ...g, [targetRange]: d.granularity || 'day' }));
      })
      .catch(() => {
        fetchedRangesRef.current.delete(targetRange);
        setActivityError((e) => ({ ...e, [targetRange]: true }));
      });
  }

  useEffect(() => {
    fetchRange(range);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const backRef = useRef(back);
  backRef.current = back;

  useEffect(() => {
    const backBtn = window.Telegram?.WebApp?.BackButton;
    let handleBack: (() => void) | undefined;
    if (backBtn) {
      handleBack = () => backRef.current?.();
      backBtn.onClick(handleBack);
      backBtn.show();
    }
    return () => {
      if (backBtn) {
        if (handleBack) backBtn.offClick(handleBack);
        backBtn.hide();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buckets = cache[range] || null;
  const granularity = granByRange[range] || 'day';
  const list = buckets || [];
  const dense = list.length > 10;

  const totalMinutes = list.reduce((s, b) => s + b.minutes, 0);
  const totalSessions = list.reduce((s, b) => s + b.sessions, 0);
  const isEmpty = buckets !== null && totalMinutes === 0 && totalSessions === 0;

  const valOf = (b: any) => b.minutes;
  const maxVal = Math.max(1, ...list.map(valOf));
  const lastKey = list.length ? list[list.length - 1].key : null;

  const labelStep = dense ? Math.ceil(list.length / 6) : 1;
  const xLabel = (b: any, i: number) => {
    if (dense && i % labelStep !== 0 && i !== list.length - 1) return '';
    const date = parseKey(b.key);
    if (granularity === 'month') return date.toLocaleDateString([lang], { month: 'short' });
    if (range === 'month') return String(date.getDate());
    return date.toLocaleDateString([lang], { weekday: 'short' });
  };

  return (
    <div className="stx-page">
      <div className="stx-topbar">
        <button type="button" className="stx-back" onClick={back} aria-label={t('common.goBack')}><ArrowLeft size={20} /></button>
        <h1 className="stx-topbar-title">{t('profile.stats')}</h1>
        <div style={{ width: 44 }} />
      </div>

      <div className="stx-scroll">
        <StatsRow stats={stats} loaded={homeLoaded} />

        <div className="stx-card">
          <div className="stx-card-head">
            <div>
              <h2 className="stx-card-title">{t('stats.activityTitle')}</h2>
              <p className="stx-card-sub">{t('stats.activitySub')}</p>
            </div>
          </div>

          <div className="stx-seg">
            {RANGES.map((r) => (
              <button
                key={r}
                className={`stx-seg-btn${range === r ? ' stx-seg-btn--on' : ''}`}
                onClick={() => setRange(r)}
              >
                {t(`stats.range.${r}`)}
              </button>
            ))}
          </div>

          {buckets !== null && !isEmpty && (
            <div className="stx-summary">
              <span className="stx-summary-val">{fmtTime(totalMinutes)}</span>
              <span className="stx-summary-sep">·</span>
              <span className="stx-summary-val">{t('stats.totalPractices', { n: totalSessions })}</span>
            </div>
          )}

          {activityError[range] && buckets === null ? (
            <div className="stx-empty" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <span>{t('common.errorLoad')}</span>
              <button
                type="button"
                className="stx-seg-btn stx-seg-btn--on"
                style={{ flex: 'none', padding: '8px 16px' }}
                onClick={() => fetchRange(range)}
              >
                {tr("Retry", "Qayta urinish")}
              </button>
            </div>
          ) : buckets === null ? (
            <div className="stx-chart stx-chart--skel">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <div className="stx-bar-col" key={i}>
                  <div className="stx-bar-track"><div className="stx-bar stx-bar--skel" /></div>
                </div>
              ))}
            </div>
          ) : isEmpty ? (
            <p className="stx-empty">{t('stats.noActivity')}</p>
          ) : (
            <div className={`stx-chart${dense ? ' stx-chart--dense' : ''}`}>
              {list.map((b: any, i: number) => {
                const v = valOf(b);
                const pct = Math.round((v / maxVal) * 100);
                const isLast = b.key === lastKey;
                return (
                  <div className="stx-bar-col" key={b.key}>
                    <div className="stx-bar-track">
                      <div
                        className={`stx-bar${isLast ? ' stx-bar--today' : ''}`}
                        style={{ height: `${Math.max(pct, v > 0 ? 6 : 0)}%` }}
                      />
                    </div>
                    <span className={`stx-bar-day${isLast ? ' stx-bar-day--today' : ''}`}>{xLabel(b, i)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .stx-page { display: flex; flex-direction: column; height: 100%; background: var(--bg); }
        .stx-topbar {
          display: flex; align-items: center; justify-content: space-between;
          padding: calc(14px + env(safe-area-inset-top, 0px)) 16px 12px;
          border-bottom: 1px solid var(--border);
          background: var(--chrome-bg);
          backdrop-filter: blur(12px);
          flex-shrink: 0;
          z-index: 10;
        }
        .stx-back {
          width: 44px; height: 44px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          background: transparent; color: var(--text-primary);
          border: none; cursor: pointer;
          transition: transform 0.15s, background 0.15s;
        }
        .stx-back:active { transform: scale(0.94); background: var(--surface-2); }
        .stx-topbar-title { font-size: 16px; font-weight: 800; color: var(--text-primary); }

        .stx-scroll {
          flex: 1; overflow-y: auto;
          padding: 16px 16px calc(30px + env(safe-area-inset-bottom, 0px));
          display: flex; flex-direction: column; gap: 16px;
          -webkit-overflow-scrolling: touch;
        }

        .stx-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 18px;
          display: flex; flex-direction: column; gap: 16px;
          box-shadow: 0 6px 24px rgba(0, 0, 0, 0.15);
        }
        .stx-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
        .stx-card-title { font-size: 16px; font-weight: 800; letter-spacing: -0.3px; color: var(--text-primary); }
        .stx-card-sub { font-size: 12px; color: var(--text-secondary); margin-top: 3px; }

        .stx-seg {
          display: flex; gap: 4px; padding: 4px;
          background: var(--surface-2); border: 1px solid var(--border);
          border-radius: 9999px;
        }
        .stx-seg-btn {
          flex: 1; padding: 8px 0; border-radius: 9999px;
          font-size: 12px; font-weight: 700; color: var(--text-secondary);
          transition: background 0.18s, color 0.18s;
          border: none; background: transparent; cursor: pointer;
        }
        .stx-seg-btn--on {
          background: linear-gradient(135deg, #7C3AED, #00B2FE);
          color: #FFFFFF;
          box-shadow: 0 2px 10px rgba(124, 58, 237, 0.4);
        }

        .stx-summary {
          display: flex; align-items: center; justify-content: center; gap: 12px;
          font-size: 14px; font-weight: 800; color: var(--text-primary);
          padding: 10px 16px;
          background: rgba(124, 58, 237, 0.12);
          border: 1px solid var(--border);
          border-radius: 12px;
        }
        .stx-summary-sep { color: var(--primary); font-weight: 600; }

        .stx-chart {
          display: flex; align-items: flex-end; justify-content: space-between;
          gap: 6px; height: 160px;
        }
        .stx-chart--dense { gap: 3px; }
        .stx-bar-col {
          flex: 1; display: flex; flex-direction: column; align-items: center;
          gap: 6px; height: 100%; min-width: 0;
        }
        .stx-bar-track {
          flex: 1; width: 100%;
          display: flex; align-items: flex-end; justify-content: center;
        }
        .stx-bar {
          width: 70%; max-width: 22px; min-height: 0;
          background: rgba(148, 163, 184, 0.25);
          border-radius: 6px 6px 3px 3px;
          transition: height 0.45s ease-out;
        }
        .stx-chart--dense .stx-bar { width: 85%; max-width: none; border-radius: 4px 4px 1px 1px; }
        .stx-bar--today {
          background: linear-gradient(180deg, #00B2FE 0%, #7C3AED 100%);
          box-shadow: 0 0 12px rgba(0, 178, 254, 0.5);
        }
        .stx-bar--skel { height: 40%; opacity: 0.3; }
        .stx-chart--skel { opacity: 0.4; }
        .stx-bar-day {
          font-size: 11px; color: var(--text-secondary); font-weight: 600;
          text-transform: capitalize; white-space: nowrap;
        }
        .stx-chart--dense .stx-bar-day { font-size: 10px; }
        .stx-bar-day--today { color: var(--primary); font-weight: 800; }

        .stx-empty {
          text-align: center; color: var(--text-secondary);
          font-size: 13px; padding: 32px 0;
        }
      `}</style>
    </div>
  );
}
