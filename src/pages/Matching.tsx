import React, { useEffect, useRef, useState } from 'react';
import { ensureMicPermission, useMatch } from '../hooks/useMatch';
import { useSocket } from '../hooks/useSocket';
import useAppStore from '../store/useAppStore';
import { useT, useTr } from '../i18n';
import {
  Users,
  RotateCcw,
  Bot,
  PhoneCall,
  UserPlus,
  ChevronDown,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import DailyLimitPrompt from '../components/DailyLimitPrompt';
import Modal from '../components/Modal';
import { getDailyQuota } from '../lib/utils';
import { getFriends, sendFriendCallInvite, sendFriendRequest } from '../api/endpoints';
import { startOutgoingRingback, stopOutgoingRingback } from '../utils/audio';

const LEVEL_BAR_HEIGHTS = [24, 14, 34, 48, 36, 18];

function fmtElapsed(s: number): string {
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Find a partner (Matching) — SpeakPal-inspired clean circular timer + Search settings sheet.
 */
export default function Matching() {
  const {
    user,
    navigate,
    waitingCount,
    screenParams,
    aiEnabled,
    recentSessions,
    setAppError,
    bumpFriendsRefresh,
    partnerPref,
    setPartnerPref,
    minLevel,
    maxLevel,
    setLevelRange,
  } = useAppStore();
  const { matchingStatus, startSearch, cancel } = useMatch();
  const { joinPrivateRoom, leavePrivateRoom, startMatching } = useSocket();
  const t = useT();
  const tr = useTr();
  const started = useRef(false);
  const [elapsed, setElapsed] = useState(0);
  const [friends, setFriends] = useState<any[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const [filterOpen, setFilterOpen] = useState(() => Boolean(screenParams?.openSettings));
  const [draftMinLvl, setDraftMinLvl] = useState(minLevel || 1);
  const [draftMaxLvl, setDraftMaxLvl] = useState(maxLevel || 6);
  const [draftPref, setDraftPref] = useState(partnerPref || 'any');

  useEffect(() => {
    const rc = screenParams?.roomCode;
    if (String(rc || '').toLowerCase().startsWith('fr_') && matchingStatus === 'searching') {
      startOutgoingRingback();
    } else {
      stopOutgoingRingback();
    }
    return () => stopOutgoingRingback();
  }, [screenParams?.roomCode, matchingStatus]);

  useEffect(() => {
    if (screenParams?.roomCode) return;
    getFriends()
      .then((res) => setFriends(res?.friends || []))
      .catch(() => {});
  }, [screenParams?.roomCode]);

  async function handleInviteFriendToCall(friendUserId: string) {
    setBusyId(friendUserId);
    try {
      const data = await sendFriendCallInvite(friendUserId);
      if (data?.roomCode) {
        cancel();
        navigate('matching', { roomCode: data.roomCode });
      }
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Friend is offline right now');
    } finally {
      setBusyId(null);
    }
  }

  async function handleQuickAddPastPartner(partnerId: string, sessionId: string) {
    setBusyId(partnerId);
    try {
      const res = await sendFriendRequest({ partnerId, sessionId });
      setSentIds((prev) => new Set(prev).add(partnerId));
      bumpFriendsRefresh();
      setAppError(res?.status === 'accepted' ? 'friend added!' : 'Friend request sent!');
    } catch (err: any) {
      setAppError(err?.response?.data?.error || 'Could not send request');
    } finally {
      setBusyId(null);
    }
  }

  const friendIds = new Set(friends.map((f: any) => f.userId));
  const pastPartners: Array<{ partnerId: string; sessionId: string; name: string }> = [];
  const seenPast = new Set<string>();
  for (const s of recentSessions || []) {
    if (s.kind === 'ai' || !s.partner_id || friendIds.has(s.partner_id) || seenPast.has(s.partner_id)) continue;
    seenPast.add(s.partner_id);
    pastPartners.push({
      partnerId: s.partner_id,
      sessionId: s.id,
      name: s.partner_name || 'Speaking Partner',
    });
    if (pastPartners.length >= 2) break;
  }

  const renderFriendReconnectCard = () => {
    const onlineFriends = friends.filter((f: any) => f.online);
    const showPast = friends.length === 0 && pastPartners.length > 0;
    if (onlineFriends.length === 0 && !showPast) return null;
    return (
      <div className="w-full p-3.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-2 text-left">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {onlineFriends.length > 0 ? 'Online Friends · Call Now' : 'Add Past Partners'}
        </div>
        {onlineFriends.slice(0, 3).map((f: any) => (
          <div key={f.userId} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0 bg-emerald-500" />
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">{f.displayName}</span>
            </div>
            <button
              type="button"
              disabled={busyId === f.userId}
              onClick={() => handleInviteFriendToCall(f.userId)}
              className="h-7 px-3 rounded-full bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
            >
              <PhoneCall size={11} />
              <span>{tr("Call", "Qo'ng'iroq")}</span>
            </button>
          </div>
        ))}
        {showPast &&
          pastPartners.map((p) => (
            <div key={p.partnerId} className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">{p.name}</span>
              <button
                type="button"
                disabled={busyId === p.partnerId || sentIds.has(p.partnerId)}
                onClick={() => handleQuickAddPastPartner(p.partnerId, p.sessionId)}
                className="h-7 px-2.5 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
              >
                <UserPlus size={11} />
                <span>{sentIds.has(p.partnerId) ? 'Sent' : 'Add Friend'}</span>
              </button>
            </div>
          ))}
      </div>
    );
  };

  const roomCode = screenParams?.roomCode ? String(screenParams.roomCode).toUpperCase() : null;
  const isPrivateRoom = Boolean(roomCode);
  const isFriendRoom = Boolean(roomCode?.toLowerCase().startsWith('fr_'));

  const handleCancel = () => {
    stopOutgoingRingback();
    if (isPrivateRoom && roomCode) {
      leavePrivateRoom(roomCode);
      navigate('home');
    } else {
      cancel();
    }
  };

  const cancelRef = useRef(handleCancel);
  cancelRef.current = handleCancel;

  useEffect(() => {
    const backBtn = window.Telegram?.WebApp?.BackButton;
    let handleBack: (() => void) | undefined;
    if (backBtn) {
      handleBack = () => cancelRef.current?.();
      backBtn.onClick(handleBack);
      backBtn.show();
    }
    if (!started.current) {
      started.current = true;
      if (isPrivateRoom && roomCode) {
        ensureMicPermission().then((ok) => {
          if (ok) joinPrivateRoom(roomCode);
          else navigate('home');
        });
      } else {
        startSearch();
      }
    }
    return () => {
      if (backBtn) {
        if (handleBack) backBtn.offClick(handleBack);
        backBtn.hide();
      }
    };
  }, [isPrivateRoom, roomCode]);

  useEffect(() => {
    if (matchingStatus !== 'searching') {
      setElapsed(0);
      return;
    }
    const id = setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [matchingStatus]);

  const isTimeout = matchingStatus === 'timeout';
  const { dailyLimit, isUnlimited, availableMinutes: availableMins } = getDailyQuota(user);
  const isLimitReached = matchingStatus === 'limit_reached' || (!isUnlimited && availableMins <= 0);

  if (isLimitReached) {
    return (
      <div className="mt-page">
        <div className="mt-center scale-in">
          <DailyLimitPrompt
            dailyLimit={dailyLimit}
            onPremium={() => navigate('premium', { from: 'matching' })}
            onInvite={() => navigate('invite', { from: 'matching' })}
            onDismiss={() => navigate('home')}
            dismissLabel={t('common.goBack')}
          />
        </div>
        <Styles />
      </div>
    );
  }

  if (isTimeout) {
    return (
      <div className="mt-page">
        <div className="mt-topbar">
          <button type="button" onClick={() => navigate('home')} className="mt-back-btn" aria-label={tr("Close", "Yopish")}>
            <ChevronDown size={22} />
          </button>
          <span className="mt-topbar-title">{tr("Find a partner", "Sherik topish")}</span>
          <span className="w-9" />
        </div>

        <div className="mt-center scale-in">
          <div className="w-16 h-16 rounded-2xl bg-[var(--primary-subtle)] text-[var(--primary)] flex items-center justify-center">
            <Users size={30} />
          </div>

          <div className="space-y-1.5 text-center">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">{t('match.noneTitle')}</h2>
            <p className="text-xs text-[var(--text-secondary)] max-w-[260px] mx-auto leading-relaxed">
              {t('match.noneDesc')}
            </p>
            {typeof user?.primeTimeHour === 'number' && (
              <p className="text-xs font-bold text-[var(--primary)] max-w-[260px] mx-auto leading-relaxed">
                {tr(
                  `Most people practice around ${String(user.primeTimeHour).padStart(2, '0')}:00. Come back then for the best chance.`,
                  `Ko'pchilik soat ${String(user.primeTimeHour).padStart(2, '0')}:00 atrofida mashq qiladi. Sherik topish uchun eng yaxshi vaqt.`
                )}
              </p>
            )}
          </div>

          {aiEnabled && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                cancel();
                navigate('ai_talk');
              }}
            >
              <Bot size={18} />
              <span>{tr("Practice with AI Partner", "AI suhbatdosh bilan mashq")}</span>
            </button>
          )}

          {renderFriendReconnectCard()}

          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setElapsed(0);
              startSearch();
            }}
          >
            <RotateCcw size={16} />
            <span>{t('common.tryAgain')}</span>
          </button>

          <button type="button" className="mt-cancel-pill" onClick={() => navigate('home')}>
            {t('common.goBack')}
          </button>
        </div>
        <Styles />
      </div>
    );
  }

  return (
    <div className="mt-page">
      {/* Top Bar */}
      <div className="mt-topbar">
        <button type="button" onClick={handleCancel} className="mt-back-btn" aria-label={tr("Cancel", "Bekor qilish")}>
          <ChevronDown size={22} />
        </button>
        <span className="mt-topbar-title">
          {isFriendRoom ? 'Direct Call' : isPrivateRoom ? 'Direct Room' : 'Find a partner'}
        </span>
        <span className="w-9" />
      </div>

      {/* Main Centered Search Body */}
      <div className="mt-center">
        <h2 className="text-xl font-extrabold text-[var(--text-primary)] text-center leading-snug max-w-[240px]">
          {isFriendRoom
            ? 'Calling your friend…'
            : isPrivateRoom
            ? 'Waiting for your friend…'
            : 'Looking for a partner at your level…'}
        </h2>

        {/* Circular Progress Ring with Timer */}
        <div className="mt-ring-wrap">
          <div className="mt-ring-arc" aria-hidden="true" />
          <div className="mt-ring-inner">
            <span className="text-3xl font-black tracking-tight text-[var(--text-primary)] num">
              {fmtElapsed(elapsed)}
            </span>
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] text-center leading-tight mt-1">
              {isFriendRoom
                ? 'Ringing inside Tiloch'
                : waitingCount >= 2
                ? `${waitingCount} people in queue`
                : 'Waiting for match'}
            </span>
          </div>
        </div>

        <p className="text-xs font-medium text-[var(--text-secondary)] text-center max-w-[250px] leading-relaxed">
          {isFriendRoom
            ? 'The call starts the moment they tap Answer'
            : isPrivateRoom
            ? 'The call starts as soon as your friend joins'
            : "Keep the app open. Don't lock your phone."}
        </p>

        {/* Search settings button */}
        {!isPrivateRoom && (
          <button
            type="button"
            onClick={() => {
              setDraftMinLvl(minLevel || 1);
              setDraftMaxLvl(maxLevel || 6);
              setDraftPref(partnerPref || 'any');
              setFilterOpen(true);
            }}
            className="inline-flex items-center gap-2 text-xs font-extrabold text-[var(--primary)] px-4 py-2 rounded-full bg-[var(--primary-subtle)] active:scale-95 transition-transform"
          >
            <SlidersHorizontal size={14} />
            <span>
              Search settings · {t(`level.${minLevel}`)}–{t(`level.${maxLevel}`)}
            </span>
          </button>
        )}

        {!isPrivateRoom && elapsed >= 10 && renderFriendReconnectCard()}

        {!isPrivateRoom && aiEnabled && elapsed >= 15 && (
          <button
            type="button"
            className="w-full h-11 rounded-2xl bg-[var(--primary-subtle)] border border-[var(--border-strong)] text-[var(--primary)] font-extrabold text-xs flex items-center justify-center gap-2 active:scale-95 transition-transform"
            onClick={() => {
              cancel();
              navigate('ai_talk');
            }}
          >
            <Bot size={16} />
            <span>{tr("Don't want to wait? Practice with AI", "Kutishni xohlamaysizmi? AI bilan mashq qiling")}</span>
          </button>
        )}

        <button type="button" className="mt-cancel-pill" onClick={handleCancel}>
          {tr("Cancel the search", "Qidiruvni bekor qilish")}
        </button>
      </div>

      {/* Search Settings Bottom Sheet */}
      <Modal
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        label="Search settings"
        backdropClassName="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end justify-center"
        className="w-full max-w-md rounded-t-3xl bg-[var(--surface)] border-t border-[var(--border)] p-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[var(--text-primary)]">{tr("Find a partner", "Sherik topish")}</h3>
          <button
            type="button"
            onClick={() => setFilterOpen(false)}
            className="w-8 h-8 rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] flex items-center justify-center"
            aria-label={tr("Close", "Yopish")}
          >
            <X size={16} />
          </button>
        </div>

        {user?.gender === 'female' && (
          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--text-primary)]">{tr("Gender", "Jins")}</div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
              {[
                { key: 'any', label: 'All' },
                { key: 'female', label: 'Women only' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDraftPref(opt.key)}
                  className={`h-9 rounded-xl text-xs font-bold transition-colors ${
                    draftPref === opt.key
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-primary)]">{tr("English level", "Ingliz tili darajasi")}</span>
            <span className="text-xs font-extrabold text-[var(--primary)]">
              {t(`level.${draftMinLvl}`)} – {t(`level.${draftMaxLvl}`)}
            </span>
          </div>

          {/* SpeakPal-style level distribution bars */}
          <div className="grid grid-cols-6 gap-2 items-end h-16 px-1">
            {[1, 2, 3, 4, 5, 6].map((lvl, idx) => {
              const inRange = lvl >= draftMinLvl && lvl <= draftMaxLvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    if (lvl < draftMinLvl) setDraftMinLvl(lvl);
                    else if (lvl > draftMaxLvl) setDraftMaxLvl(lvl);
                    else if (draftMinLvl === draftMaxLvl) {
                      setDraftMinLvl(1);
                      setDraftMaxLvl(6);
                    } else {
                      setDraftMinLvl(lvl);
                      setDraftMaxLvl(lvl);
                    }
                  }}
                  className="flex flex-col items-center justify-end gap-1.5 h-full"
                >
                  <span
                    className={`w-full max-w-[26px] rounded-md transition-colors ${
                      inRange ? 'bg-[var(--primary)]' : 'bg-[var(--surface-3)]'
                    }`}
                    style={{ height: `${LEVEL_BAR_HEIGHTS[idx]}px` }}
                  />
                  <span
                    className={`text-[11px] font-extrabold ${
                      inRange ? 'text-[var(--primary)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {t(`level.${lvl}`)}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {tr("Tap levels to set your preferred range, or tap again to reset to A1–C2.", "Kerakli oraliqni tanlash uchun darajalarni bosing, qayta bossangiz A1–C2 ga qaytadi.")}
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setPartnerPref(draftPref);
            setLevelRange(draftMinLvl, draftMaxLvl);
            setFilterOpen(false);
            startMatching(draftPref, draftMinLvl, draftMaxLvl);
          }}
        >
          {tr("Apply", "Qo'llash")}
        </button>
      </Modal>

      <Styles />
    </div>
  );
}

const Styles = React.memo(function Styles() {
  return (
    <style>{`
      .mt-page {
        flex: 1;
        height: 100%;
        display: flex;
        flex-direction: column;
        background: var(--bg);
        overflow-y: auto;
      }
      .mt-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: calc(12px + env(safe-area-inset-top, 0px)) 16px 12px;
        flex-shrink: 0;
      }
      .mt-back-btn {
        width: 36px;
        height: 36px;
        border-radius: 9999px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-primary);
        background: var(--surface-2);
      }
      .mt-topbar-title {
        font-size: 15px;
        font-weight: 800;
        color: var(--text-primary);
      }
      .mt-center {
        flex: 1;
        width: 100%;
        max-width: 340px;
        margin: 0 auto;
        padding: 12px 16px calc(28px + env(safe-area-inset-bottom, 0px));
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 20px;
      }
      .mt-ring-wrap {
        position: relative;
        width: 172px;
        height: 172px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .mt-ring-arc {
        position: absolute;
        inset: 0;
        border-radius: 50%;
        background: conic-gradient(from 0deg, var(--primary) 0deg, var(--accent-cyan) 120deg, transparent 260deg);
        -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 7px), #000 calc(100% - 6px));
        mask: radial-gradient(farthest-side, transparent calc(100% - 7px), #000 calc(100% - 6px));
        animation: mtSpin 1.8s linear infinite;
      }
      .mt-ring-inner {
        width: 152px;
        height: 152px;
        border-radius: 50%;
        background: var(--surface);
        border: 1px solid var(--border);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 12px;
      }
      .mt-cancel-pill {
        min-height: 44px;
        padding: 0 24px;
        border-radius: 14px;
        background: var(--surface-2);
        border: 1px solid var(--border);
        color: var(--text-primary);
        font-size: 13.5px;
        font-weight: 700;
        transition: transform 0.12s;
      }
      .mt-cancel-pill:active {
        transform: scale(0.97);
      }
      @keyframes mtSpin {
        to { transform: rotate(360deg); }
      }
    `}</style>
  );
});
