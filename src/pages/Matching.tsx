import React, { useEffect, useRef, useState } from 'react';
import { ensureMicPermission, useMatch } from '../hooks/useMatch';
import { useSocket } from '../hooks/useSocket';
import useAppStore from '../store/useAppStore';
import { useT } from '../i18n';
import {
  Users,
  RotateCcw,
  PhoneCall,
  UserPlus,
  ChevronDown,
  SlidersHorizontal,
  Timer,
  Mic,
  Lock,
  Crown,
  X,
} from 'lucide-react';
import DailyLimitPrompt from '../components/DailyLimitPrompt';
import Modal from '../components/Modal';
import { getDailyQuota } from '../lib/utils';
import { getFriends, sendFriendCallInvite, sendFriendRequest } from '../api/endpoints';
import { startOutgoingRingback, stopOutgoingRingback } from '../utils/audio';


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
    screenParams,
    recentSessions,
    setAppError,
    bumpFriendsRefresh,
    partnerPref,
    setPartnerPref,
    minLevel,
    maxLevel,
    setLevelRange,
    topRated,
    setTopRated,
  } = useAppStore();
  const { matchingStatus, startSearch, cancel } = useMatch();
  const { joinPrivateRoom, leavePrivateRoom, cancelMatching } = useSocket();
  const setMatchingStatus = useAppStore((s) => s.setMatchingStatus);
  const t = useT();
  const [elapsed, setElapsed] = useState(0);
  const [privateNoAnswer, setPrivateNoAnswer] = useState(false);
  const [friends, setFriends] = useState<any[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const [filterOpen, setFilterOpen] = useState(() => Boolean(screenParams?.openSettings));
  const isPremium = Boolean(user?.isPremium);
  const [draftMinLvl, setDraftMinLvl] = useState(minLevel || 1);
  const [draftMaxLvl, setDraftMaxLvl] = useState(maxLevel || 6);
  const [draftPref, setDraftPref] = useState(isPremium ? (partnerPref || 'any') : 'any');
  const [draftTopRated, setDraftTopRated] = useState(isPremium ? Boolean(topRated) : false);
  const [radarAvatarErr, setRadarAvatarErr] = useState(false);

  const radarInitials = (user?.displayName || user?.username || 'You')
    .trim()
    .split(/\s+/)
    .map((w: string) => w[0] || '')
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';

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
        cancelMatching();
        setMatchingStatus('searching');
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
      setAppError(res?.status === 'accepted' ? 'Friend added!' : 'Friend request sent!');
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
      name: s.partner_name || 'Partner',
    });
    if (pastPartners.length >= 2) break;
  }

  const renderFriendReconnectCard = () => {
    const onlineFriends = friends.filter((f: any) => f.online);
    const showPast = friends.length === 0 && pastPartners.length > 0;
    if (onlineFriends.length === 0 && !showPast) return null;
    return (
      <div className="card w-full space-y-3 text-left">
        <div className="eyebrow">
          {onlineFriends.length > 0 ? 'Friends online' : 'Add your last partners'}
        </div>
        {onlineFriends.slice(0, 3).map((f: any) => (
          <div key={f.userId} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0 bg-success" />
              <span className="text-sm font-semibold text-content truncate">{f.displayName}</span>
            </div>
            <button
              type="button"
              disabled={busyId === f.userId}
              onClick={() => handleInviteFriendToCall(f.userId)}
              className="chip chip--success shrink-0"
            >
              <PhoneCall size={16} />
              <span>{"Call"}</span>
            </button>
          </div>
        ))}
        {showPast &&
          pastPartners.map((p) => (
            <div key={p.partnerId} className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-content truncate">{p.name}</span>
              <button
                type="button"
                disabled={busyId === p.partnerId || sentIds.has(p.partnerId)}
                onClick={() => handleQuickAddPastPartner(p.partnerId, p.sessionId)}
                className="chip shrink-0"
              >
                <UserPlus size={16} className="text-primary" />
                <span>{sentIds.has(p.partnerId) ? 'Sent' : 'Add friend'}</span>
              </button>
            </div>
          ))}
      </div>
    );
  };

  const roomCode = screenParams?.roomCode ? String(screenParams.roomCode).toUpperCase() : null;
  const isPrivateRoom = Boolean(roomCode);
  const isFriendRoom = Boolean(roomCode?.toLowerCase().startsWith('fr_'));

  const myLevel = user?.level || 3;
  const { dailyLimit, isUnlimited, availableMinutes: availableMins } = getDailyQuota(user);
  const isLimitReached = matchingStatus === 'limit_reached' || (!isUnlimited && availableMins <= 0);

  const handleCancel = () => {
    stopOutgoingRingback();
    if (isPrivateRoom && roomCode) {
      leavePrivateRoom(roomCode);
      setMatchingStatus('idle');
      navigate('home');
    } else {
      cancel();
    }
  };

  const cancelRef = useRef(handleCancel);
  cancelRef.current = handleCancel;
  const filterOpenRef = useRef(filterOpen);
  filterOpenRef.current = filterOpen;

  useEffect(() => {
    let cancelled = false;
    const backBtn = window.Telegram?.WebApp?.BackButton;
    let handleBack: (() => void) | undefined;
    if (backBtn) {
      handleBack = () => {
        if (filterOpenRef.current) {
          setFilterOpen(false);
          return;
        }
        cancelRef.current?.();
      };
      backBtn.onClick(handleBack);
      backBtn.show();
    }

    if (!isLimitReached) {
      if (isPrivateRoom && roomCode) {
        setPrivateNoAnswer(false);
        setMatchingStatus('searching');
        ensureMicPermission().then((ok) => {
          if (cancelled) return;
          if (ok) {
            joinPrivateRoom(roomCode);
          } else {
            setMatchingStatus('idle');
            navigate('home');
          }
        });
      } else {
        startSearch();
      }
    }

    return () => {
      cancelled = true;
      if (backBtn) {
        if (handleBack) backBtn.offClick(handleBack);
        backBtn.hide();
      }
    };
  }, [isPrivateRoom, roomCode, isLimitReached]);

  // 60s "no answer" timeout for friend / private room calls (PRODUCT_AUDIT #14)
  useEffect(() => {
    if (!isPrivateRoom || !roomCode || matchingStatus !== 'searching' || privateNoAnswer) return;
    const id = window.setTimeout(() => {
      stopOutgoingRingback();
      leavePrivateRoom(roomCode);
      setMatchingStatus('idle');
      setPrivateNoAnswer(true);
    }, 60_000);
    return () => window.clearTimeout(id);
  }, [isPrivateRoom, roomCode, matchingStatus, privateNoAnswer]);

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

  if (privateNoAnswer && isPrivateRoom) {
    return (
      <div className="mt-page">
        <div className="app-bar app-bar--plain">
          <button type="button" onClick={() => navigate('home')} className="btn-icon" aria-label={"Close"}>
            <ChevronDown size={24} aria-hidden="true" />
          </button>
          <span className="app-bar__title">{"Call a friend"}</span>
          <span className="app-bar__spacer" />
        </div>

        <div className="mt-center scale-in">
          <div className="empty-state__icon">
            <PhoneCall size={20} aria-hidden="true" />
          </div>
          <div className="space-y-1.5 text-center">
            <h2 className="text-lg font-bold text-content">{"No answer"}</h2>
            <p className="text-sm text-content-secondary max-w-[280px] mx-auto leading-relaxed">
              {"Your friend did not pick up in time. You can try again or message them first."}
            </p>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setPrivateNoAnswer(false);
              setMatchingStatus('searching');
              if (roomCode) joinPrivateRoom(roomCode);
            }}
          >
            <RotateCcw size={20} aria-hidden="true" />
            <span>{t('common.tryAgain')}</span>
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate('friends')}>
            {t('common.goBack')}
          </button>
        </div>
        <Styles />
      </div>
    );
  }

  if (isTimeout) {
    return (
      <div className="mt-page">
        <div className="app-bar app-bar--plain">
          <button type="button" onClick={() => navigate('home')} className="btn-icon" aria-label={"Close"}>
            <ChevronDown size={24} aria-hidden="true" />
          </button>
          <span className="app-bar__title">{"Find a partner"}</span>
          <span className="app-bar__spacer" />
        </div>

        <div className="mt-center scale-in">
          <div className="empty-state__icon">
            <Users size={20} aria-hidden="true" />
          </div>

          <div className="space-y-1.5 text-center">
            <h2 className="text-lg font-bold text-content">{t('match.noneTitle')}</h2>
            <p className="text-sm text-content-secondary max-w-[280px] mx-auto leading-relaxed">
              {t('match.noneDesc')}
            </p>
            {typeof user?.primeTimeHour === 'number' && (
              <p className="text-sm font-semibold text-primary max-w-[280px] mx-auto leading-relaxed">
                {`Most people are here around ${String(user.primeTimeHour).padStart(2, '0')}:00. Come back then.`}
              </p>
            )}
          </div>


          {renderFriendReconnectCard()}

          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setElapsed(0);
              startSearch();
            }}
          >
            <RotateCcw size={20} aria-hidden="true" />
            <span>{t('common.tryAgain')}</span>
          </button>

          <button type="button" className="btn-secondary" onClick={() => navigate('home')}>
            {t('common.goBack')}
          </button>
        </div>
        <Styles />
      </div>
    );
  }

  const micModalOpen = useAppStore((s) => Boolean(s.micErrorModal?.isOpen));

  if (!isPrivateRoom && matchingStatus === 'idle') {
    if (micModalOpen) {
      return <div className="mt-page"><Styles /></div>;
    }
    return (
      <div className="mt-page">
        <div className="app-bar app-bar--plain">
          <button type="button" onClick={() => navigate('home')} className="btn-icon" aria-label={"Close"}>
            <ChevronDown size={24} aria-hidden="true" />
          </button>
          <span className="app-bar__title">{"Find a partner"}</span>
          <span className="app-bar__spacer" />
        </div>

        <div className="mt-center scale-in">
          <div className="empty-state__icon">
            <Mic size={20} aria-hidden="true" />
          </div>
          <div className="space-y-1.5 text-center">
            <h2 className="text-lg font-bold text-content">{"Microphone required"}</h2>
            <p className="text-sm text-content-secondary max-w-[280px] mx-auto leading-relaxed">
              {"Allow microphone access so your speaking partner can hear you."}
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={() => startSearch()}>
            <Mic size={20} aria-hidden="true" />
            <span>{t('common.tryAgain')}</span>
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate('home')}>
            {t('common.goBack')}
          </button>
        </div>
        <Styles />
      </div>
    );
  }

  const filterSummary = `${minLevel === maxLevel ? `Level ${t(`level.${minLevel}`)}` : `Level ${t(`level.${minLevel}`)}–${t(`level.${maxLevel}`)}`}${isPremium && partnerPref && partnerPref !== 'any' ? ' · Same gender' : ' · Any gender'}${isPremium && topRated ? ' · Top rated' : ''}`;

  return (
    <div className="mt-page">
      {/* Header: title + elapsed timer pill (design-reference/3._matching) */}
      <header className="mt-header">
        <span className="text-lg font-bold text-content truncate">
          {isFriendRoom || isPrivateRoom ? 'Call a friend' : 'Finding a partner'}
        </span>
        <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border text-sm font-semibold text-accent-cyan tabular-nums">
          <Timer size={16} aria-hidden="true" />
          <span className="num">{fmtElapsed(elapsed)}</span>
        </span>
      </header>

      {/* Main Centered Search Body */}
      <div className="mt-center">
        {/* Radar pulse: user avatar in center + two expanding sonar rings (design_reference/3._matching). */}
        <div className="mt-radar" aria-hidden="true">
          <span className="mt-radar__ring" />
          <span className="mt-radar__ring mt-radar__ring--late" />
          <div className="mt-radar__core">
            {user?.avatarUrl && !radarAvatarErr ? (
              <img
                src={user.avatarUrl}
                alt={user.displayName || 'You'}
                className="mt-radar__img"
                onError={() => setRadarAvatarErr(true)}
              />
            ) : (
              <span className="mt-radar__initials">{radarInitials}</span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center text-center gap-2">
          <h1 className="text-2xl font-bold text-content leading-snug max-w-[280px]">
            {isFriendRoom
              ? 'Calling your friend…'
              : isPrivateRoom
              ? 'Waiting for your friend…'
              : minLevel === maxLevel
              ? `Looking for a ${t(`level.${minLevel}`)} partner…`
              : 'Looking for a partner…'}
          </h1>
          <p className="text-sm text-content-secondary max-w-[280px] leading-relaxed">
            {isFriendRoom
              ? 'The call starts as soon as they tap Answer.'
              : isPrivateRoom
              ? 'The call starts when your friend joins.'
              : 'Mistakes are OK! Just say "Hi!" when they join.'}
          </p>
        </div>

        {/* Active filter pill: tap to edit the search settings */}
        {!isPrivateRoom && (
          <button
            type="button"
            onClick={() => {
              setDraftMinLvl(minLevel || 1);
              setDraftMaxLvl(maxLevel || 6);
              setDraftPref(isPremium ? (partnerPref || 'any') : 'any');
              setDraftTopRated(isPremium ? Boolean(topRated) : false);
              setFilterOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 max-w-full min-h-[44px] pl-3.5 pr-2 py-1.5 rounded-full bg-surface-2 border border-border text-sm font-semibold text-content active:scale-[0.98] transition-transform"
            aria-label={`Search settings: ${filterSummary}`}
          >
            <span className="text-center leading-snug">{filterSummary}</span>
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-content-secondary shrink-0">
              <SlidersHorizontal size={16} aria-hidden="true" />
            </span>
          </button>
        )}

      </div>

      <footer className="mt-footer">
        <button type="button" className="btn-secondary w-full" onClick={handleCancel}>
          {"Cancel search"}
        </button>
      </footer>

      {/* Search Settings Bottom Sheet */}
      <Modal
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        label={'Search settings'}
        variant="sheet"
        className="gap-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-content">{"Match preferences"}</h3>
          <button
            type="button"
            onClick={() => setFilterOpen(false)}
            className="btn-icon bg-surface-2 border border-border"
            aria-label={"Close"}
          >
            <X size={20} />
          </button>
        </div>

        {/* Partner English level — chips (design-reference/3b._match_filter_sheet) */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-content-secondary">{"Partner English level"}</span>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Any level', min: 1, max: 6 },
              { label: 'My level', min: myLevel, max: myLevel },
              { label: 'A1–A2', min: 1, max: 2 },
              { label: 'B1–B2', min: 3, max: 4 },
              { label: 'C1–C2', min: 5, max: 6 },
            ].map((opt) => {
              const on = draftMinLvl === opt.min && draftMaxLvl === opt.max;
              return (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setDraftMinLvl(opt.min);
                    setDraftMaxLvl(opt.max);
                  }}
                  className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors ${
                    on ? 'bg-brand text-on-brand' : 'bg-surface-2 border border-border text-content-secondary'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Partner gender — VIP-gated (design-reference/3b._match_filter_sheet & qarorlar.md) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-content-secondary">{"Partner gender"}</span>
            {!isPremium && (
              <button
                type="button"
                onClick={() => {
                  setFilterOpen(false);
                  cancelMatching();
                  navigate('premium', { from: 'matching' });
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-vip-soft text-vip text-[11px] font-semibold"
              >
                <Crown size={12} aria-hidden="true" />
                {'VIP'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={draftPref === 'any'}
              onClick={() => setDraftPref('any')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                draftPref === 'any' ? 'bg-brand text-on-brand' : 'bg-surface-2 border border-border text-content-secondary'
              }`}
            >
              {'Any gender'}
            </button>
            <button
              type="button"
              aria-pressed={isPremium && draftPref !== 'any'}
              onClick={() => {
                if (!isPremium) {
                  setFilterOpen(false);
                  cancelMatching();
                  navigate('premium', { from: 'matching' });
                  return;
                }
                if (user?.gender !== 'male' && user?.gender !== 'female') {
                  setFilterOpen(false);
                  cancelMatching();
                  navigate('settings', { from: 'matching', section: 'gender' });
                  return;
                }
                setDraftPref(user.gender);
              }}
              className={`min-h-[44px] px-3 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                isPremium && draftPref !== 'any'
                  ? 'bg-brand text-on-brand'
                  : !isPremium
                  ? 'bg-surface border border-vip-border text-content-secondary'
                  : 'bg-surface-2 border border-border text-content-secondary'
              }`}
            >
              {!isPremium && <Lock size={14} className="text-vip shrink-0" aria-hidden="true" />}
              <span>{'Same gender'}</span>
            </button>
          </div>
        </div>

        {/* Partner rating — VIP-gated (design-reference/3b._match_filter_sheet & qarorlar.md) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-content-secondary">{"Partner rating"}</span>
            {!isPremium && (
              <button
                type="button"
                onClick={() => {
                  setFilterOpen(false);
                  cancelMatching();
                  navigate('premium', { from: 'matching' });
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-vip-soft text-vip text-[11px] font-semibold"
              >
                <Crown size={12} aria-hidden="true" />
                {'VIP'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={!draftTopRated}
              onClick={() => setDraftTopRated(false)}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                !draftTopRated ? 'bg-brand text-on-brand' : 'bg-surface-2 border border-border text-content-secondary'
              }`}
            >
              {'Any rating'}
            </button>
            <button
              type="button"
              aria-pressed={isPremium && draftTopRated}
              onClick={() => {
                if (!isPremium) {
                  setFilterOpen(false);
                  cancelMatching();
                  navigate('premium', { from: 'matching' });
                  return;
                }
                setDraftTopRated(true);
              }}
              className={`min-h-[44px] px-3 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                isPremium && draftTopRated
                  ? 'bg-brand text-on-brand'
                  : !isPremium
                  ? 'bg-surface border border-vip-border text-content-secondary'
                  : 'bg-surface-2 border border-border text-content-secondary'
              }`}
            >
              {!isPremium && <Lock size={14} className="text-vip shrink-0" aria-hidden="true" />}
              <span>{'Top rated (90%+)'}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          className="btn-primary w-full"
          onClick={() => {
            setPartnerPref(isPremium ? draftPref : 'any');
            setLevelRange(draftMinLvl, draftMaxLvl);
            setTopRated(isPremium ? draftTopRated : false);
            setFilterOpen(false);
            // Server qidiruv davom etayotganda kelgan start_matching'ni e'tiborsiz qoldiradi
            // (socket.isWaiting), shuning uchun yangi filtr ilgari umuman qo'llanmasdi.
            // Endi qidiruv to'xtatilib, yangi filtrlar bilan qaytadan boshlanadi.
            cancelMatching();
            useAppStore.getState().setMatchingStatus('idle');
            setElapsed(0);
            startSearch();
          }}
        >
          {"Apply & keep searching"}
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
        flex: 1 1 0%;
        min-height: 0;
        width: 100%;
        display: flex;
        flex-direction: column;
        background: var(--bg);
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior-y: contain;
      }
      .mt-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
        padding: calc(var(--space-4) + var(--safe-top)) var(--space-3) var(--space-2);
        flex-shrink: 0;
      }
      .mt-footer {
        width: 100%;
        max-width: 680px;
        margin: 0 auto;
        padding: var(--space-3) var(--space-3) calc(var(--space-5) + var(--safe-bottom));
        flex-shrink: 0;
      }
      /* Radar: foydalanuvchi avatari va atrofidan tarqaluvchi ikki qidiruv to'lqini (design_reference/3._matching). */
      .mt-radar {
        position: relative;
        width: 232px;
        height: 232px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .mt-radar__ring {
        position: absolute;
        width: 112px;
        height: 112px;
        border-radius: 50%;
        background: rgba(79, 70, 229, 0.34);
        border: 1.5px solid rgba(129, 140, 248, 0.55);
        pointer-events: none;
        animation: mtPulse 2.2s cubic-bezier(0, 0, 0.2, 1) infinite;
      }
      .mt-radar__ring--late { animation-delay: 1.1s; }
      .mt-radar__core {
        position: relative;
        z-index: 1;
        width: 112px;
        height: 112px;
        aspect-ratio: 1 / 1;
        flex-shrink: 0;
        padding: 4px;
        border-radius: 50%;
        overflow: hidden;
        background: linear-gradient(135deg, #4F46E5 0%, #312E81 100%);
        border: 2px solid #818CF8;
        color: #FFFFFF;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 0 28px rgba(79, 70, 229, 0.4);
      }
      .mt-radar__img {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        object-fit: cover;
        display: block;
      }
      .mt-radar__initials {
        font-size: 32px;
        font-weight: 800;
        color: #FFFFFF;
        letter-spacing: -0.02em;
        line-height: 1;
      }
      @keyframes mtPulse {
        0% { transform: scale(1); opacity: 0.78; }
        100% { transform: scale(2.05); opacity: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        .mt-radar__ring { animation: none; transform: scale(1.38); opacity: 0.35; }
      }
      .mt-center {
        flex: 1;
        width: 100%;
        max-width: 480px;
        margin: auto;
        padding: var(--space-3) var(--space-3) calc(var(--space-5) + var(--safe-bottom));
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: var(--space-5);
      }
      @media (max-height: 640px) {
        .mt-radar { width: 176px; height: 176px; }
        .mt-radar__ring,
        .mt-radar__core { width: 88px; height: 88px; }
        .mt-center { gap: var(--space-3); }
      }
    `}</style>
  );
});
