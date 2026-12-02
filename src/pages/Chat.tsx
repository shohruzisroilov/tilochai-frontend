import { useState, useEffect, useRef, useCallback } from 'react';
import { LiveKitRoom, RoomAudioRenderer, useRoomContext, useTracks, VideoTrack, useRemoteParticipants, useSpeakingParticipants } from '@livekit/components-react';
import { AudioPresets, RoomEvent, Track } from 'livekit-client';
import { endSession } from '../api/endpoints';
import { useSocket } from '../hooks/useSocket';
import { useShallow } from 'zustand/react/shallow';
import useAppStore from '../store/useAppStore';
import CallControls from '../components/CallControls';
import ChatOverlay from '../components/ChatOverlay';
import EndSessionSheet from '../components/EndSessionSheet';
import ReportSheet from '../components/ReportSheet';
import Avatar from '../components/Avatar';
import Modal from '../components/Modal';
import SpeakingQuestions from '../components/SpeakingQuestions';
import { findTopic } from '../constants/speakingTopics';
import { useT } from '../i18n';
import { notifyHaptic, tapHaptic } from '../utils/haptics';
import { playCallEndSound, playPartnerJoinedSound, stopAllCallLoops } from '../utils/audio';
import { getDailyQuota } from '../lib/utils';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  ChevronRight,
  X,
  Clock,
  Volume2,
  Flag,
  Flame,
  SwitchCamera,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';

function fmt(s: number): string {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function MediaController({
  micOn,
  camOn,
  facingMode,
  onCamError,
  onFacingFallback,
}: {
  micOn: boolean;
  camOn: boolean;
  facingMode: 'user' | 'environment';
  onCamError: () => void;
  onFacingFallback: (prev: 'user' | 'environment') => void;
}) {
  const room = useRoomContext();
  const initialMicRef = useRef(true);
  const initialCamRef = useRef(true);
  const prevFacingRef = useRef(facingMode);
  const latestRef = useRef({ micOn, camOn, facingMode });
  latestRef.current = { micOn, camOn, facingMode };

  useEffect(() => {
    if (!room) return;
    const handleConnected = () => {
      const { micOn: m, camOn: c, facingMode: f } = latestRef.current;
      if (!m) {
        room.localParticipant.setMicrophoneEnabled(false).catch(() => {});
      }
      if (c) {
        room.localParticipant.setCameraEnabled(true, { facingMode: f }).catch(() => {
          onCamError();
        });
      }
    };
    room.on(RoomEvent.Connected, handleConnected);
    return () => {
      room.off(RoomEvent.Connected, handleConnected);
    };
  }, [room, onCamError]);

  useEffect(() => {
    // LiveKitRoom audio={true} already handles the initial mic enablement.
    // Calling setMicrophoneEnabled immediately on mount causes duplicate acquisition and 2-4s audio delay.
    if (initialMicRef.current) {
      initialMicRef.current = false;
      return;
    }
    if (room?.state === 'connected' && room.localParticipant) {
      room.localParticipant.setMicrophoneEnabled(micOn).catch(() => {});
    }
  }, [micOn, room]);

  useEffect(() => {
    if (initialCamRef.current) {
      initialCamRef.current = false;
      if (!camOn) return;
    }
    if (room?.state === 'connected' && room.localParticipant) {
      room.localParticipant
        .setCameraEnabled(camOn, camOn ? { facingMode } : undefined)
        .catch(() => {
          if (camOn) onCamError();
        });
    }
  }, [camOn, room, onCamError]);

  useEffect(() => {
    const prevFacing = prevFacingRef.current;
    if (prevFacing === facingMode) return;
    prevFacingRef.current = facingMode;
    if (!camOn || room?.state !== 'connected' || !room.localParticipant) return;
    const pub = room.localParticipant.getTrackPublication(Track.Source.Camera);
    const track = pub?.track as any;
    if (track?.restartTrack) {
      track.restartTrack({ facingMode }).catch(() => {
        room.localParticipant
          .setCameraEnabled(false)
          .then(() => room.localParticipant.setCameraEnabled(true, { facingMode }))
          .catch(() => onFacingFallback(prevFacing));
      });
    } else {
      room.localParticipant
        .setCameraEnabled(false)
        .then(() => room.localParticipant.setCameraEnabled(true, { facingMode }))
        .catch(() => onFacingFallback(prevFacing));
    }
  }, [facingMode, camOn, room, onFacingFallback]);

  return null;
}

function AudioUnlocker() {
  const room = useRoomContext();
  const [canPlay, setCanPlay] = useState(room?.canPlaybackAudio ?? true);

  useEffect(() => {
    if (!room) return;
    setCanPlay(room.canPlaybackAudio);

    const onAudioStatus = () => {
      setCanPlay(room.canPlaybackAudio);
    };

    const tryUnlock = () => {
      room.startAudio().then(() => setCanPlay(true)).catch(() => {});
    };

    // Attempt immediate unlock
    tryUnlock();

    room.on(RoomEvent.AudioPlaybackStatusChanged, onAudioStatus);
    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('touchstart', tryUnlock, { passive: true });
    window.addEventListener('click', tryUnlock, { passive: true });

    return () => {
      room.off(RoomEvent.AudioPlaybackStatusChanged, onAudioStatus);
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('touchstart', tryUnlock);
      window.removeEventListener('click', tryUnlock);
    };
  }, [room]);

  if (canPlay) return null;

  return (
    <button
      type="button"
      onClick={() => room?.startAudio().then(() => setCanPlay(true)).catch(() => {})}
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-surface text-vip border border-vip-border px-4 py-2 rounded-full font-bold text-xs shadow-lg flex items-center gap-1.5"
    >
      <Volume2 size={16} aria-hidden="true" />
      <span>{"Tap to enable audio"}</span>
    </button>
  );
}

// ── Drag hook for PiP window (top-right anchored so bottom partner bar stays clear) ──
function useDrag(initialPos: { right: number; top: number }, onClick?: () => void) {
  const [pos, setPos] = useState(initialPos);
  const dragging = useRef(false);
  const moved = useRef(false);
  const startRef = useRef({ x: 0, y: 0, pr: 0, pt: 0 });

  function onPointerDown(e: React.PointerEvent) {
    dragging.current = true;
    moved.current = false;
    startRef.current = { x: e.clientX, y: e.clientY, pr: pos.right, pt: pos.top };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.stopPropagation();
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!dragging.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      moved.current = true;
    }

    const vw = Math.min(window.innerWidth, 680);
    const vh = window.innerHeight;
    const pipW = 96;
    const pipH = 136;

    const nextRight = startRef.current.pr - dx;
    const nextTop = startRef.current.pt + dy;

    const clampedRight = Math.max(12, Math.min(nextRight, Math.max(12, vw - pipW - 12)));
    const clampedTop = Math.max(58, Math.min(nextTop, Math.max(58, vh - pipH - 120)));

    setPos({ right: clampedRight, top: clampedTop });
  }

  function onPointerUp() {
    dragging.current = false;
    if (!moved.current && onClick) {
      onClick();
    }
  }

  function onPointerCancel() {
    dragging.current = false;
  }

  return { pos, onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}

function VideoGrid({
  session,
  partnerLevelCode,
  partnerGenderLabel,
  facingMode,
  onHasVideoChange,
}: {
  session: any;
  partnerLevelCode: string;
  partnerGenderLabel: string | null;
  facingMode: 'user' | 'environment';
  onHasVideoChange: (hasVideo: boolean) => void;
}) {
  const tracks = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }],
    { onlySubscribed: false }
  );
  const speakingIds = new Set(useSpeakingParticipants().map(p => p.identity));

  const localTrack  = tracks.find(t => t.participant?.isLocal);
  const remoteTrack = tracks.find(t => t.participant && !t.participant.isLocal);
  const hasLocal    = !!localTrack?.publication?.track;
  const hasRemote   = !!remoteTrack?.publication?.track;

  const [swapped, setSwapped] = useState(false);

  const pip = useDrag({ right: 14, top: 64 }, () => setSwapped(v => !v));

  useEffect(() => {
    onHasVideoChange(hasLocal || hasRemote);
  }, [hasLocal, hasRemote, onHasVideoChange]);

  if (!hasLocal && !hasRemote) return null;

  const mainTrack   = swapped ? localTrack  : remoteTrack;
  const mainName    = swapped ? 'You'        : (session?.partnerName || 'Partner');
  const mainHas     = swapped ? hasLocal     : hasRemote;
  const mainLetter  = swapped ? 'You'        : (session?.partnerName?.[0]?.toUpperCase() || '?');

  const pipTrack    = swapped ? remoteTrack  : localTrack;
  const pipName     = swapped ? (session?.partnerName || 'Partner') : 'You';
  const pipHas      = swapped ? hasRemote    : hasLocal;
  const pipLetter   = swapped ? (session?.partnerName?.[0]?.toUpperCase() || '?') : 'You';

  const mirrorLocal = facingMode === 'user';
  const mainMirror = swapped && mirrorLocal;
  const pipMirror  = !swapped && mirrorLocal;

  const mainSpeaking = mainTrack?.participant ? speakingIds.has(mainTrack.participant.identity) : false;
  const pipSpeaking  = pipTrack?.participant  ? speakingIds.has(pipTrack.participant.identity)  : false;

  const goodCount = Number(session?.partnerStats?.goodCount || 0);
  const badCount = Number(session?.partnerStats?.badCount || 0);

  return (
    <div className="video-grid">
      <div className={`video-main${mainSpeaking ? ' video-main--speaking' : ''}`}>
        {mainHas && mainTrack
          ? <VideoTrack trackRef={mainTrack as any} style={mainMirror ? { transform: 'scaleX(-1)' } : {}} />
          : <div className="video-avatar"><span>{mainLetter}</span></div>
        }
        <div className="video-scrim" />
        {/* Bottom Partner Identity + Ratings Scrim (design-reference/4a._video_call) */}
        <div className="video-bottom-bar">
          <div className="flex-1 flex items-center gap-2 min-w-0 flex-wrap">
            {mainSpeaking && <span className="video-label__dot" />}
            <span className="text-lg font-bold text-white truncate max-w-full">{mainName}</span>
            {!swapped && partnerLevelCode && (
              <span className="px-2 py-0.5 rounded-full bg-accent-soft text-accent-cyan text-xs font-semibold">
                {partnerLevelCode}
              </span>
            )}
            {!swapped && partnerGenderLabel && (
              <span className="px-2 py-0.5 rounded-full bg-surface-2/85 text-content-secondary text-xs font-semibold">
                {partnerGenderLabel}
              </span>
            )}
          </div>
          {!swapped && (
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface/90 border border-border text-xs font-semibold tabular-nums shrink-0">
              <span className="inline-flex items-center gap-1 text-success">
                <ThumbsUp size={13} aria-hidden="true" />
                {goodCount}
              </span>
              <span className="inline-flex items-center gap-1 text-content-secondary">
                <ThumbsDown size={12} aria-hidden="true" />
                {badCount}
              </span>
            </div>
          )}
        </div>
      </div>

      <div
        className={`video-pip${pipSpeaking ? ' video-pip--speaking' : ''}`}
        role="button"
        tabIndex={0}
        aria-label="Swap camera views"
        style={{
          right: pip.pos.right,
          top: `calc(var(--safe-top) + ${pip.pos.top}px)`,
          touchAction: 'none',
        }}
        onPointerDown={pip.onPointerDown}
        onPointerMove={pip.onPointerMove}
        onPointerUp={pip.onPointerUp}
        onPointerCancel={pip.onPointerCancel}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSwapped((v) => !v);
          }
        }}
      >
        {pipHas && pipTrack
          ? <VideoTrack trackRef={pipTrack as any} style={pipMirror ? { transform: 'scaleX(-1)' } : {}} />
          : <div className="video-avatar video-avatar--pip"><span>{pipLetter}</span></div>
        }
        <span className="video-label video-label--pip">{pipName}</span>
        <div className="video-pip__swap" aria-hidden="true">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 3 4 7l4 4" /><path d="M4 7h16" />
            <path d="m16 21 4-4-4-4" /><path d="M20 17H4" />
          </svg>
        </div>
      </div>
    </div>
  );
}

function friendlyError(msg: string | null, t: any): string {
  if (!msg) return t('call.err.generic');
  const m = msg.toLowerCase();
  if (m.includes('webrtc') || m.includes('not supported'))
    return t('call.err.webrtc');
  if (m.includes('permission') || m.includes('notallowed'))
    return t('call.err.permission');
  if (m.includes('network') || m.includes('ice') || m.includes('connection'))
    return t('call.err.network');
  return t('call.err.generic');
}

function ConnectionWatcher({ onPartnerLeft }: { onPartnerLeft: () => void }) {
  const participants = useRemoteParticipants();
  const setPartnerConnected = useAppStore((s) => s.setPartnerConnected);
  const wasConnectedRef = useRef(false);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasRemote = participants.length > 0;

  useEffect(() => {
    if (hasRemote) {
      if (graceTimerRef.current !== null) {
        clearTimeout(graceTimerRef.current);
        graceTimerRef.current = null;
      }
      wasConnectedRef.current = true;
      setPartnerConnected(true);
    } else if (wasConnectedRef.current && graceTimerRef.current === null) {
      // Allow a brief network/ICE reconnect grace window before ending the call.
      graceTimerRef.current = setTimeout(() => {
        graceTimerRef.current = null;
        setPartnerConnected(false);
        onPartnerLeft();
      }, 5500);
    }
  }, [hasRemote, setPartnerConnected, onPartnerLeft]);

  useEffect(() => {
    return () => {
      if (graceTimerRef.current !== null) {
        clearTimeout(graceTimerRef.current);
        graceTimerRef.current = null;
      }
    };
  }, []);

  return null;
}

function SpeakingWatcher({ onChange }: { onChange: (you: boolean, partner: boolean) => void }) {
  const speaking = useSpeakingParticipants();
  const youSpeaking = speaking.some((p) => p.isLocal);
  const partnerSpeaking = speaking.some((p) => !p.isLocal);

  useEffect(() => {
    onChange(youSpeaking, partnerSpeaking);
  }, [youSpeaking, partnerSpeaking, onChange]);

  return null;
}

export default function Chat() {
  const {
    session, messages, isPartnerTyping,
    isCallActive, navigate, setCallActive,
    livekitToken, livekitUrl, setLivekitCredentials,
    clearSession, setMatchingStatus, setAppError,
    partnerConnected,
    user,
    speakingTopicId,
    speakingPart,
    speakingQuestionIndex,
    partnerSharedPending,
    clearPartnerSharedPending,
  } = useAppStore(
    useShallow((s) => ({
      session: s.session,
      messages: s.messages,
      isPartnerTyping: s.isPartnerTyping,
      isCallActive: s.isCallActive,
      navigate: s.navigate,
      setCallActive: s.setCallActive,
      livekitToken: s.livekitToken,
      livekitUrl: s.livekitUrl,
      setLivekitCredentials: s.setLivekitCredentials,
      clearSession: s.clearSession,
      setMatchingStatus: s.setMatchingStatus,
      setAppError: s.setAppError,
      partnerConnected: s.partnerConnected,
      user: s.user,
      speakingTopicId: s.speakingTopicId,
      speakingPart: s.speakingPart,
      speakingQuestionIndex: s.speakingQuestionIndex,
      partnerSharedPending: s.partnerSharedPending,
      clearPartnerSharedPending: s.clearPartnerSharedPending,
    }))
  );
  const { joinSession, sendMessage, sendTyping } = useSocket();
  const t = useT();

  const [elapsed, setElapsed]       = useState(0);
  const [showChat, setShowChat]     = useState(false);
  const [showEnd, setShowEnd]       = useState(false);
  const [ending, setEnding]         = useState(false);
  const [micOn, setMicOn]           = useState(true);
  const [camOn, setCamOn]           = useState(false);
  const [hasVideoTrack, setHasVideoTrack] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [speakingDetail, setSpeakingDetail] = useState(false);
  const [closeDetailTick, setCloseDetailTick] = useState(0);
  const [sharedSheetOpen, setSharedSheetOpen] = useState(false);
  const [liveKitError, setLiveKitError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [lastSeenCount, setLastSeenCount] = useState(0);
  const [connectionTimeout, setConnectionTimeout] = useState(false);
  const [youSpeaking, setYouSpeaking] = useState(false);
  const [partnerSpeaking, setPartnerSpeaking] = useState(false);

  const showChatRef = useRef(false);
  showChatRef.current = showChat;
  const reportOpenRef = useRef(false);
  reportOpenRef.current = reportOpen;
  const showEndRef = useRef(false);
  showEndRef.current = showEnd;
  const speakingDetailRef = useRef(false);
  speakingDetailRef.current = speakingDetail;
  const sharedSheetOpenRef = useRef(false);
  sharedSheetOpenRef.current = sharedSheetOpen;
  const endingRef = useRef(false);
  endingRef.current = ending;

  useEffect(() => {
    if (!camOn) setHasVideoTrack(false);
  }, [camOn]);

  const handleCamError = useCallback(() => {
    setCamOn(false);
    setHasVideoTrack(false);
    setAppError(t('call.err.permission'));
  }, [setAppError, t]);

  const handleFacingFallback = useCallback((prev: 'user' | 'environment') => {
    setFacingMode(prev);
  }, []);

  const handleSpeaking = useCallback((you: boolean, partner: boolean) => {
    setYouSpeaking(you);
    setPartnerSpeaking(partner);
  }, []);

  const timerRef = useRef<any>(null);
  const elapsedRef = useRef(0);
  elapsedRef.current = elapsed;

  // Closing Telegram's sheet with the X ends the call for the partner as well, and it
  // is easy to hit by accident. While this screen is up, Telegram asks first. It is
  // switched off again on the way out so the rest of the app closes normally.
  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (!webApp?.isVersionAtLeast?.('6.2')) return;
    webApp.enableClosingConfirmation?.();
    return () => webApp.disableClosingConfirmation?.();
  }, []);

  useEffect(() => {
    if (session?.id) joinSession(session.id);
    const backBtn = window.Telegram?.WebApp?.BackButton;
    const onBack = () => {
      if (reportOpenRef.current) {
        setReportOpen(false);
      } else if (sharedSheetOpenRef.current) {
        setSharedSheetOpen(false);
      } else if (showEndRef.current) {
        setShowEnd(false);
      } else if (showChatRef.current) {
        setShowChat(false);
      } else if (speakingDetailRef.current) {
        setCloseDetailTick((k) => k + 1);
      } else {
        setShowEnd(true);
      }
    };
    if (backBtn) {
      backBtn.show();
      backBtn.onClick(onBack);
    }

    const timeoutId = setTimeout(() => {
      if (!useAppStore.getState().partnerConnected) {
        setConnectionTimeout(true);
      }
    }, 25000);

    return () => {
      clearTimeout(timeoutId);
      if (backBtn) {
        backBtn.offClick(onBack);
        backBtn.hide();
      }
    };
  }, []);

  async function handleRetryConnection() {
    if (session?.id) {
      try { await endSession(session.id); } catch {}
    }
    clearSession();
    setMatchingStatus('idle');
    navigate('matching');
  }

  async function handleGoHome() {
    if (session?.id) {
      try { await endSession(session.id); } catch {}
    }
    clearSession();
    setMatchingStatus('idle');
    navigate('home');
  }

  async function handleEnd() {
    if (ending) return;
    setEnding(true);
    stopAllCallLoops();
    setCallActive(false);
    setLivekitCredentials(null, null);

    if (session?.id) {
      try { await endSession(session.id); } catch {}
    }
    playCallEndSound();
    navigate('session_end', { sessionId: session?.id, elapsed });
  }

  const { dailyLimit, isUnlimited, availableMinutes } = getDailyQuota(user);
  const maxAllowedSeconds = isUnlimited ? Infinity : Math.max(60, availableMinutes * 60);

  const handleLimitReached = useCallback(() => {
    if (ending) return;
    setEnding(true);
    setCallActive(false);
    setLivekitCredentials(null, null);
    playCallEndSound();
    notifyHaptic('warning');
    // await'siz chaqiruv: try/catch rad etishni ushlamaydi, shuning uchun .catch.
    if (session?.id) endSession(session.id).catch(() => {});
    navigate('session_end', {
      sessionId: session?.id,
      elapsed: maxAllowedSeconds,
      reason: 'daily_limit',
    });
  }, [ending, setCallActive, setLivekitCredentials, session?.id, maxAllowedSeconds, navigate]);

  const handleLimitReachedRef = useRef(handleLimitReached);
  handleLimitReachedRef.current = handleLimitReached;

  useEffect(() => {
    if (!partnerConnected) return;
    timerRef.current = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (!isUnlimited && maxAllowedSeconds < Infinity && next >= maxAllowedSeconds) {
          handleLimitReachedRef.current();
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [partnerConnected, isUnlimited, maxAllowedSeconds]);

  const handlePartnerLeft = useCallback(() => {
    if (ending) return;
    setEnding(true);
    stopAllCallLoops();
    setCallActive(false);
    setLivekitCredentials(null, null);
    playCallEndSound();
    notifyHaptic('warning');
    // Sherik ketganda sessiya ko'pincha serverda allaqachon yopilgan (404) — bu normal.
    if (session?.id) endSession(session.id).catch(() => {});
    navigate('session_end', { sessionId: session?.id, elapsed: elapsedRef.current, reason: 'partner_left' });
  }, [ending, setCallActive, setLivekitCredentials, session?.id, navigate]);

  const remainingSeconds = !isUnlimited && maxAllowedSeconds < Infinity ? Math.max(0, maxAllowedSeconds - elapsed) : Infinity;

  const unread = showChat ? 0 : Math.max(0, messages.length - lastSeenCount);
  useEffect(() => {
    if (showChat) setLastSeenCount(messages.length);
  }, [showChat, messages.length]);

  useEffect(() => {
    if (partnerConnected) {
      stopAllCallLoops();
      playPartnerJoinedSound();
      notifyHaptic('success');
    }
  }, [partnerConnected]);

  if (connectionTimeout) {
    return (
      <div className="timeout-screen scale-in">
        <span className="chat-glyph"><AlertCircle size={30} /></span>
        <div className="timeout-info">
          <h2>{t('call.timeoutTitle')}</h2>
          <p>{t('call.timeoutDesc')}</p>
        </div>
        <div className="timeout-actions">
          <button className="btn-primary" onClick={handleRetryConnection}>{t('common.tryAgain')}</button>
          <button className="btn-secondary" onClick={handleGoHome}>{t('common.goHome')}</button>
        </div>
      </div>
    );
  }

  const partnerLevel = session?.partnerLevel || user?.level || 3;
  const partnerLevelCode = t(`level.${partnerLevel}`);
  const partnerGenderLabel = (session as any)?.partnerGender
    ? (session as any).partnerGender === 'female'
      ? t('gender.female')
      : t('gender.male')
    : null;

  const sharedVideoTopic =
    speakingTopicId ? findTopic(speakingPart || 1, speakingTopicId) : null;

  return (
    <div className="call-screen">

      {/* LiveKit room for real human calls */}
      {isCallActive && livekitToken && livekitUrl && (
        <LiveKitRoom
          {...({
            token: livekitToken,
            serverUrl: livekitUrl,
            connect: true,
            audio: true,
            video: false,
            options: {
              adaptiveStream: true,
              dynacast: true,
              publishDefaults: {
                dtx: false,
                red: true,
                audioPreset: AudioPresets.speech,
              },
              audioCaptureDefaults: {
                autoGainControl: true,
                echoCancellation: true,
                noiseSuppression: true,
              },
            },
            onConnected: () => {
              setLiveKitError(null);
              setIsReconnecting(false);
            },
            onDisconnected: () => {
              setIsReconnecting(false);
              setCallActive(false);
              if (!endingRef.current) {
                setLiveKitError(t('call.err.network'));
              }
            },
            onReconnecting: () => setIsReconnecting(true),
            onReconnected: () => {
              setIsReconnecting(false);
            },
            onError: (err: Error) => {
              console.error('LiveKit error:', err);
              setLiveKitError(err?.message || t('call.err.generic'));
            },
            style: { position: 'absolute', inset: 0, zIndex: 0 }
          } as any)}
        >
          <RoomAudioRenderer />
          <AudioUnlocker />
          <MediaController
            micOn={micOn}
            camOn={camOn}
            facingMode={facingMode}
            onCamError={handleCamError}
            onFacingFallback={handleFacingFallback}
          />
          <ConnectionWatcher onPartnerLeft={handlePartnerLeft} />
          <SpeakingWatcher onChange={handleSpeaking} />
          {camOn && (
            <VideoGrid
              session={session}
              partnerLevelCode={partnerLevelCode}
              partnerGenderLabel={partnerGenderLabel}
              facingMode={facingMode}
              onHasVideoChange={setHasVideoTrack}
            />
          )}
        </LiveKitRoom>
      )}

      {/* Reconnecting banner */}
      {isReconnecting && (
        <div className="reconnecting-banner fade-down">
          <span>{t('call.reconnecting')}</span>
        </div>
      )}

      {/* Gradient bg */}

      {/* LiveKit error banner */}
      {liveKitError && (
        <div className="call-error-banner">
          <span><AlertTriangle size={16} /> {friendlyError(liveKitError, t)}</span>
          <button type="button" className="btn-icon" onClick={() => setLiveKitError(null)} aria-label={"Close"}><X size={16} /></button>
        </div>
      )}

      {/* Limit countdown warning when <= 60s remain */}
      {remainingSeconds <= 60 && remainingSeconds > 0 && (
        <div className="call-limit-banner fade-down">
          <Clock size={16} />
          <span>{remainingSeconds}s remaining before {dailyLimit}m limit</span>
        </div>
      )}

      {/* ── Top bar (design-reference/4._voice_call & 4a._video_call): timer pill + (camera switch) + report flag ── */}
      {((camOn && hasVideoTrack) || !speakingDetail) && (
        <div className="flex items-center justify-between gap-2 px-3 pt-[calc(10px+var(--safe-top))] pb-2 z-10 shrink-0">
          <span
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold tabular-nums ${
              partnerConnected ? 'bg-success-soft text-success' : 'bg-surface-2 text-content-secondary'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${partnerConnected ? 'bg-success' : 'bg-warning'}`}
              aria-hidden="true"
            />
            <span className="num">{partnerConnected ? fmt(elapsed) : t('call.waiting')}</span>
          </span>

          <div className="flex items-center gap-2">
            {camOn && (
              <button
                type="button"
                onClick={() => {
                  tapHaptic('light');
                  setFacingMode((m) => (m === 'user' ? 'environment' : 'user'));
                }}
                className="btn-icon bg-surface border border-border text-content-secondary"
                aria-label={'Switch camera'}
              >
                <SwitchCamera size={20} aria-hidden="true" />
              </button>
            )}
            {session?.id && (
              <button
                type="button"
                onClick={() => {
                  tapHaptic('light');
                  setReportOpen(true);
                }}
                className="btn-icon bg-surface border border-border text-content-secondary"
                aria-label={"Report or block partner"}
              >
                <Flag size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Video mode floating banner when partner shares a topic */}
      {camOn && hasVideoTrack && partnerSharedPending && sharedVideoTopic && (
        <div className="px-3 pr-[118px] pb-2 z-20 shrink-0">
          <button
            type="button"
            onClick={() => {
              tapHaptic('light');
              clearPartnerSharedPending();
              setSharedSheetOpen(true);
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface/95 border border-primary text-primary text-sm font-bold flex items-center justify-between gap-2 shadow-lg"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Bell size={16} className="shrink-0" aria-hidden="true" />
              <span className="truncate">
                {`${session?.partnerName || 'Partner'} shared: ${sharedVideoTopic.title}`}
              </span>
            </span>
            <span className="inline-flex items-center gap-0.5 shrink-0 text-xs font-bold">
              {'Open'}
              <ChevronRight size={15} aria-hidden="true" />
            </span>
          </button>
        </div>
      )}

      {/* ── Middle: partner header + random question + IELTS part cards ── */}
      {(!camOn || !hasVideoTrack) && (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-3 pb-[calc(116px+var(--safe-bottom))] z-10">
          {!partnerConnected && (
            <div className="call-waiting-note mb-3">
              <span className="call-waiting-spinner" />
              <span>{t('call.waiting')}</span>
            </div>
          )}

          {/* Inside a topic list the questions get the whole screen; on the
              first view the partner sits on top, as in the mockup. */}
          {!speakingDetail && (
            <div className="max-w-md mx-auto pt-2 pb-5 flex flex-col items-center text-center gap-3">
              <div className={`call-presence${partnerSpeaking ? ' call-presence--speaking' : ''}`}>
                <Avatar
                  name={session?.partnerName}
                  avatarUrl={session?.partnerAvatarUrl}
                  size={88}
                  isPremium={Boolean(session?.partnerIsPremium)}
                />
              </div>

              <div className="flex flex-col items-center gap-1.5 w-full min-w-0 px-2">
                <h2
                  className="text-xl sm:text-2xl font-bold text-content leading-tight max-w-full truncate"
                  title={session?.partnerName || t('se.partner')}
                >
                  {session?.partnerName || t('se.partner')}
                </h2>
                <div className="flex items-center justify-center flex-wrap gap-1.5">
                  <span
                    className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent-cyan text-xs font-bold"
                    title={t(`levelName.${partnerLevel}`)}
                  >
                    {`${t(`level.${partnerLevel}`)} · ${t(`levelName.${partnerLevel}`)}`}
                  </span>
                  {(session as any)?.partnerGender && (
                    <span className="px-2.5 py-0.5 rounded-full bg-surface-2 text-content-secondary text-xs font-semibold">
                      {(session as any).partnerGender === 'female' ? t('gender.female') : t('gender.male')}
                    </span>
                  )}
                </div>
                {(session as any)?.partnerBio && (
                  <p className="text-xs text-content-secondary max-w-[300px] line-clamp-2 text-pretty">
                    <span className="font-semibold text-content-tertiary">{'Goal: '}</span>
                    {(session as any).partnerBio}
                  </p>
                )}
              </div>

              {/* Compact stats strip: 👍 · 👎 · minutes · streak (design-reference/4._voice_call) */}
              <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-surface border border-border text-sm font-semibold tabular-nums">
                <span className="inline-flex items-center gap-1 text-success">
                  <ThumbsUp size={14} aria-hidden="true" />
                  {(session as any)?.partnerStats?.goodCount || 0}
                </span>
                <span className="inline-flex items-center gap-1 text-content-secondary">
                  <ThumbsDown size={14} aria-hidden="true" />
                  {(session as any)?.partnerStats?.badCount || 0}
                </span>
                <span className="text-content-tertiary" aria-hidden="true">·</span>
                <span className="text-accent-cyan">
                  {Number((session as any)?.partnerStats?.minutes ?? Math.round(Number((session as any)?.partnerStats?.hours || 0) * 60))}{'m'}
                </span>
                <span className="text-content-tertiary" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-vip">
                  <Flame size={14} aria-hidden="true" />
                  {(session as any)?.partnerStats?.streak || 0}{'d'}
                </span>
              </div>
            </div>
          )}

          <SpeakingQuestions
            onDetailChange={setSpeakingDetail}
            closeDetailTick={closeDetailTick}
            partnerName={session?.partnerName || undefined}
            elapsedText={fmt(elapsed)}
            partnerConnected={partnerConnected}
          />
        </div>
      )}

      <CallControls
        micOn={micOn}
        camOn={camOn}
        speaking={youSpeaking && micOn}
        onToggleMic={() => setMicOn((v) => !v)}
        onToggleCam={() => setCamOn((v) => !v)}
        onEnd={() => setShowEnd(true)}
        onOpenChat={() => setShowChat(true)}
        unread={unread}
        hidden={(!camOn || !hasVideoTrack) && speakingDetail}
        elapsedText={fmt(elapsed)}
        partnerConnected={partnerConnected}
      />

      {showChat && (
        <ChatOverlay
          messages={messages}
          isPartnerTyping={isPartnerTyping}
          sessionId={session?.id}
          onClose={() => setShowChat(false)}
          sendMessage={sendMessage}
          sendTyping={sendTyping}
        />
      )}

      {reportOpen && session?.id && (
        <ReportSheet
          sessionId={session.id}
          partnerName={session?.partnerName || t('se.partner')}
          onClose={() => setReportOpen(false)}
          onDone={() => {
            // design-reference/4f: reporting or blocking ends this call.
            setReportOpen(false);
            handleEnd();
          }}
        />
      )}

      {showEnd && (
        <EndSessionSheet
          onConfirm={handleEnd}
          onCancel={() => setShowEnd(false)}
          isEnding={ending}
        />
      )}

      {/* Shared topic sheet for video mode */}
      <Modal
        isOpen={sharedSheetOpen && Boolean(sharedVideoTopic)}
        onClose={() => setSharedSheetOpen(false)}
        label={sharedVideoTopic?.title || 'Shared topic'}
        variant="sheet"
        className="gap-3"
      >
        {sharedVideoTopic && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-accent-cyan">
                  {`Part ${speakingPart || 1} · Shared by ${session?.partnerName || 'Partner'}`}
                </span>
                <h3 className="text-lg font-bold text-content truncate">{sharedVideoTopic.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSharedSheetOpen(false)}
                className="w-10 h-10 rounded-full bg-surface-2 border border-border flex items-center justify-center text-content-secondary shrink-0"
                aria-label={'Close'}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {speakingPart === 2 ? (
              <div className="flex flex-col gap-2 rounded-xl bg-surface-2 border border-border p-3.5">
                <p className="text-sm text-content leading-relaxed">{sharedVideoTopic.cue}</p>
                {Array.isArray(sharedVideoTopic.bullets) && sharedVideoTopic.bullets.length > 0 && (
                  <ul className="flex flex-col gap-1 text-sm text-content-secondary pt-1">
                    {sharedVideoTopic.bullets.map((b: string, i: number) => (
                      <li key={i}>{`• ${b}`}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {(sharedVideoTopic.questions || []).map((qs: string, idx: number) => (
                  <div
                    key={idx}
                    className={`px-3 py-2 rounded-lg text-sm leading-snug ${
                      speakingQuestionIndex === idx
                        ? 'bg-primary-subtle border border-primary/40 text-content font-semibold'
                        : 'bg-surface-2 text-content-secondary'
                    }`}
                  >
                    {`${idx + 1}. ${qs}`}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Modal>

      <style>{`
        .call-screen {
          position: relative;
          flex: 1 1 0%; min-height: 0; width: 100%;
          background: var(--bg);
          color: var(--text-primary);
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        /* Avatar halqasi (design-reference/4._voice_call): yashildan indigoga gradient
           chegara, gapirayotganda ustidan yashil puls. */
        .call-presence {
          position: relative;
          flex-shrink: 0;
          border-radius: 50%;
          padding: 4px;
          background: linear-gradient(135deg, var(--success), var(--brand));
        }
        .call-presence::after {
          content: '';
          position: absolute; inset: -3px;
          border-radius: 50%;
          border: 2px solid transparent;
          transition: border-color 0.18s ease;
          pointer-events: none;
        }
        .call-presence--speaking::after {
          border-color: var(--success);
          animation: speakPulse 1.3s ease-out infinite;
        }
        @keyframes speakPulse {
          0%   { box-shadow: 0 0 0 0 var(--success-bg); }
          100% { box-shadow: 0 0 0 9px transparent; }
        }

        .call-waiting-note {
          display: flex; align-items: center; justify-content: center; gap: var(--space-2);
          margin: var(--space-0-5) var(--space-4) var(--space-1-5);
          padding: var(--space-2) var(--space-3);
          background: var(--vip-bg);
          border: 1px solid var(--vip-border);
          border-radius: var(--radius-md);
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--vip-text);
        }
        .call-waiting-spinner {
          width: 13px; height: 13px; border-radius: 50%;
          border: 2px solid var(--vip-border);
          border-top-color: var(--vip-text);
          animation: spin 0.8s linear infinite;
        }

        .call-error-banner {
          position: absolute; top: calc(var(--safe-top) + 68px); left: var(--space-3); right: var(--space-3);
          display: flex; align-items: center; justify-content: space-between;
          background: var(--danger);
          border-radius: var(--radius-md); padding: var(--space-3) var(--space-4);
          font-size: var(--text-sm); font-weight: var(--weight-semi); color: var(--on-brand);
          z-index: 30; gap: var(--space-3);
          box-shadow: var(--shadow-md);
        }
        .call-error-banner button {
          color: var(--on-brand); opacity: 0.8;
          flex-shrink: 0;
        }

        .call-limit-banner {
          position: absolute; top: calc(68px + var(--safe-top)); left: 16px; right: 16px;
          display: flex; align-items: center; justify-content: center; gap: var(--space-2);
          background: var(--surface);
          border: 1px solid var(--vip-border);
          border-radius: var(--radius-md); padding: var(--space-2) var(--space-4);
          font-size: var(--text-sm); font-weight: var(--weight-bold); color: var(--vip-text);
          font-variant-numeric: tabular-nums;
          z-index: 28; box-shadow: var(--shadow-md);
        }

        .video-grid {
          position: absolute; inset: 0;
          background: var(--bg); z-index: 1;
        }
        .video-main {
          position: absolute; inset: 0;
          display: flex; align-items: center; justify-content: center;
          background: var(--surface);
        }
        .video-main video { width: 100%; height: 100%; object-fit: cover; }
        .video-scrim {
          position: absolute; left: 0; right: 0; bottom: 0; height: 140px;
          background: linear-gradient(to top, rgba(0,0,0,0.55) 0%, transparent 100%);
          z-index: 1; pointer-events: none;
        }
        .video-main--speaking::after {
          content: '';
          position: absolute; inset: 0;
          border: 3px solid var(--success);
          box-shadow: inset 0 0 24px var(--success-bg);
          z-index: 3; pointer-events: none;
          animation: videoSpeak 1.4s ease-in-out infinite;
        }
        @keyframes videoSpeak {
          0%, 100% { opacity: 0.65; }
          50% { opacity: 1; }
        }
        .video-pip {
          position: absolute; top: calc(var(--safe-top) + 64px); right: 14px;
          width: 96px; height: 136px;
          border-radius: var(--radius-lg); overflow: hidden;
          background: var(--surface-2);
          border: 2px solid var(--border-strong);
          box-shadow: var(--shadow-lg);
          cursor: pointer; z-index: 15;
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.15s, border-color 0.18s, box-shadow 0.18s;
        }
        .video-pip:active { transform: scale(0.95); }
        .video-pip--speaking {
          border-color: var(--success);
          box-shadow: var(--shadow-lg), 0 0 0 2px var(--success-bg);
        }
        .video-pip video { width: 100%; height: 100%; object-fit: cover; }
        .video-pip__swap {
          position: absolute; top: 7px; right: 7px;
          width: 24px; height: 24px;
          display: flex; align-items: center; justify-content: center;
          background: var(--overlay); color: var(--on-brand);
          border-radius: 50%;
          border: 1px solid var(--border-strong);
          pointer-events: none;
        }
        .video-avatar {
          width: 100%; height: 100%;
          display: flex; align-items: center; justify-content: center;
          background: radial-gradient(circle at 50% 38%, var(--surface-3) 0%, var(--surface) 75%);
        }
        .video-avatar span { font-size: 52px; font-weight: var(--weight-bold); color: var(--text-secondary); }
        .video-avatar--pip span { font-size: var(--text-2xl); }
        .video-label {
          position: absolute; bottom: 10px; left: 12px;
          display: inline-flex; align-items: center; gap: var(--space-1-5);
          font-size: var(--text-sm); font-weight: var(--weight-semi);
          color: var(--on-brand); background: var(--overlay);
          padding: var(--space-1) var(--space-3); border-radius: var(--radius-lg);
          z-index: 4; pointer-events: none;
        }
        .video-bottom-bar {
          position: absolute; left: 0; right: 0;
          bottom: calc(108px + var(--safe-bottom));
          padding: 0 var(--space-4);
          display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-2);
          z-index: 4; pointer-events: none;
        }
        .video-label__dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: var(--success); flex-shrink: 0;
          box-shadow: 0 0 6px var(--success);
        }
        .video-label--pip {
          font-size: var(--text-xs); bottom: 6px; left: 6px;
          padding: var(--space-0-5) var(--space-1-5);
        }

        .timeout-screen {
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          gap: var(--space-5); padding: calc(var(--space-6) + var(--safe-top)) var(--space-5) calc(var(--space-6) + var(--safe-bottom));
          flex: 1; height: 100%; overflow-y: auto; background: var(--bg); text-align: center;
        }
        .timeout-info { display: flex; flex-direction: column; gap: var(--space-2); }
        .timeout-info h2 { font-size: var(--text-lg); font-weight: var(--weight-bold); color: var(--text-primary); }
        .timeout-info p { font-size: var(--text-base); color: var(--text-secondary); line-height: 1.6; }
        .timeout-actions {
          display: flex; flex-direction: column; gap: var(--space-2); width: 100%; max-width: 260px;
        }
      `}</style>
    </div>
  );
}
