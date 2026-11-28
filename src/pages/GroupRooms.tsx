import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Plus,
  Mic,
  ShieldCheck,
  Clock,
  Sparkles,
  Share2,
  Gift,
  RefreshCw,
} from 'lucide-react';
import useAppStore from '../store/useAppStore';
import { getGroupRooms, joinGroupRoom, joinGroupRoomByCode, getInvite } from '../api/endpoints';
import { GroupClubSchedule, GroupRoom } from '../types';
import { tapHaptic, selectionHaptic, notifyHaptic } from '../utils/haptics';
import { getDailyQuota } from '../lib/utils';
import Avatar from '../components/Avatar';
import CreateRoomModal, { QUICK_ROOM_TOPICS } from '../components/CreateRoomModal';

const LEVEL_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'beginner', label: 'A1–A2' },
  { key: 'intermediate', label: 'B1–B2' },
  { key: 'advanced', label: 'C1–C2' },
];

const BAND_LABEL: Record<string, string> = {
  all: 'All Levels',
  beginner: 'A1–A2',
  intermediate: 'B1–B2',
  advanced: 'C1–C2',
};

function formatMinutesWait(mins: number): string {
  if (mins <= 0) return 'Live now';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `in ${m}m`;
  return `in ${h}h ${m}m`;
}

export default function GroupRooms() {
  const {
    user,
    navigate,
    screenParams,
    groupRoomsVersion,
    groupNotice,
    setGroupNotice,
    setGroupRoomSession,
  } = useAppStore();

  const [rooms, setRooms] = useState<GroupRoom[]>([]);
  const [clubSchedule, setClubSchedule] = useState<GroupClubSchedule | null>(null);
  const [levelFilter, setLevelFilter] = useState('all');
  const [womenOnlyFilter, setWomenOnlyFilter] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [presetTopic, setPresetTopic] = useState<string | undefined>(undefined);
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { isUnlimited, availableMinutes, dailyLimit } = getDailyQuota(user);
  const isFemale = user?.gender === 'female';

  const loadRooms = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const res = await getGroupRooms(levelFilter);
      setRooms(Array.isArray(res?.rooms) ? res.rooms : []);
      if (res?.clubSchedule) setClubSchedule(res.clubSchedule);
      setErrorMsg('');
    } catch {
      setErrorMsg('Could not load rooms.');
    } finally {
      setLoading(false);
    }
  }, [levelFilter]);

  useEffect(() => {
    loadRooms(false);
  }, [loadRooms]);

  useEffect(() => {
    if (groupRoomsVersion > 0) {
      loadRooms(true);
    }
  }, [groupRoomsVersion, loadRooms]);

  // Handle deep-link room join (`?startapp=group_CODE`)
  useEffect(() => {
    const code = screenParams?.joinCode;
    if (!code) return;
    let alive = true;
    setJoiningId('deep-link');
    joinGroupRoomByCode(String(code))
      .then((res) => {
        if (!alive) return;
        notifyHaptic('success');
        setGroupRoomSession({
          room: res.room,
          participants: res.participants || [],
          messages: res.messages || [],
          livekitToken: res.livekitToken,
          livekitUrl: res.livekitUrl,
        });
        navigate('group_room', { roomId: res.room.id });
      })
      .catch((err) => {
        if (!alive) return;
        const errCode = err?.response?.data?.code;
        if (errCode === 'DAILY_LIMIT_REACHED') {
          setLimitModalOpen(true);
        } else {
          setGroupNotice(err?.response?.data?.error || 'That speaking room has already ended.');
        }
      })
      .finally(() => {
        if (alive) setJoiningId(null);
      });

    return () => {
      alive = false;
    };
  }, [screenParams?.joinCode, navigate, setGroupRoomSession, setGroupNotice]);

  async function handleJoin(room: GroupRoom) {
    if (joiningId) return;
    if (!isUnlimited && availableMinutes <= 0) {
      setLimitModalOpen(true);
      return;
    }
    tapHaptic('medium');
    setJoiningId(room.id);
    setErrorMsg('');
    try {
      const res = await joinGroupRoom(room.id);
      notifyHaptic('success');
      setGroupRoomSession({
        room: res.room,
        participants: res.participants || [],
        messages: res.messages || [],
        livekitToken: res.livekitToken,
        livekitUrl: res.livekitUrl,
      });
      navigate('group_room', { roomId: res.room.id });
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === 'DAILY_LIMIT_REACHED') {
        setLimitModalOpen(true);
      } else {
        setErrorMsg(err?.response?.data?.error || 'Could not join room.');
        loadRooms(true);
      }
    } finally {
      setJoiningId(null);
    }
  }

  function openCreateWithTopic(tId?: string) {
    if (!isUnlimited && availableMinutes <= 0) {
      setLimitModalOpen(true);
      return;
    }
    tapHaptic('light');
    setPresetTopic(tId);
    setCreateOpen(true);
  }

  async function handleShareBot() {
    tapHaptic('medium');
    try {
      const inv = await getInvite();
      const link = inv?.referralLink || '';
      if (!link) {
        navigate('invite', { from: 'group_rooms' });
        return;
      }
      const text = 'Join me in an English Group Speaking Room on Tiloch! 🎙🇬🇧';
      const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
      const wa = (window as any).Telegram?.WebApp;
      if (wa?.openTelegramLink) wa.openTelegramLink(shareUrl);
      else window.open(shareUrl, '_blank');
    } catch {
      navigate('invite', { from: 'group_rooms' });
    }
  }

  const displayedRooms = womenOnlyFilter ? rooms.filter((r) => r.womenOnly) : rooms;

  return (
    <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text-primary)] overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-[calc(14px+env(safe-area-inset-top,0px))] pb-3 border-b border-[var(--border)] bg-[var(--chrome-bg)] backdrop-blur-md shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-black tracking-tight flex items-center gap-2">
              <span>Speaking Rooms</span>
              {rooms.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {rooms.length} live
                </span>
              )}
            </h1>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Small audio tables (3–6 speakers) • Mic starts off
            </p>
          </div>

          <button
            type="button"
            onClick={() => openCreateWithTopic(undefined)}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#00B2FE] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-purple-900/30 active:scale-95 transition-transform shrink-0"
          >
            <Plus size={15} strokeWidth={2.8} />
            <span>Create</span>
          </button>
        </div>

        {/* Daily Speaking Club Anchor */}
        {clubSchedule && (
          <div className="mt-2.5 flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2">
              <Clock size={14} className={clubSchedule.isLiveWindow ? 'text-emerald-400' : 'text-[#38BDF8]'} />
              <span className="text-xs font-bold">
                Daily Speaking Club · {clubSchedule.timeLabel}
              </span>
            </div>
            <span
              className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                clubSchedule.isLiveWindow
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-[#00B2FE]/15 text-[#38BDF8]'
              }`}
            >
              {clubSchedule.isLiveWindow ? 'Live Now' : formatMinutesWait(clubSchedule.minutesUntilNext)}
            </span>
          </div>
        )}

        {/* Filters */}
        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {LEVEL_FILTERS.map((f) => {
            const active = levelFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  selectionHaptic();
                  setLevelFilter(f.key);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                  active
                    ? 'bg-[#7C3AED] text-white border-[#8B5CF6]'
                    : 'bg-white/5 text-[var(--text-secondary)] border-white/10'
                }`}
              >
                {f.label}
              </button>
            );
          })}
          {isFemale && (
            <button
              type="button"
              onClick={() => {
                selectionHaptic();
                setWomenOnlyFilter((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border flex items-center gap-1 transition-all ${
                womenOnlyFilter
                  ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
                  : 'bg-white/5 text-[var(--text-secondary)] border-white/10'
              }`}
            >
              <ShieldCheck size={12} />
              <span>Girls Only</span>
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-[calc(100px+env(safe-area-inset-bottom,0px))]">
        {groupNotice && (
          <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-2">
            <span>{groupNotice}</span>
            <button
              type="button"
              onClick={() => setGroupNotice(null)}
              className="text-[11px] font-bold underline shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => loadRooms(false)} className="font-bold flex items-center gap-1">
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-white/5 border border-white/10 animate-pulse" />
            ))}
          </div>
        ) : displayedRooms.length === 0 ? (
          <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-5 text-center space-y-4 shadow-lg">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#7C3AED]/25 to-[#00B2FE]/25 border border-[#7C3AED]/40 text-[#38BDF8] flex items-center justify-center mx-auto">
              <Mic size={26} />
            </div>

            <div className="space-y-1">
              <h2 className="text-base font-extrabold">No active rooms right now</h2>
              <p className="text-xs text-[var(--text-secondary)] max-w-[270px] mx-auto leading-relaxed">
                Pick a topic below to open a table in 10 seconds. Your daily minutes only start once someone joins you!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {QUICK_ROOM_TOPICS.slice(0, 4).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openCreateWithTopic(t.id)}
                  className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition-all active:scale-[0.98]"
                >
                  <div className="text-xs font-extrabold text-[var(--text-primary)]">{t.label}</div>
                  <div className="text-[10px] text-[#38BDF8] font-semibold mt-0.5">+ Open table</div>
                </button>
              ))}
            </div>

            <div className="pt-1 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleShareBot}
                className="w-full py-2.5 px-4 rounded-xl bg-white/5 border border-white/15 text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <Share2 size={14} className="text-[#38BDF8]" />
                <span>Invite Friends to Speak Together</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedRooms.map((room) => {
              const isFull = room.participantCount >= room.maxParticipants;
              const isJoining = joiningId === room.id;
              return (
                <div
                  key={room.id}
                  className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-3 shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#00B2FE]/15 text-[#38BDF8] border border-[#00B2FE]/30">
                          {BAND_LABEL[room.levelBand] || 'All Levels'}
                        </span>
                        {room.womenOnly && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-pink-500/15 text-pink-300 border border-pink-500/30 flex items-center gap-1">
                            <ShieldCheck size={10} /> Girls Only
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-extrabold leading-snug truncate">{room.title}</h3>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Hosted by <span className="font-semibold text-[var(--text-primary)]">{room.host?.displayName || 'Speaker'}</span>
                      </p>
                    </div>

                    <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-extrabold flex items-center gap-1 shrink-0">
                      <Users size={12} className="text-[#38BDF8]" />
                      <span>{room.participantCount}/{room.maxParticipants}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center -space-x-2 overflow-hidden">
                      {(room.participants || []).slice(0, 5).map((p) => (
                        <div key={p.userId} className="ring-2 ring-[#0E0A22] rounded-full">
                          <Avatar name={p.displayName} avatarUrl={p.avatarUrl || undefined} size={28} isPremium={p.isPremium} />
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={isFull || Boolean(joiningId)}
                      onClick={() => handleJoin(room)}
                      className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all active:scale-95 ${
                        isFull
                          ? 'bg-white/10 text-[var(--text-secondary)] cursor-not-allowed'
                          : 'bg-gradient-to-r from-[#7C3AED] to-[#00B2FE] text-white shadow-md shadow-purple-900/30'
                      }`}
                    >
                      {isJoining ? 'Joining…' : isFull ? 'Full' : 'Join Room'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <CreateRoomModal
        isOpen={createOpen}
        initialTopicId={presetTopic}
        onClose={() => setCreateOpen(false)}
        onLimitReached={() => setLimitModalOpen(true)}
      />

      {/* Daily Limit Modal */}
      {limitModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLimitModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#120D28] border border-white/15 p-6 text-center space-y-4 shadow-2xl"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#00B2FE] text-white flex items-center justify-center mx-auto">
              <Gift size={28} />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold">Today's {dailyLimit}m limit reached</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Get Unlimited Premium or invite friends for +15 bonus minutes each!
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setLimitModalOpen(false);
                  navigate('premium', { from: 'group_rooms' });
                }}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-extrabold text-sm flex items-center justify-center gap-1.5"
              >
                <Sparkles size={15} />
                <span>Get Unlimited Premium</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLimitModalOpen(false);
                  navigate('invite', { from: 'group_rooms' });
                }}
                className="w-full h-10 rounded-xl bg-white/10 text-xs font-bold"
              >
                Invite Friends (+15m)
              </button>
              <button
                type="button"
                onClick={() => setLimitModalOpen(false)}
                className="w-full py-2 text-xs text-[var(--text-secondary)]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
