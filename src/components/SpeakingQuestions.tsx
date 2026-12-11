import React, { useState, useEffect, useRef } from 'react';
import useAppStore from '../store/useAppStore';
import { useSocket } from '../hooks/useSocket';
import { saveQuestion, deleteSavedQuestion } from '../api/endpoints';
import { PART1, PART3, topicsForPart, findTopic } from '../constants/speakingTopics';
import { useT } from '../i18n';
import { selectionHaptic, tapHaptic, notifyHaptic } from '../utils/haptics';
import { playTimerDoneSound } from '../utils/audio';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Search,
  Timer,
  X,
} from 'lucide-react';
import { SavedQuestion } from '../types';
import ExamMode from './ExamMode';

const PART_CARDS = [
  {
    part: 1,
    title: 'Part 1',
    desc: 'Easy daily life',
    Icon: MessageSquare,
    colorKey: 'part1',
  },
  {
    part: 2,
    title: 'Part 2',
    desc: '2-min story cards',
    Icon: Timer,
    colorKey: 'part2',
  },
  {
    part: 3,
    title: 'Part 3',
    desc: 'Deep questions',
    Icon: Lightbulb,
    colorKey: 'part3',
  },
];

interface SpeakingQuestionsProps {
  onDetailChange?: (inDetail: boolean) => void;
  closeDetailTick?: number;
  partnerName?: string;
  elapsedText?: string;
  partnerConnected?: boolean;
}

export default function SpeakingQuestions({
  onDetailChange,
  closeDetailTick = 0,
  partnerName,
  elapsedText,
  partnerConnected = false,
}: SpeakingQuestionsProps) {
  const {
    session,
    speakingTopicId,
    speakingPart,
    speakingQuestionIndex,
    speakingShareTick,
    partnerSharedPending,
    setSpeakingState,
    clearPartnerSharedPending,
    savedQuestions,
    toggleSavedQuestion,
  } = useAppStore();
  const { changeSpeakingTopic, sendMessage } = useSocket();
  const t = useT();

  const [view, setView] = useState<'parts' | 'topics' | 'saved' | 'exam'>('parts');
  const [browsePart, setBrowsePart] = useState(speakingPart || 1);
  const [expandedId, setExpandedId] = useState<string>(() => PART1[0]?.id || 'accommodation');
  const [query, setQuery] = useState('');
  const [justSharedKey, setJustSharedKey] = useState<string | null>(null);
  const [scrollTargetTick, setScrollTargetTick] = useState(0);

  // Today's featured question (aligned with PART1[0] so tapping opens the matching topic)
  const [featured, setFeatured] = useState(() => {
    const firstTopic = PART1[0];
    return {
      part: 1,
      topicId: firstTopic?.id || 'accommodation',
      topicTitle: firstTopic?.title || 'Accommodation',
      question: firstTopic?.questions?.[0] || 'Tell me about the kind of accommodation you live in.',
      index: 0,
    };
  });

  const shareBadgeTimerRef = useRef<number | null>(null);

  const [prepTimeLeft, setPrepTimeLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (!speakingShareTick || !speakingTopicId) return;
    if (view === 'parts') {
      setBrowsePart(speakingPart || 1);
      setExpandedId(speakingTopicId);
    }
  }, [speakingShareTick, speakingTopicId, speakingPart, view]);

  useEffect(() => {
    if (scrollTargetTick === 0 || view !== 'topics' || !expandedId) return;
    const timer = window.setTimeout(() => {
      const qSelector =
        browsePart !== 2
          ? `[data-sq-question="${browsePart}:${expandedId}:${speakingQuestionIndex}"]`
          : null;
      const tSelector = `[data-sq-topic="${browsePart}:${expandedId}"]`;
      const target = (qSelector && document.querySelector(qSelector)) || document.querySelector(tSelector);
      if (target && typeof (target as HTMLElement).scrollIntoView === 'function') {
        (target as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [scrollTargetTick, view, browsePart, expandedId, speakingQuestionIndex]);

  useEffect(() => {
    if (prepTimeLeft === 0 && timerRunning) {
      stopTimer();
      playTimerDoneSound();
      notifyHaptic('success');
    }
  }, [prepTimeLeft, timerRunning]);

  useEffect(() => {
    stopTimer();
    setPrepTimeLeft(60);
  }, [expandedId, browsePart]);

  useEffect(() => {
    return () => {
      stopTimer();
      if (shareBadgeTimerRef.current) clearTimeout(shareBadgeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    onDetailChange?.(view !== 'parts');
  }, [view, onDetailChange]);

  useEffect(() => {
    if (closeDetailTick > 0) setView('parts');
  }, [closeDetailTick]);

  useEffect(() => () => onDetailChange?.(false), [onDetailChange]);

  const startTimer = () => {
    if (timerRunning) return;
    if (prepTimeLeft === 0) setPrepTimeLeft(60);
    setTimerRunning(true);
    timerRef.current = setInterval(() => {
      setPrepTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerRunning(false);
  };

  const resetTimer = () => {
    stopTimer();
    setPrepTimeLeft(60);
  };

  if (!session) return null;

  const applySelection = (topicId: string, part: number, qIdx: number, flashKey?: string) => {
    setSpeakingState(topicId, part, qIdx, false);
    if (session?.id) {
      changeSpeakingTopic(session.id, topicId, part, qIdx);
    }
    if (flashKey) {
      setJustSharedKey(flashKey);
      if (shareBadgeTimerRef.current) clearTimeout(shareBadgeTimerRef.current);
      shareBadgeTimerRef.current = window.setTimeout(() => setJustSharedKey(null), 1600);
    }
  };

  const viewPartnerChange = () => {
    tapHaptic('light');
    clearPartnerSharedPending();
    const p = speakingPart || 1;
    setBrowsePart(p);
    setExpandedId(speakingTopicId || topicsForPart(p)[0]?.id || '');
    setQuery('');
    setView('topics');
    setScrollTargetTick((n) => n + 1);
  };

  const openPart = (part: number) => {
    selectionHaptic();
    setBrowsePart(part);
    setQuery('');
    const list = topicsForPart(part);
    setExpandedId(speakingPart === part && speakingTopicId ? speakingTopicId : list[0]?.id || '');
    setView('topics');
  };

  const isSaved = (part: number, topicId: string, index = 0) =>
    savedQuestions.some(
      (s) => s.part === part && s.topicId === topicId && (s.index ?? 0) === index
    );

  const toggleSave = (item: SavedQuestion) => {
    const alreadySaved = isSaved(item.part, item.topicId || '', item.index ?? 0);
    selectionHaptic();
    toggleSavedQuestion(item);
    if (useAppStore.getState().token && item.topicId) {
      if (alreadySaved) {
        deleteSavedQuestion(item.part, item.topicId, item.index ?? 0).catch(() => {});
      } else {
        saveQuestion({
          part: item.part,
          topicId: item.topicId,
          index: item.index ?? 0,
          topicTitle: item.topicTitle || `Part ${item.part}`,
          text: item.text || item.question || '',
        }).catch(() => {});
      }
    }
  };

  const backToParts = () => {
    tapHaptic('light');
    setView('parts');
  };

  const pickNewQuestion = (e: React.MouseEvent) => {
    e.stopPropagation();
    tapHaptic('light');
    const pool = Math.random() > 0.4 ? PART1 : PART3;
    const randTopic = pool[Math.floor(Math.random() * pool.length)];
    const qList = randTopic.questions || [];
    const qIdx = Math.floor(Math.random() * Math.max(1, qList.length));
    setFeatured({
      part: pool === PART1 ? 1 : 3,
      topicId: randTopic.id,
      topicTitle: randTopic.title,
      question: qList[qIdx] || 'What do you like most about your city?',
      index: qIdx,
    });
  };

  const isFeaturedSaved = isSaved(featured.part, featured.topicId, featured.index);

  const toggleFeaturedSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleSave({
      id: `${featured.part}:${featured.topicId}:${featured.index}`,
      part: featured.part,
      topicId: featured.topicId,
      index: featured.index,
      text: featured.question,
      question: featured.question,
      topicTitle: featured.topicTitle,
      savedAt: new Date().toISOString(),
    });
  };

  const handleSelectFeatured = () => {
    selectionHaptic();
    clearPartnerSharedPending();
    setBrowsePart(featured.part);
    setExpandedId(featured.topicId);
    applySelection(featured.topicId, featured.part, featured.index, `topic:${featured.part}:${featured.topicId}`);
    setView('topics');
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const syncedLabel = partnerName ? `Synced with ${partnerName}` : 'Synced with partner';
  const sharedTopic = partnerSharedPending && speakingTopicId ? findTopic(speakingPart || 1, speakingTopicId) : null;

  const partnerBanner = partnerSharedPending ? (
    <button type="button" className="sq-banner" onClick={viewPartnerChange}>
      <span className="inline-flex items-center gap-2 min-w-0">
        <Bell size={16} className="shrink-0" aria-hidden="true" />
        <span className="truncate">
          {sharedTopic?.title ? `${partnerName || 'Partner'} shared: ${sharedTopic.title}` : t('sq.partnerPicked')}
        </span>
      </span>
      <span className="inline-flex items-center gap-0.5 shrink-0 text-xs font-bold">
        {'Open'}
        <ChevronRight size={15} aria-hidden="true" />
      </span>
    </button>
  ) : null;

  const renderContextualHeader = (title: string) => (
    <header className="flex items-center justify-between gap-2 pt-[calc(10px+var(--safe-top))]">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={backToParts}
          aria-label="Back to call"
          className="w-11 h-11 rounded-full bg-surface border border-border flex items-center justify-center text-content shrink-0 active:scale-95 transition-transform"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <div className="flex flex-col min-w-0">
          <h2 className="text-lg font-bold text-content truncate leading-tight">{title}</h2>
          <span className="text-xs font-medium text-success truncate">{syncedLabel}</span>
        </div>
      </div>

      {elapsedText && (
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border shrink-0 tabular-nums ${
            partnerConnected
              ? 'bg-success-soft border-success/40 text-success'
              : 'bg-surface-2 border-border text-content-secondary'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${partnerConnected ? 'bg-success' : 'bg-warning'}`} aria-hidden="true" />
          <span className="text-xs font-semibold">{elapsedText}</span>
        </div>
      )}
    </header>
  );

  if (view === 'exam') {
    return (
      <div className="sq">
        <ExamMode
          partnerName={partnerName}
          onBack={() => setView('parts')}
          onShare={(topicId, part, qIdx) => applySelection(topicId, part, qIdx)}
          onSendFeedback={(text) => {
            if (session?.id) sendMessage(session.id, text);
          }}
        />
      </div>
    );
  }

  if (view === 'parts') {
    return (
      <div className="sq sq--parts">
        {partnerBanner}

        {/* ── Random question: full-width text + action row below ── */}
        <div className="sq-featured">
          <button type="button" className="sq-featured__question" onClick={handleSelectFeatured}>
            {featured.question}
          </button>
          <div className="sq-featured__footer">
            <button type="button" onClick={handleSelectFeatured} className="sq-featured__meta">
              {'Ask your partner'}
            </button>
            <div className="sq-featured__actions">
              <button
                type="button"
                className={`sq-featured__icon-btn${isFeaturedSaved ? ' sq-featured__icon-btn--saved' : ''}`}
                onClick={toggleFeaturedSave}
                aria-label={isFeaturedSaved ? 'Saved' : 'Save question'}
                aria-pressed={isFeaturedSaved}
              >
                <Bookmark size={18} fill={isFeaturedSaved ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="sq-featured__icon-btn sq-featured__icon-btn--new"
                onClick={pickNewQuestion}
                aria-label={'New question'}
              >
                <RotateCcw size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* ── Mock exam: Part 1 → 2 → 3 taymer bilan, rollar almashadi (ExamMode.tsx) ── */}
        <button
          type="button"
          className="w-full min-h-[52px] rounded-2xl bg-brand text-on-brand font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
          onClick={() => {
            selectionHaptic();
            setView('exam');
          }}
        >
          <Timer size={18} aria-hidden="true" />
          <span>{'Mock exam · 11 min'}</span>
        </button>

        {/* ── IELTS Speaking: Part 1, Part 2, Part 3, Saved ── */}
        <div className="sq-grid">
          {PART_CARDS.map((card) => (
            <button
              key={card.part}
              type="button"
              className={`sq-card sq-card--${card.colorKey}`}
              onClick={() => openPart(card.part)}
            >
              <div className="sq-card__top">
                <div className="sq-card__icon-box">
                  <card.Icon size={20} aria-hidden="true" />
                </div>
                <ChevronRight size={18} className="sq-card__arrow" aria-hidden="true" />
              </div>
              <div className="sq-card__text">
                <span className="sq-card__title">{card.title}</span>
                <span className="sq-card__desc">{card.desc}</span>
              </div>
            </button>
          ))}

          <button
            type="button"
            className="sq-card sq-card--saved"
            onClick={() => {
              selectionHaptic();
              setQuery('');
              setView('saved');
            }}
          >
            <div className="sq-card__top">
              <div className="sq-card__icon-box">
                <Bookmark size={20} fill="currentColor" aria-hidden="true" />
              </div>
              <ChevronRight size={18} className="sq-card__arrow" aria-hidden="true" />
            </div>
            <div className="sq-card__text">
              <span className="sq-card__title">{"Saved"}</span>
              <span className="sq-card__desc">{"Your favorite picks"}</span>
            </div>
          </button>
        </div>

        <style>{css}</style>
      </div>
    );
  }

  if (view === 'saved') {
    const q = query.trim().toLowerCase();
    const filteredSaved = savedQuestions.filter((s) => {
      if (!q) return true;
      return (
        String(s.text || s.question || '').toLowerCase().includes(q) ||
        String(s.topicTitle || '').toLowerCase().includes(q)
      );
    });

    return (
      <div className="sq sq--detail">
        {renderContextualHeader('Saved questions')}
        {partnerBanner}

        <div className="relative flex items-center">
          <Search size={18} className="text-content-secondary absolute left-3.5 pointer-events-none" aria-hidden="true" />
          <input
            className="input-base !min-h-[44px] !py-0 !pl-10 !pr-10 !rounded-full !bg-surface"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved questions..."
            aria-label="Search saved questions"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1 w-10 h-10 rounded-full flex items-center justify-center text-content-secondary"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        {filteredSaved.length === 0 ? (
          <div className="rounded-xl bg-surface border border-border p-6 text-center flex flex-col items-center gap-2">
            <Bookmark size={24} className="text-vip opacity-70" aria-hidden="true" />
            <p className="text-sm text-content-secondary">
              {savedQuestions.length === 0 ? t('sq.savedEmpty') : t('sq.noResults')}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredSaved.map((s) => {
              const key = `${s.part}:${s.topicId}:${s.index ?? 0}`;
              const shared = justSharedKey === `saved:${key}`;
              const badgeCls =
                s.part === 2
                  ? 'bg-accent-soft text-accent-cyan'
                  : s.part === 3
                  ? 'bg-success-soft text-success'
                  : 'bg-primary-subtle text-primary';
              return (
                <article key={key} className="rounded-xl bg-surface border border-border p-4 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${badgeCls}`}>
                      {s.part === 2 ? 'Part 2 · Cue card' : `Part ${s.part} · ${s.topicTitle || 'Topic'}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSave(s)}
                      aria-label="Remove saved question"
                      className="w-11 h-11 rounded-full flex items-center justify-center text-vip shrink-0 active:scale-90 transition-transform"
                    >
                      <Bookmark size={18} fill="currentColor" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-content leading-snug">{s.text || s.question}</p>
                  <button
                    type="button"
                    onClick={() => {
                      selectionHaptic();
                      if (s.topicId) {
                        applySelection(s.topicId, s.part, s.index ?? 0, `saved:${key}`);
                      }
                    }}
                    className="self-start min-h-[44px] px-4 rounded-full bg-success-strong text-on-brand text-xs font-semibold active:scale-95 transition-transform"
                  >
                    {shared ? 'Shared to call ✓' : 'Share to call'}
                  </button>
                </article>
              );
            })}
          </div>
        )}
        <style>{css}</style>
      </div>
    );
  }

  // Accordion Topics / Cue Cards / Discussion view (design-reference/4b, 4c, 4d)
  const q = query.trim().toLowerCase();
  const list = topicsForPart(browsePart).filter((tp: any) => {
    if (!q) return true;
    if (String(tp.title || '').toLowerCase().includes(q)) return true;
    if (browsePart === 2) {
      return (
        String(tp.cue || '').toLowerCase().includes(q) ||
        (tp.bullets || []).some((b: string) => b.toLowerCase().includes(q))
      );
    }
    return (tp.questions || []).some((qs: string) => qs.toLowerCase().includes(q));
  });

  const headerTitle =
    browsePart === 2
      ? 'Part 2 · Cue cards'
      : browsePart === 3
      ? 'Part 3 · Discussion'
      : 'Part 1 · Topics';

  const searchPlaceholder =
    browsePart === 2
      ? 'Search cue card (e.g. Skill, Journey)...'
      : browsePart === 3
      ? 'Search topic (e.g. Technology, Work)...'
      : 'Search topic (e.g. Accommodation, Travel)...';

  return (
    <div className="sq sq--detail">
      {renderContextualHeader(headerTitle)}
      {partnerBanner}

      <div className="relative flex items-center">
        <Search size={18} className="text-content-secondary absolute left-3.5 pointer-events-none" aria-hidden="true" />
        <input
          className="input-base !min-h-[44px] !py-0 !pl-10 !pr-10 !rounded-full !bg-surface"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-1 w-10 h-10 rounded-full flex items-center justify-center text-content-secondary"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {!list.length ? (
          <p className="sq-empty">{t('sq.noResults')}</p>
        ) : (
          list.map((tp: any) => {
            const isExpanded = expandedId === tp.id;
            const shareKey = `topic:${browsePart}:${tp.id}`;
            const isSyncedActive = speakingPart === browsePart && speakingTopicId === tp.id;
            const sharedFlash = justSharedKey === shareKey;

            if (!isExpanded) {
              return (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => {
                    selectionHaptic();
                    setExpandedId(tp.id);
                  }}
                  className={`w-full rounded-xl bg-surface border px-4 py-3.5 flex items-center justify-between gap-3 text-left min-h-[56px] active:bg-surface-2 transition-colors ${
                    isSyncedActive ? 'border-primary' : 'border-border'
                  }`}
                >
                  <span className="text-base font-semibold text-content truncate">{tp.title}</span>
                  <ChevronDown size={20} className="text-content-secondary shrink-0" aria-hidden="true" />
                </button>
              );
            }

            if (browsePart === 2) {
              const saved = isSaved(2, tp.id, 0);
              return (
                <article
                  key={tp.id}
                  data-sq-topic={`2:${tp.id}`}
                  className="rounded-xl bg-surface border border-primary p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-base font-semibold text-content">{tp.title}</span>
                    <button
                      type="button"
                      onClick={() =>
                        toggleSave({
                          id: `2:${tp.id}:0`,
                          part: 2,
                          topicId: tp.id,
                          index: 0,
                          text: tp.cue || '',
                          question: tp.cue || '',
                          topicTitle: tp.title,
                          savedAt: new Date().toISOString(),
                        })
                      }
                      aria-label="Save cue card"
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 active:scale-90 transition-transform ${
                        saved ? 'text-vip' : 'text-content-secondary'
                      }`}
                    >
                      <Bookmark size={20} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-col gap-2 pt-2.5 border-t border-border">
                    <p className="text-sm text-content leading-relaxed">{tp.cue}</p>
                    <p className="text-xs font-semibold text-accent-cyan pt-1">{t('sq.youShouldSay')}</p>
                    <ul className="flex flex-col gap-1 text-sm text-content-secondary">
                      {(tp.bullets || []).map((b: string, i: number) => (
                        <li key={i}>{`• ${b}`}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="sq-timer">
                    <div
                      className={`sq-timer__left${timerRunning ? ' running' : ''}${
                        prepTimeLeft === 0 ? ' done' : ''
                      }`}
                    >
                      <span className="sq-timer__label">{t('sq.prepTime')}</span>
                      <span className="sq-timer__time">{fmtTime(prepTimeLeft)}</span>
                    </div>
                    <div className="sq-timer__btns">
                      {!timerRunning ? (
                        <button type="button" className="sq-tbtn sq-tbtn--start" onClick={startTimer}>
                          {prepTimeLeft === 60 ? t('sq.start') : t('sq.resume')}
                        </button>
                      ) : (
                        <button type="button" className="sq-tbtn sq-tbtn--pause" onClick={stopTimer}>
                          {t('sq.pause')}
                        </button>
                      )}
                      <button type="button" className="sq-tbtn sq-tbtn--reset" onClick={resetTimer} aria-label="Reset">
                        <RotateCcw size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      selectionHaptic();
                      applySelection(tp.id, 2, 0, shareKey);
                    }}
                    className="w-full min-h-[44px] px-4 rounded-full bg-success-strong text-on-brand text-xs font-semibold active:scale-[0.98] transition-transform"
                  >
                    {sharedFlash ? 'Shared to call ✓' : isSyncedActive ? 'Shared · Share again' : 'Share to call'}
                  </button>
                </article>
              );
            }

            return (
              <article
                key={tp.id}
                data-sq-topic={`${browsePart}:${tp.id}`}
                className="rounded-xl bg-surface border border-primary p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-semibold text-content truncate">{tp.title}</span>
                  <button
                    type="button"
                    onClick={() => {
                      selectionHaptic();
                      applySelection(tp.id, browsePart, 0, shareKey);
                    }}
                    className="min-h-[44px] px-3.5 rounded-full bg-success-strong text-on-brand text-xs font-semibold shrink-0 active:scale-95 transition-transform"
                  >
                    {sharedFlash ? 'Shared ✓' : 'Share to call'}
                  </button>
                </div>

                <div className="flex flex-col gap-1 pt-2 border-t border-border">
                  {(tp.questions || []).map((qs: string, idx: number) => {
                    const saved = isSaved(browsePart, tp.id, idx);
                    const activeQ = isSyncedActive && speakingQuestionIndex === idx;
                    return (
                      <div
                        key={idx}
                        data-sq-question={`${browsePart}:${tp.id}:${idx}`}
                        className={`flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg transition-colors ${
                          activeQ ? 'bg-primary-subtle border border-primary/40' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectionHaptic();
                            applySelection(tp.id, browsePart, idx, shareKey);
                          }}
                          className="flex-1 min-w-0 text-left text-sm text-content leading-snug"
                        >
                          {`${idx + 1}. ${qs}`}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleSave({
                              id: `${browsePart}:${tp.id}:${idx}`,
                              part: browsePart,
                              topicId: tp.id,
                              index: idx,
                              text: qs,
                              question: qs,
                              topicTitle: tp.title,
                              savedAt: new Date().toISOString(),
                            })
                          }
                          aria-label={`Save question ${idx + 1}`}
                          className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 active:scale-90 transition-transform ${
                            saved ? 'text-vip' : 'text-content-secondary'
                          }`}
                        >
                          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })
        )}
      </div>

      <style>{css}</style>
    </div>
  );
}

const css = `
  .sq {
    width: 100%;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .sq--parts {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }
  .sq--detail {
    padding-bottom: var(--space-5);
  }

  .sq-featured {
    width: 100%;
    border-radius: var(--radius-lg);
    padding: var(--space-3-5, 14px) var(--space-4) var(--space-3);
    background: var(--surface);
    border: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-2-5, 10px);
  }
  .sq-featured__question {
    width: 100%;
    text-align: left;
    font-size: var(--text-base); font-weight: var(--weight-semi);
    line-height: 1.45; color: var(--text-primary);
  }
  .sq-featured__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .sq-featured__meta {
    font-size: var(--text-xs);
    font-weight: var(--weight-semibold, 600);
    color: var(--text-secondary);
    text-align: left;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sq-featured__actions { display: flex; gap: var(--space-1-5, 6px); flex-shrink: 0; }
  .sq-featured__icon-btn {
    width: 40px; height: 40px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--surface-2); border: 1px solid var(--border);
    color: var(--text-secondary);
    transition: transform var(--t), color var(--t);
  }
  .sq-featured__icon-btn:active { transform: scale(0.94); }
  .sq-featured__icon-btn--saved { color: var(--vip-text); }
  .sq-featured__icon-btn--new { color: var(--primary); }

  .sq-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
    width: 100%;
  }
  .sq-card {
    position: relative;
    border-radius: var(--radius-lg);
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: 108px;
    text-align: left;
    overflow: hidden;
    background: var(--surface);
    border: 1px solid var(--border);
    transition: transform var(--t), background var(--t);
  }
  .sq-card:active {
    transform: scale(0.98);
    background: var(--surface-3);
  }
  .sq-card__top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    width: 100%;
  }
  .sq-card__icon-box {
    width: 36px;
    height: 36px;
    border-radius: var(--radius-md);
    background: var(--primary-subtle);
    color: var(--primary);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .sq-card--part2 .sq-card__icon-box {
    background: var(--accent-bg);
    color: var(--accent-cyan);
  }
  .sq-card--part3 .sq-card__icon-box {
    background: var(--success-bg);
    color: var(--success);
  }
  .sq-card--saved .sq-card__icon-box {
    background: var(--vip-bg);
    color: var(--vip-text);
  }
  .sq-card__text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .sq-card__title {
    font-size: var(--text-base);
    font-weight: var(--weight-bold);
    color: var(--text-primary);
    line-height: 1.2;
  }
  .sq-card__desc {
    font-size: var(--text-xs);
    color: var(--text-secondary);
    line-height: 1.3;
  }
  .sq-card__arrow { color: var(--text-secondary); flex-shrink: 0; }

  .sq-banner {
    position: sticky;
    top: 8px;
    z-index: 20;
    width: 100%;
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-2);
    min-height: 44px; padding: var(--space-2) var(--space-3); border-radius: var(--radius-md);
    background: var(--surface);
    border: 1px solid var(--primary);
    box-shadow: var(--shadow-md);
    color: var(--primary);
    font-size: var(--text-sm); font-weight: var(--weight-bold);
    text-align: left;
    animation: fadeIn 0.2s ease both;
    transition: transform var(--t);
  }
  .sq-banner:active { transform: scale(0.98); }

  .sq-empty {
    text-align: center;
    font-size: var(--text-sm);
    color: var(--text-secondary);
    padding: var(--space-5) 0;
  }

  .sq-timer {
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: var(--space-2-5, 10px) var(--space-3);
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
  }
  .sq-timer__label {
    display: block;
    font-size: var(--text-2xs); font-weight: var(--weight-bold);
    color: var(--text-secondary);
    text-transform: uppercase; letter-spacing: 0.08em;
  }
  .sq-timer__left { display: flex; flex-direction: column; gap: 2px; }
  .sq-timer__time {
    font-size: var(--text-lg); font-weight: var(--weight-heavy); color: var(--text-primary);
    font-variant-numeric: tabular-nums; line-height: 1;
  }
  .sq-timer__left.running .sq-timer__time { color: var(--vip-text); }
  .sq-timer__left.done .sq-timer__time { color: var(--success); }
  .sq-timer__btns { display: flex; gap: var(--space-1-5); align-items: center; }
  .sq-tbtn {
    border-radius: var(--radius-md); font-size: var(--text-sm); font-weight: var(--weight-bold);
    min-height: 44px; padding: 0 var(--space-3);
    display: flex; align-items: center; justify-content: center; gap: var(--space-1);
    transition: transform var(--t), background var(--t);
  }
  .sq-tbtn:active { transform: scale(0.96); }
  .sq-tbtn--start {
    background: var(--brand); color: var(--on-brand); min-width: 84px;
  }
  .sq-tbtn--pause {
    background: var(--vip-bg); color: var(--vip-text);
    border: 1px solid var(--vip-border); min-width: 84px;
  }
  .sq-tbtn--reset {
    background: var(--surface); color: var(--text-secondary);
    border: 1px solid var(--border);
    min-width: 44px; padding: 0;
  }
  @media (max-width: 375px) {
    .sq { gap: var(--space-2); padding: 0 var(--space-3); }
    .sq-featured__question { font-size: var(--text-base); }
    .sq-card { min-height: 112px; }
  }
  @media (max-width: 359px) {
    .sq-timer { gap: var(--space-2); }
    .sq-tbtn--start,
    .sq-tbtn--pause { min-width: 72px; }
  }
`;
