import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useParticipants,
  useRoomContext,
  useSpeakingParticipants,
} from '@livekit/components-react';
import { AudioPresets, RoomEvent } from 'livekit-client';
import {
  Crown,
  Mic,
  MicOff,
  Share2,
  ShieldCheck,
  Users,
  Volume2,
  ChevronRight,
  Flag,
  UserX,
  Lightbulb,
  Plus,
} from 'lucide-react';
import useAppStore from '../store/useAppStore';
import { useSocket } from '../hooks/useSocket';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import {
  getMe,
  kickGroupParticipant,
  leaveGroupRoom,
  muteGroupParticipant,
  reportGroupParticipant,
} from '../api/endpoints';
import { GroupRoomParticipant } from '../types';
import { PART1, findTopic } from '../constants/speakingTopics';
import { tapHaptic, notifyHaptic, selectionHaptic } from '../utils/haptics';
import { playCallEndSound } from '../utils/audio';
import Avatar from '../components/Avatar';
import CallControls from '../components/CallControls';
import ChatOverlay from '../components/ChatOverlay';
import EndSessionSheet from '../components/EndSessionSheet';

const LEVEL_CODE: Record<number, string> = { 1: 'A1', 2: 'A2', 3: 'B1', 4: 'B2', 5: 'C1', 6: 'C2' };
const REPORT_REASONS = [
  { key: 'inappropriate', label: 'Inappropriate behavior' },
  { key: 'harassment', label: 'Harassment or rude speech' },
  { key: 'spam', label: 'Spam or advertising' },
  { key: 'other', label: 'Other issue' },
];

function fmt(s: number): string {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function GroupAudioUnlocker() {
  const room = useRoomContext();
  const [canPlay, setCanPlay] = useState(room?.canPlaybackAudio ?? true);

  useEffect(() => {
    if (!room) return;
    setCanPlay(room.canPlaybackAudio);
    const onAudioStatus = () => setCanPlay(room.canPlaybackAudio);
    const tryUnlock = () => {
      room.startAudio().then(() => setCanPlay(true)).catch(() => {});
    };
    tryUnlock();
    room.on(RoomEvent.AudioPlaybackStatusChanged, onAudioStatus);
    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('touchstart', tryUnlock, { passive: true });
    return () => {
      room.off(RoomEvent.AudioPlaybackStatusChanged, onAudioStatus);
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('touchstart', tryUnlock);
    };
  }, [room]);

  if (canPlay) return null;

  return (
    <button
      type="button"
      onClick={() => room?.startAudio().then(() => setCanPlay(true)).catch(() => {})}
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-amber-500 to-amber-600 text-black px-4 py-2 rounded-full font-bold text-xs shadow-2xl animate-bounce flex items-center gap-1.5"
    >
      <Volume2 size={14} />
      <span>Tap to enable room audio</span>
    </button>
  );
}

function GroupMediaController({
  micOn,
  onMicDenied,
}: {
  micOn: boolean;
  onMicDenied: () => void;
}) {
  const room = useRoomContext();
  const hasEnabledOnce = useRef(false);

  useEffect(() => {
    if (!room || room.state !== 'connected' || !room.localParticipant) return;
    // Never request mic permission on initial mount because every user joins muted.
    if (!micOn && !hasEnabledOnce.current) return;
    hasEnabledOnce.current = true;
    room.localParticipant.setMicrophoneEnabled(micOn).catch((err: any) => {
      console.warn('Group mic toggle failed:', err?.message);
      if (micOn) {
        onMicDenied();
      }
    });
  }, [micOn, room, onMicDenied]);

  return null;
}

function LiveKitStateBridge({
  onSpeakersChange,
  onMicStatesChange,
}: {
  onSpeakersChange: (ids: Set<string>) => void;
  onMicStatesChange: (micMap: Record<string, boolean>) => void;
}) {
  const speaking = useSpeakingParticipants();
  const lkParticipants = useParticipants();

  useEffect(() => {
    onSpeakersChange(new Set(speaking.map((p) => p.identity)));
  }, [speaking, onSpeakersChange]);

  useEffect(() => {
    const map: Record<string, boolean> = {};
    for (const p of lkParticipants) {
      map[p.identity] = p.isMicrophoneEnabled;
    }
    onMicStatesChange(map);
  }, [lkParticipants, onMicStatesChange]);

  return null;
}

export default function GroupRoom() {
  const {
    user,
    groupRoom,
    groupParticipants,
    groupMessages,
    groupLivekitToken,
    groupLivekitUrl,
    groupNotice,
    setGroupNotice,
    clearGroupRoom,
    setStats,
    setUser,
    setRecentSessions,
    setMicErrorModal,
    navigate,
  } = useAppStore();

  const { joinGroupSocket, leaveGroupSocket, sendGroupMessage, changeGroupTopic } = useSocket();

  const [micOn, setMicOn] = useState(false); // Default muted on join
  const [speakingIds, setSpeakingIds] = useState<Set<string>>(new Set());
  const [lkMicMap, setLkMicMap] = useState<Record<string, boolean>>({});
  const [showChat, setShowChat] = useState(false);
  const [lastSeenCount, setLastSeenCount] = useState(0);
  const [showLeaveSheet, setShowLeaveSheet] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [selectedParticipant, setSelectedParticipant] = useState<GroupRoomParticipant | null>(null);
  const [reportingUser, setReportingUser] = useState<GroupRoomParticipant | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const myId = String(user?.id || '');
  const isHost = Boolean(groupRoom?.hostId && groupRoom.hostId === myId);
  const meParticipant = groupParticipants.find((p) => p.userId === myId);

  // Sync socket room membership
  useEffect(() => {
    if (!groupRoom?.id) {
      navigate('group_rooms');
      return;
    }
    joinGroupSocket(groupRoom.id);
    return () => {
      leaveGroupSocket(groupRoom.id);
    };
  }, [groupRoom?.id, joinGroupSocket, leaveGroupSocket, navigate]);

  // If host muted us, force local mic off immediately
  useEffect(() => {
    if (meParticipant?.isMutedByHost && micOn) {
      setMicOn(false);
    }
  }, [meParticipant?.isMutedByHost, micOn]);

  // Active speaking timer (counts only once 2+ people are in the room / activeStartedAt is set)
  useEffect(() => {
    if (!groupRoom?.activeStartedAt) {
      setElapsed(0);
      return;
    }
    const update = () => {
      const start = new Date(groupRoom.activeStartedAt!).getTime();
      setElapsed(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [groupRoom?.activeStartedAt]);

  useEffect(() => {
    if (showChat) setLastSeenCount(groupMessages.length);
  }, [showChat, groupMessages.length]);

  const handleLeave = useCallback(async () => {
    if (leaving) return;
    setLeaving(true);
    const roomId = groupRoom?.id;
    try {
      if (roomId) {
        await leaveGroupRoom(roomId);
        leaveGroupSocket(roomId);
      }
      const me = await getMe().catch(() => null);
      if (me?.user) setUser(me.user);
      if (me?.stats) setStats(me.stats);
      if (me?.recentSessions) setRecentSessions(me.recentSessions);
    } catch {
    } finally {
      clearGroupRoom();
      setLeaving(false);
      navigate('group_rooms');
    }
  }, [
    leaving,
    groupRoom?.id,
    leaveGroupSocket,
    clearGroupRoom,
    navigate,
    setUser,
    setStats,
    setRecentSessions,
  ]);

  useTelegramBackButton(() => {
    if (reportingUser) {
      setReportingUser(null);
    } else if (selectedParticipant) {
      setSelectedParticipant(null);
    } else if (showChat) {
      setShowChat(false);
    } else {
      setShowLeaveSheet(true);
    }
  });

  const handleMicDenied = useCallback(() => {
    setMicOn(false);
    setMicErrorModal({
      isOpen: true,
      errorMsg: 'Microphone permission is needed to speak in the room.',
    });
  }, [setMicErrorModal]);

  const handleToggleMic = useCallback(() => {
    if (!micOn && meParticipant?.isMutedByHost) {
      setGroupNotice('The host muted your microphone. Wait for the host or chat below.');
      return;
    }
    setMicOn((v) => !v);
  }, [micOn, meParticipant?.isMutedByHost, setGroupNotice]);

  // Topic prompt derived from existing SpeakingQuestions data
  const currentTopic = useMemo(() => {
    const part = groupRoom?.currentPart || 1;
    const tId = groupRoom?.currentTopicId || PART1[0]?.id;
    return findTopic(part, tId) || PART1[0];
  }, [groupRoom?.currentPart, groupRoom?.currentTopicId]);

  const currentQuestionText = useMemo(() => {
    const idx = groupRoom?.currentQuestionIndex || 0;
    if ('questions' in currentTopic && Array.isArray(currentTopic.questions) && currentTopic.questions.length > 0) {
      return currentTopic.questions[idx % currentTopic.questions.length];
    }
    if ('cue' in currentTopic) return currentTopic.cue;
    return 'Introduce yourself and share what you are learning today!';
  }, [currentTopic, groupRoom?.currentQuestionIndex]);

  function handleNextQuestion() {
    if (!groupRoom?.id) return;
    tapHaptic('light');
    const qsLen = 'questions' in currentTopic ? currentTopic.questions.length : 1;
    const nextIdx = (groupRoom.currentQuestionIndex || 0) + 1;
    if (nextIdx < qsLen) {
      changeGroupTopic(groupRoom.id, currentTopic.id, groupRoom.currentPart || 1, nextIdx);
      useAppStore.getState().updateGroupRoomState(
        { ...groupRoom, currentQuestionIndex: nextIdx },
        groupParticipants
      );
    } else {
      const curPos = PART1.findIndex((p) => p.id === currentTopic.id);
      const nextTopic = PART1[(curPos + 1) % PART1.length];
      changeGroupTopic(groupRoom.id, nextTopic.id, 1, 0);
      useAppStore.getState().updateGroupRoomState(
        { ...groupRoom, currentPart: 1, currentTopicId: nextTopic.id, currentQuestionIndex: 0 },
        groupParticipants
      );
    }
  }

  function handleShareRoom() {
    tapHaptic('medium');
    const link = groupRoom?.shareLink;
    if (link) {
      const text = `Join my English speaking room "${groupRoom?.title}" on Tiloch! 🎙`;
      const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
      const wa = (window as any).Telegram?.WebApp;
      if (wa?.openTelegramLink) wa.openTelegramLink(shareUrl);
      else window.open(shareUrl, '_blank');
    } else if (groupRoom?.code) {
      try {
        navigator.clipboard?.writeText(groupRoom.code).catch(() => {});
      } catch {}
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  }

  async function handleHostMute(target: GroupRoomParticipant, mute: boolean) {
    if (!groupRoom?.id || actionBusy) return;
    setActionBusy(true);
    try {
      await muteGroupParticipant(groupRoom.id, target.userId, mute);
      notifyHaptic('success');
      setSelectedParticipant(null);
    } catch {
    } finally {
      setActionBusy(false);
    }
  }

  async function handleHostKick(target: GroupRoomParticipant) {
    if (!groupRoom?.id || actionBusy) return;
    setActionBusy(true);
    try {
      await kickGroupParticipant(groupRoom.id, target.userId);
      notifyHaptic('warning');
      setSelectedParticipant(null);
    } catch {
    } finally {
      setActionBusy(false);
    }
  }

  async function handleReportSubmit(reason: string) {
    if (!groupRoom?.id || !reportingUser || actionBusy) return;
    setActionBusy(true);
    try {
      await reportGroupParticipant(groupRoom.id, reportingUser.userId, reason);
      notifyHaptic('success');
      setGroupNotice(`Reported ${reportingUser.displayName}. Thank you for keeping Tiloch safe.`);
      setReportingUser(null);
      setSelectedParticipant(null);
    } catch {
      setReportingUser(null);
    } finally {
      setActionBusy(false);
    }
  }

  if (!groupRoom || !groupLivekitToken || !groupLivekitUrl) {
    return null;
  }

  const unread = showChat ? 0 : Math.max(0, groupMessages.length - lastSeenCount);
  const emptySeats = Math.max(0, (groupRoom.maxParticipants || 5) - groupParticipants.length);
  const isWaitingAlone = groupParticipants.length <= 1;

  return (
    <div className="relative flex flex-col h-full w-full bg-[var(--bg)] text-[var(--text-primary)] overflow-hidden">
      {/* LiveKit Audio Engine */}
      <LiveKitRoom
        {...({
          token: groupLivekitToken,
          serverUrl: groupLivekitUrl,
          connect: true,
          audio: false,
          video: false,
          options: {
            adaptiveStream: false,
            dynacast: false,
            publishDefaults: {
              dtx: true,
              red: true,
              audioPreset: AudioPresets.speech,
            },
            audioCaptureDefaults: {
              autoGainControl: true,
              echoCancellation: true,
              noiseSuppression: true,
            },
          },
          onConnected: (r: any) => {
            setIsReconnecting(false);
            r?.startAudio?.().catch?.(() => {});
          },
          onReconnecting: () => setIsReconnecting(true),
          onReconnected: (r: any) => {
            setIsReconnecting(false);
            r?.startAudio?.().catch?.(() => {});
          },
          style: { position: 'absolute', width: 0, height: 0, overflow: 'hidden' },
        } as any)}
      >
        <RoomAudioRenderer />
        <GroupAudioUnlocker />
        <GroupMediaController micOn={micOn} onMicDenied={handleMicDenied} />
        <LiveKitStateBridge
          onSpeakersChange={setSpeakingIds}
          onMicStatesChange={setLkMicMap}
        />
      </LiveKitRoom>

      {/* Ambient Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 45% at 50% -10%, rgba(124,58,237,0.18) 0%, transparent 65%), radial-gradient(ellipse 60% 40% at 85% 110%, rgba(0,178,254,0.12) 0%, transparent 60%)',
        }}
      />

      {/* Top Header */}
      <div className="relative z-10 px-4 pt-[calc(14px+env(safe-area-inset-top,0px))] pb-3 border-b border-[var(--border)] bg-[var(--chrome-bg)] backdrop-blur-md shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {groupRoom.womenOnly && <ShieldCheck size={14} className="text-pink-400 shrink-0" />}
              <h1 className="text-sm font-extrabold truncate">{groupRoom.title}</h1>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--text-secondary)]">
              <span className="flex items-center gap-1">
                <Users size={11} className="text-[#38BDF8]" />
                {groupParticipants.length}/{groupRoom.maxParticipants}
              </span>
              <span>•</span>
              <span className={groupRoom.activeStartedAt ? 'text-emerald-400 font-bold' : ''}>
                {groupRoom.activeStartedAt ? fmt(elapsed) : 'Waiting for others'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShareRoom}
            className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold flex items-center gap-1.5 active:scale-95 shrink-0"
          >
            <Share2 size={13} className="text-[#38BDF8]" />
            <span>{copiedShare ? 'Copied!' : 'Invite'}</span>
          </button>
        </div>

        {isReconnecting && (
          <div className="mt-2 py-1 px-3 rounded-lg bg-amber-500/20 text-amber-300 text-[11px] font-bold text-center">
            Reconnecting audio…
          </div>
        )}

        {groupNotice && (
          <div className="mt-2 py-1.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-200 flex items-center justify-between gap-2">
            <span>{groupNotice}</span>
            <button type="button" onClick={() => setGroupNotice(null)} className="font-bold underline">
              OK
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 overflow-y-auto p-4 space-y-4 pb-[calc(115px+env(safe-area-inset-bottom,0px))]">
        {/* Synced Speaking Question Card */}
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-3.5 shadow-md space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
              <Lightbulb size={13} />
              <span>Topic: {currentTopic.title}</span>
            </div>
            {isHost && (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold flex items-center gap-1 active:scale-95"
              >
                <span>Next</span>
                <ChevronRight size={12} />
              </button>
            )}
          </div>
          <p className="text-sm font-bold leading-snug text-[var(--text-primary)]">
            {currentQuestionText}
          </p>
        </div>

        {/* Waiting Alone Hint */}
        {isWaitingAlone && (
          <div className="rounded-2xl bg-[#00B2FE]/10 border border-[#00B2FE]/30 p-3 flex items-center justify-between gap-3">
            <div className="text-xs text-[var(--text-secondary)] leading-snug">
              <span className="font-bold text-[var(--text-primary)] block">Waiting for speakers…</span>
              Your daily minutes don’t count until a 2nd person joins.
            </div>
            <button
              type="button"
              onClick={handleShareRoom}
              className="px-3 py-2 rounded-xl bg-[#00B2FE] text-black text-xs font-extrabold shrink-0 active:scale-95"
            >
              Invite
            </button>
          </div>
        )}

        {/* Participants Grid */}
        <div className="grid grid-cols-2 gap-3">
          {groupParticipants.map((p) => {
            const isMe = p.userId === myId;
            const isParticipantHost = p.userId === groupRoom.hostId;
            const pMicOn = isMe ? micOn : Boolean(lkMicMap[p.userId]) && !p.isMutedByHost;
            const isSpeaking = speakingIds.has(p.userId) && pMicOn;

            return (
              <button
                key={p.userId}
                type="button"
                onClick={() => {
                  if (!isMe) {
                    selectionHaptic();
                    setSelectedParticipant(p);
                  }
                }}
                className={`relative rounded-2xl p-3.5 flex flex-col items-center text-center gap-2 border transition-all ${
                  isSpeaking
                    ? 'bg-[#7C3AED]/20 border-[#00B2FE] shadow-[0_0_20px_rgba(0,178,254,0.25)]'
                    : 'bg-[var(--surface)] border-[var(--border)]'
                } ${!isMe ? 'active:scale-[0.98]' : 'cursor-default'}`}
              >
                {isParticipantHost && (
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    <Crown size={9} /> Host
                  </span>
                )}

                <span
                  className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center ${
                    pMicOn ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-[var(--text-secondary)]'
                  }`}
                >
                  {pMicOn ? <Mic size={12} /> : <MicOff size={12} />}
                </span>

                <div className="mt-2">
                  <Avatar name={p.displayName} avatarUrl={p.avatarUrl || undefined} size={54} isPremium={p.isPremium} />
                </div>

                <div className="w-full min-w-0">
                  <div className="text-xs font-extrabold truncate">
                    {p.displayName} {isMe ? '(You)' : ''}
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)] font-semibold">
                    {LEVEL_CODE[p.level] || 'A1'} • {p.isMutedByHost ? 'Muted by host' : pMicOn ? (isSpeaking ? 'Speaking…' : 'Mic on') : 'Muted'}
                  </div>
                </div>
              </button>
            );
          })}

          {Array.from({ length: emptySeats }).map((_, idx) => (
            <button
              key={`empty-${idx}`}
              type="button"
              onClick={handleShareRoom}
              className="rounded-2xl p-3.5 min-h-[126px] border border-dashed border-white/15 bg-white/[0.02] flex flex-col items-center justify-center gap-1.5 text-[var(--text-tertiary)] active:scale-[0.98]"
            >
              <div className="w-10 h-10 rounded-full border border-dashed border-white/20 flex items-center justify-center">
                <Plus size={16} />
              </div>
              <span className="text-[11px] font-semibold">Open seat</span>
            </button>
          ))}
        </div>

        {!micOn && (
          <p className="text-center text-[11px] text-[var(--text-secondary)]">
            Your microphone is muted. Tap the mic button below whenever you want to speak.
          </p>
        )}
      </div>

      {/* Bottom Controls */}
      <CallControls
        micOn={micOn}
        camOn={false}
        showCamera={false}
        speaking={speakingIds.has(myId) && micOn}
        onToggleMic={handleToggleMic}
        onToggleCam={() => {}}
        onEnd={() => setShowLeaveSheet(true)}
        onOpenChat={() => setShowChat(true)}
        unread={unread}
      />

      {showChat && (
        <ChatOverlay
          messages={groupMessages}
          sessionId={groupRoom.id}
          onClose={() => setShowChat(false)}
          sendMessage={(_, text) => sendGroupMessage(groupRoom.id, text)}
          sendTyping={() => {}}
        />
      )}

      {showLeaveSheet && (
        <EndSessionSheet
          onConfirm={() => {
            playCallEndSound();
            setShowLeaveSheet(false);
            handleLeave();
          }}
          onCancel={() => setShowLeaveSheet(false)}
          isEnding={leaving}
        />
      )}

      {/* Participant Moderation / Report Sheet */}
      {selectedParticipant && !reportingUser && (
        <div
          className="fixed inset-0 z-[240] flex items-end bg-black/65 backdrop-blur-sm"
          onClick={() => setSelectedParticipant(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] mx-auto rounded-t-3xl bg-[#120D28] border border-white/15 border-b-0 p-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] space-y-2.5"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-2" />
            <div className="flex items-center gap-3 pb-2">
              <Avatar
                name={selectedParticipant.displayName}
                avatarUrl={selectedParticipant.avatarUrl || undefined}
                size={42}
                isPremium={selectedParticipant.isPremium}
              />
              <div>
                <div className="text-sm font-extrabold">{selectedParticipant.displayName}</div>
                <div className="text-xs text-[var(--text-secondary)]">Level {LEVEL_CODE[selectedParticipant.level] || 'A1'}</div>
              </div>
            </div>

            {isHost && (
              <>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleHostMute(selectedParticipant, !selectedParticipant.isMutedByHost)}
                  className="w-full p-3.5 rounded-xl bg-white/5 border border-white/10 text-sm font-bold flex items-center gap-2.5"
                >
                  <MicOff size={16} className="text-amber-400" />
                  <span>{selectedParticipant.isMutedByHost ? 'Allow Mic Again' : 'Mute Participant'}</span>
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleHostKick(selectedParticipant)}
                  className="w-full p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-bold flex items-center gap-2.5"
                >
                  <UserX size={16} />
                  <span>Remove from Room</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setReportingUser(selectedParticipant)}
              className="w-full p-3.5 rounded-xl bg-white/5 border border-white/10 text-sm font-bold flex items-center gap-2.5 text-amber-300"
            >
              <Flag size={16} />
              <span>Report &amp; Block User</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedParticipant(null)}
              className="w-full py-2.5 text-xs font-bold text-[var(--text-secondary)]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Report Reason Sheet */}
      {reportingUser && (
        <div
          className="fixed inset-0 z-[250] flex items-end bg-black/70 backdrop-blur-sm"
          onClick={() => setReportingUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] mx-auto rounded-t-3xl bg-[#120D28] border border-white/15 border-b-0 p-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] space-y-2"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-2" />
            <h3 className="text-base font-extrabold">Report {reportingUser.displayName}</h3>
            <p className="text-xs text-[var(--text-secondary)] pb-1">
              Select a reason. We also block this user from joining your future rooms.
            </p>
            {REPORT_REASONS.map((r) => (
              <button
                key={r.key}
                type="button"
                disabled={actionBusy}
                onClick={() => handleReportSubmit(r.key)}
                className="w-full text-left p-3.5 rounded-xl bg-white/5 border border-white/10 text-sm font-semibold active:bg-white/10"
              >
                {r.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setReportingUser(null)}
              className="w-full py-2.5 text-xs font-bold text-[var(--text-secondary)]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
