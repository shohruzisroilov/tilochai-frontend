import React, { useState, useEffect } from 'react';
import { Users, ShieldCheck, Sparkles, X, Loader2 } from 'lucide-react';
import Modal from './Modal';
import useAppStore from '../store/useAppStore';
import { createGroupRoom } from '../api/endpoints';
import { tapHaptic, selectionHaptic, notifyHaptic } from '../utils/haptics';
import { PART1 } from '../constants/speakingTopics';

export const QUICK_ROOM_TOPICS = [
  { id: 'free_talk', label: 'Free Talk', defaultTitle: 'Free Talk — Casual English', part1TopicId: 'daily_routine' },
  { id: 'daily_life', label: 'Daily Life', defaultTitle: 'Daily Life & Habits', part1TopicId: 'accommodation' },
  { id: 'ielts', label: 'IELTS Prep', defaultTitle: 'IELTS Speaking Practice', part1TopicId: 'study_work' },
  { id: 'travel', label: 'Travel', defaultTitle: 'Travel & Places', part1TopicId: 'travelling' },
  { id: 'movies', label: 'Movies & Music', defaultTitle: 'Movies, Series & Music', part1TopicId: 'music' },
  { id: 'tech', label: 'Tech & IT', defaultTitle: 'Technology & Future', part1TopicId: 'computers' },
];

const LEVEL_BANDS = [
  { key: 'all', label: 'All Levels' },
  { key: 'beginner', label: 'A1–A2' },
  { key: 'intermediate', label: 'B1–B2' },
  { key: 'advanced', label: 'C1–C2' },
] as const;

const SIZES = [3, 4, 5, 6];

interface CreateRoomModalProps {
  isOpen: boolean;
  initialTopicId?: string;
  onClose: () => void;
  onLimitReached?: () => void;
}

export default function CreateRoomModal({
  isOpen,
  initialTopicId,
  onClose,
  onLimitReached,
}: CreateRoomModalProps) {
  const { user, setGroupRoomSession, navigate } = useAppStore();
  const isFemale = user?.gender === 'female';

  const [topicId, setTopicId] = useState(initialTopicId || 'free_talk');
  const [title, setTitle] = useState('');
  const [levelBand, setLevelBand] = useState<string>('all');
  const [maxParticipants, setMaxParticipants] = useState<number>(5);
  const [womenOnly, setWomenOnly] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const chosen = QUICK_ROOM_TOPICS.find((t) => t.id === (initialTopicId || 'free_talk')) || QUICK_ROOM_TOPICS[0];
      setTopicId(chosen.id);
      setTitle(chosen.defaultTitle);
      setError('');
    }
  }, [isOpen, initialTopicId]);

  if (!isOpen) return null;

  function pickTopic(t: (typeof QUICK_ROOM_TOPICS)[number]) {
    selectionHaptic();
    const prevPreset = QUICK_ROOM_TOPICS.find((x) => x.id === topicId);
    setTopicId(t.id);
    if (!title.trim() || title === prevPreset?.defaultTitle) {
      setTitle(t.defaultTitle);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      setError('Please enter a room title (at least 2 characters).');
      return;
    }

    tapHaptic('medium');
    setSubmitting(true);
    setError('');

    const preset = QUICK_ROOM_TOPICS.find((x) => x.id === topicId);
    const fallbackTopic = PART1[0]?.id || 'accommodation';
    const currentTopicId =
      preset && PART1.some((p) => p.id === preset.part1TopicId)
        ? preset.part1TopicId
        : fallbackTopic;

    try {
      const res = await createGroupRoom({
        title: cleanTitle,
        topicId,
        levelBand,
        maxParticipants,
        womenOnly: isFemale ? womenOnly : false,
        currentPart: 1,
        currentTopicId,
      });

      notifyHaptic('success');
      setGroupRoomSession({
        room: res.room,
        participants: res.participants || [],
        messages: res.messages || [],
        livekitToken: res.livekitToken,
        livekitUrl: res.livekitUrl,
      });
      onClose();
      navigate('group_room', { roomId: res.room.id });
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === 'DAILY_LIMIT_REACHED') {
        onClose();
        onLimitReached?.();
        return;
      }
      setError(err?.response?.data?.error || 'Could not create room. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      backdropClassName="fixed inset-0 z-[220] flex items-end justify-center bg-black/70 backdrop-blur-md"
      className="w-full max-w-[460px] rounded-t-3xl bg-[#0F0B24] border border-white/15 border-b-0 p-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] shadow-2xl text-[var(--text-primary)]"
      labelledBy="create-room-title"
    >
      <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-3" aria-hidden="true" />

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#00B2FE] flex items-center justify-center text-white shadow-md">
            <Users size={18} />
          </div>
          <div>
            <h2 id="create-room-title" className="text-base font-extrabold leading-tight">
              Open Speaking Room
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Audio-only • Mic starts muted
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close"
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[var(--text-secondary)] active:scale-90"
        >
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleCreate} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
            Topic
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {QUICK_ROOM_TOPICS.map((t) => {
              const active = topicId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => pickTopic(t)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
                    active
                      ? 'bg-[#7C3AED] text-white border-[#8B5CF6] shadow-sm'
                      : 'bg-white/5 text-[var(--text-secondary)] border-white/10'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={80}
            placeholder="Room title (e.g. Evening Free Talk)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[#00B2FE]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              English Level
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {LEVEL_BANDS.map((b) => {
                const active = levelBand === b.key;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => {
                      selectionHaptic();
                      setLevelBand(b.key);
                    }}
                    className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                      active
                        ? 'bg-[#00B2FE]/20 text-[#38BDF8] border-[#00B2FE]/50'
                        : 'bg-white/5 text-[var(--text-secondary)] border-white/10'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Max Seats
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {SIZES.map((sz) => {
                const active = maxParticipants === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      selectionHaptic();
                      setMaxParticipants(sz);
                    }}
                    className={`py-2 rounded-xl text-xs font-extrabold border transition-all ${
                      active
                        ? 'bg-[#7C3AED]/25 text-[#C4B5FD] border-[#7C3AED]'
                        : 'bg-white/5 text-[var(--text-secondary)] border-white/10'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-[var(--text-tertiary)] mt-1">
              Small groups give everyone time to speak
            </p>
          </div>
        </div>

        {isFemale && (
          <button
            type="button"
            onClick={() => {
              selectionHaptic();
              setWomenOnly((v) => !v);
            }}
            aria-pressed={womenOnly}
            className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${
              womenOnly
                ? 'bg-[#7C3AED]/20 border-[#7C3AED]/60'
                : 'bg-white/5 border-white/10'
            }`}
          >
            <div className="flex items-center gap-2.5 text-left">
              <ShieldCheck size={18} className={womenOnly ? 'text-[#C4B5FD]' : 'text-[var(--text-secondary)]'} />
              <div>
                <div className="text-xs font-bold">Girls Only Room</div>
                <div className="text-[10px] text-[var(--text-secondary)]">Only female learners can see and join</div>
              </div>
            </div>
            <span className={`switch${womenOnly ? ' switch--on' : ''}`} />
          </button>
        )}

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 text-center font-medium">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-12 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#00B2FE] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-900/40 active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          {submitting ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={17} />}
          <span>{submitting ? 'Opening Room…' : 'Start Room'}</span>
        </button>
      </form>
    </Modal>
  );
}
