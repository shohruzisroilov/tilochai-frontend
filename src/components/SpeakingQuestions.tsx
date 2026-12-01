import React, { useState, useEffect, useRef } from 'react';
import useAppStore from '../store/useAppStore';
import { useSocket } from '../hooks/useSocket';
import { PART1, PART3, topicsForPart, findTopic } from '../constants/speakingTopics';
import { useT } from '../i18n';
import { selectionHaptic, tapHaptic, notifyHaptic } from '../utils/haptics';
import { playNewQuestionSound, playStarSound, playTimerDoneSound, playTapSound } from '../utils/audio';
import {
  Bell,
  Star,
  ChevronLeft,
  MessageSquare,
  Timer,
  Lightbulb,
  ArrowRight,
  RotateCcw,
  Clock,
} from 'lucide-react';
import { SavedQuestion } from '../types';

const PART_CARDS = [
  {
    part: 1,
    title: 'Part 1',
    desc: 'Intro & interview',
    Icon: MessageSquare,
    badge: '1',
    colorKey: 'part1',
  },
  {
    part: 2,
    title: 'Part 2',
    desc: 'Long turn (cue card)',
    Icon: Timer,
    badge: '2',
    colorKey: 'part2',
  },
  {
    part: 3,
    title: 'Part 3',
    desc: 'Discussion',
    Icon: Lightbulb,
    badge: '3',
    colorKey: 'part3',
  },
];


interface SpeakingQuestionsProps {
  onDetailChange?: (inDetail: boolean) => void;
}

export default function SpeakingQuestions({ onDetailChange }: SpeakingQuestionsProps) {
  const {
    session,
    speakingTopicId,
    speakingPart,
    speakingQuestionIndex,
    setSpeakingState,
    savedQuestions,
    toggleSavedQuestion,
  } = useAppStore();
  const { changeSpeakingTopic } = useSocket();
  const t = useT();

  const [view, setView] = useState<'parts' | 'topics' | 'questions' | 'saved'>('parts');
  const [browsePart, setBrowsePart] = useState(speakingPart || 1);
  const [query, setQuery] = useState('');
  const [pendingPartnerChange, setPendingPartnerChange] = useState(false);

  // Today's featured question (aligned with PART1[0] so tapping opens the matching topic)
  const [featured, setFeatured] = useState(() => {
    const firstTopic = PART1[0];
    return {
      part: 1,
      topicId: firstTopic?.id || 'accommodation',
      topicTitle: firstTopic?.title || 'Accommodation',
      question: firstTopic?.questions?.[0] || 'Tell me about the kind of accommodation you live in.',
      hint: 'Try to speak for 1–2 minutes.',
      index: 0,
    };
  });

  const viewRef = useRef(view);
  viewRef.current = view;
  const localActionRef = useRef(false);

  const [prepTimeLeft, setPrepTimeLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (localActionRef.current) {
      localActionRef.current = false;
      return;
    }
    if (viewRef.current !== 'questions') {
      setPendingPartnerChange(true);
    }
  }, [speakingTopicId, speakingPart, speakingQuestionIndex]);

  const mountedRef = useRef(false);

  useEffect(() => {
    stopTimer();
    setPrepTimeLeft(60);
  }, [speakingTopicId, speakingPart]);

  useEffect(() => () => stopTimer(), []);

  useEffect(() => {
    onDetailChange?.(view !== 'parts');
  }, [view, onDetailChange]);

  useEffect(() => () => onDetailChange?.(false), [onDetailChange]);

  const startTimer = () => {
    if (timerRunning) return;
    setTimerRunning(true);
    timerRef.current = setInterval(() => {
      setPrepTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setTimerRunning(false);
          playTimerDoneSound();
          notifyHaptic('success');
          return 0;
        }
        return prev - 1;
      });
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

  const topic = findTopic(speakingPart, speakingTopicId);

  const applySelection = (topicId: string, part: number, qIdx: number) => {
    localActionRef.current = true;
    setSpeakingState(topicId, part, qIdx);
    if (session?.id) {
      changeSpeakingTopic(session.id, topicId, part, qIdx);
    }
  };

  const viewPartnerChange = () => {
    tapHaptic('light');
    setPendingPartnerChange(false);
    setView('questions');
  };

  const openPart = (part: number) => {
    selectionHaptic();
    playTapSound();
    setBrowsePart(part);
    setQuery('');
    setView('topics');
  };

  const openTopic = (topicId: string) => {
    selectionHaptic();
    setPendingPartnerChange(false);
    applySelection(topicId, browsePart, 0);
    setView('questions');
  };

  const pickQuestion = (i: number) => {
    selectionHaptic();
    applySelection(speakingTopicId, speakingPart, i);
  };

  const isSaved = (part: number, topicId: string, index = 0) =>
    savedQuestions.some(
      (s) => s.part === part && s.topicId === topicId && (s.index ?? 0) === index
    );

  const toggleSave = (item: SavedQuestion) => {
    selectionHaptic();
    playStarSound(3);
    toggleSavedQuestion(item);
  };

  const openSaved = (s: SavedQuestion) => {
    selectionHaptic();
    setPendingPartnerChange(false);
    if (s.topicId) applySelection(s.topicId, s.part, s.index ?? 0);
    setView('questions');
  };

  const backToParts = () => {
    tapHaptic('light');
    setView('parts');
  };
  const backToTopics = () => {
    tapHaptic('light');
    setBrowsePart(speakingPart);
    setView('topics');
  };

  const pickNewQuestion = (e: React.MouseEvent) => {
    e.stopPropagation();
    tapHaptic('light');
    playNewQuestionSound();
    const pool = Math.random() > 0.4 ? PART1 : PART3;
    const randTopic = pool[Math.floor(Math.random() * pool.length)];
    const qList = randTopic.questions || [];
    const qIdx = Math.floor(Math.random() * Math.max(1, qList.length));
    setFeatured({
      part: pool === PART1 ? 1 : 3,
      topicId: randTopic.id,
      topicTitle: randTopic.title,
      question: qList[qIdx] || 'What do you like most about your city?',
      hint: 'Try to speak for 1–2 minutes.',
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
    setPendingPartnerChange(false);
    applySelection(featured.topicId, featured.part, featured.index);
    setView('questions');
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const partnerBanner = pendingPartnerChange ? (
    <button className="sq-banner" onClick={viewPartnerChange}>
      <Bell size={16} /> {t('sq.partnerPicked')}
    </button>
  ) : null;

  if (view === 'parts') {
    return (
      <div className="sq sq--parts">
        {partnerBanner}

        {/* ── Featured "Today's Question" Card ── */}
        <div className="sq-featured">
          <div className="sq-featured__top">
            <div className="sq-featured__title-wrap">
              <span className="sq-featured__icon">
                <MessageSquare size={16} />
              </span>
              <span className="sq-featured__heading">{"Today's Question"}</span>
            </div>
            <button className="sq-featured__new-btn" onClick={pickNewQuestion}>
              <RotateCcw size={16} />
              <span>{"New Question"}</span>
            </button>
          </div>

          {/* A div rather than a <button> because it holds block content (a <p> and a
              hint row). role="button" alone only announces it; Enter and Space have to
              be wired by hand or keyboard users can reach the card but not open it. */}
          <div
            className="sq-featured__content"
            onClick={handleSelectFeatured}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectFeatured();
              }
            }}
            role="button"
            tabIndex={0}
          >
            <p className="sq-featured__question">{featured.question}</p>
            <div className="sq-featured__hint">
              <Clock size={16} />
              <span>{featured.hint}</span>
            </div>
          </div>

          <div className="sq-featured__footer">
            <span className="sq-featured__meta">
              Part {featured.part} • {featured.topicTitle}
            </span>
            <button
              className={`sq-featured__save-btn${isFeaturedSaved ? ' sq-featured__save-btn--active' : ''}`}
              onClick={toggleFeaturedSave}
            >
              <Star size={16} fill={isFeaturedSaved ? 'currentColor' : 'none'} />
              <span>{isFeaturedSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* ── 2x2 Grid of 4 Cards ── */}
        <div className="sq-grid">
          {PART_CARDS.map((card) => (
            <button
              key={card.part}
              className={`sq-card sq-card--${card.colorKey}`}
              onClick={() => openPart(card.part)}
            >
              <div className="sq-card__top">
                <div className="sq-card__icon-box">
                  <card.Icon size={20} />
                </div>
                <span className="sq-card__badge">{card.badge}</span>
              </div>
              <div className="sq-card__bottom">
                <div className="sq-card__text">
                  <span className="sq-card__title">{card.title}</span>
                  <span className="sq-card__desc">{card.desc}</span>
                </div>
                <div className="sq-card__arrow">
                  <ArrowRight size={16} />
                </div>
              </div>
            </button>
          ))}

          {/* 4th Card: Saved */}
          <button
            className="sq-card sq-card--saved"
            onClick={() => {
              selectionHaptic();
              setView('saved');
            }}
          >
            <div className="sq-card__top">
              <div className="sq-card__icon-box">
                <Star size={20} fill="none" />
              </div>
              {savedQuestions.length > 0 && (
                <span className="sq-card__badge sq-card__badge--saved">{savedQuestions.length}</span>
              )}
            </div>
            <div className="sq-card__bottom">
              <div className="sq-card__text">
                <span className="sq-card__title">{"Saved"}</span>
                <span className="sq-card__desc">{"Your favourites"}</span>
              </div>
              <div className="sq-card__arrow">
                <ArrowRight size={16} />
              </div>
            </div>
          </button>
        </div>

        <style>{css}</style>
      </div>
    );
  }

  if (view === 'saved') {
    return (
      <div className="sq">
        {partnerBanner}
        <div className="sq-nav">
          <button className="sq-back" onClick={backToParts}>
            <ChevronLeft size={16} />
            <span>{t('sq.parts')}</span>
          </button>
          <span className="sq-nav__title">
            <Star size={16} /> {t('sq.saved')}
          </span>
        </div>
        {savedQuestions.length === 0 ? (
          <p className="sq-empty">{t('sq.savedEmpty')}</p>
        ) : (
          <div className="sq-qlist">
            {savedQuestions.map((s) => (
              <div key={`${s.part}:${s.topicId}:${s.index ?? 0}`} className="sq-qrow">
                <button className="sq-qrow__pick" onClick={() => openSaved(s)}>
                  <span className="sq-qrow__tag">
                    {t('sq.part', { n: s.part })} · {s.topicTitle}
                  </span>
                  <span className="sq-qrow__text">{s.text}</span>
                </button>
                <button
                  className="sq-star sq-star--on"
                  onClick={() => toggleSave(s)}
                  aria-label={"Unsave"}
                >
                  <Star size={16} fill="currentColor" strokeWidth={0} />
                </button>
              </div>
            ))}
          </div>
        )}
        <style>{css}</style>
      </div>
    );
  }

  if (view === 'topics') {
    return (
      <div className="sq">
        {partnerBanner}
        <div className="sq-nav">
          <button className="sq-back" onClick={backToParts}>
            <ChevronLeft size={16} />
            <span>{t('sq.parts')}</span>
          </button>
          <span className="sq-nav__title">{t('sq.part', { n: browsePart })}</span>
        </div>
        <input
          className="sq-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('sq.search')}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <div className="sq-topics">
          {(() => {
            const q = query.trim().toLowerCase();
            const list = topicsForPart(browsePart).filter(
              (tp) => !q || tp.title.toLowerCase().includes(q)
            );
            if (!list.length) {
              return <p className="sq-empty">{t('sq.noResults')}</p>;
            }
            return list.map((tp) => {
              const active = browsePart === speakingPart && tp.id === speakingTopicId;
              return (
                <button
                  key={tp.id}
                  className={`sq-topic-row${active ? ' sq-topic-row--on' : ''}`}
                  onClick={() => openTopic(tp.id)}
                >
                  <span className="sq-topic-row__title">{tp.title}</span>
                  <span className="sq-topic-row__count">
                    {browsePart === 2
                      ? t('sq.cueCardLabel')
                      : t('sq.questionCount', { n: tp.questions?.length ?? 0 })}
                  </span>
                </button>
              );
            });
          })()}
        </div>
        <style>{css}</style>
      </div>
    );
  }

  const questions = speakingPart === 2 ? [] : topic.questions || [];

  return (
    <div className="sq">
      <div className="sq-nav">
        <button className="sq-back" onClick={backToTopics}>
          <ChevronLeft size={16} />
          <span>{t('sq.topics')}</span>
        </button>
        <span className="sq-nav__title">
          {t('sq.part', { n: speakingPart })} · {topic.title}
        </span>
      </div>

      {speakingPart === 2 ? (
        <div className="sq-cue">
          <div className="sq-cue__head">
            <p className="sq-cue__prompt">"{topic.cue}"</p>
            <button
              className={`sq-star${isSaved(2, topic.id, 0) ? ' sq-star--on' : ''}`}
              onClick={() =>
                toggleSave({
                  id: `2:${topic.id}:0`,
                  part: 2,
                  topicId: topic.id,
                  index: 0,
                  text: topic.cue || '',
                  question: topic.cue || '',
                  topicTitle: topic.title,
                  savedAt: new Date().toISOString(),
                })
              }
              aria-label={"Save"}
            >
              <Star size={16} fill={isSaved(2, topic.id, 0) ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div className="sq-bullets">
            <span className="sq-bullets__label">{t('sq.youShouldSay')}</span>
            <ul>
              {topic.bullets?.map((b: string, i: number) => (
                <li key={i}>{b}</li>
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
                <button className="sq-tbtn sq-tbtn--start" onClick={startTimer}>
                  {prepTimeLeft === 60 ? t('sq.start') : t('sq.resume')}
                </button>
              ) : (
                <button className="sq-tbtn sq-tbtn--pause" onClick={stopTimer}>
                  {t('sq.pause')}
                </button>
              )}
              <button className="sq-tbtn sq-tbtn--reset" onClick={resetTimer} aria-label={"Reset"}>
                ↺
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="sq-qlist">
          {questions.map((q: string, i: number) => {
            const active = i === speakingQuestionIndex;
            const saved = isSaved(speakingPart, topic.id, i);
            return (
              <div key={i} className={`sq-qrow${active ? ' sq-qrow--on' : ''}`}>
                <button className="sq-qrow__pick" onClick={() => pickQuestion(i)}>
                  <span className="sq-qrow__num">{i + 1}</span>
                  <span className="sq-qrow__text">{q}</span>
                </button>
                <button
                  className={`sq-star${saved ? ' sq-star--on' : ''}`}
                  onClick={() =>
                    toggleSave({
                      id: `${speakingPart}:${topic.id}:${i}`,
                      part: speakingPart,
                      topicId: topic.id,
                      index: i,
                      text: q,
                      question: q,
                      topicTitle: topic.title,
                      savedAt: new Date().toISOString(),
                    })
                  }
                  aria-label={"Save"}
                >
                  <Star size={16} fill={saved ? 'currentColor' : 'none'} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <style>{css}</style>
    </div>
  );
}

const css = `
  .sq {
    width: 100%;
    padding: 0 var(--space-4);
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

  /* ── Bugungi savol: oddiy karta, ajratilgan chegara bilan ── */
  .sq-featured {
    width: 100%;
    border-radius: var(--radius-lg);
    padding: var(--space-4);
    background: var(--surface);
    border: 1px solid var(--border-strong);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .sq-featured__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .sq-featured__title-wrap {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .sq-featured__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--primary);
  }
  .sq-featured__heading {
    font-size: var(--text-sm);
    font-weight: var(--weight-semi);
    color: var(--text-secondary);
  }
  .sq-featured__new-btn,
  .sq-featured__save-btn {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1-5);
    min-height: 32px;
    padding: 0 var(--space-2);
    border-radius: var(--radius-full);
    font-size: var(--text-xs);
    font-weight: var(--weight-semi);
    transition: background var(--t), transform var(--t);
  }
  .sq-featured__new-btn { color: var(--primary); }
  .sq-featured__save-btn { color: var(--text-secondary); }
  .sq-featured__new-btn:active,
  .sq-featured__save-btn:active {
    transform: scale(0.96);
    background: var(--surface-2);
  }
  .sq-featured__save-btn--active { color: var(--vip-text); }
  .sq-featured__content {
    cursor: pointer;
    text-align: center;
    padding: var(--space-1) 0;
  }
  .sq-featured__question {
    font-size: var(--text-md);
    font-weight: var(--weight-bold);
    line-height: 1.35;
    color: var(--text-primary);
    margin: 0;
  }
  .sq-featured__hint {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    margin-top: var(--space-2);
    font-size: var(--text-xs);
    color: var(--text-tertiary);
  }
  .sq-featured__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: var(--space-2);
    border-top: 1px solid var(--border);
  }
  .sq-featured__meta {
    font-size: var(--text-xs);
    color: var(--text-tertiary);
  }

  /* ── Qismlar to'plami: 4 ta bir xil karta. Rang emas, ikonka va matn farqlaydi. ── */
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
  .sq-card__badge {
    min-width: 22px;
    height: 22px;
    padding: 0 var(--space-1-5);
    border-radius: var(--radius-full);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: var(--text-2xs);
    font-weight: var(--weight-bold);
    background: var(--surface-2);
    color: var(--text-secondary);
  }
  .sq-card__bottom {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-2);
    width: 100%;
    margin-top: var(--space-3);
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
  .sq-card__arrow {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    background: transparent;
    color: var(--text-secondary);
  }

  /* ── Ichki ko'rinishlar (navigatsiya, qidiruv, ro'yxat, cue card) ── */
  .sq-banner {
    width: 100%;
    display: flex; align-items: center; justify-content: center; gap: var(--space-1-5);
    min-height: 44px; padding: 0 var(--space-4); border-radius: var(--radius-md);
    background: var(--primary-subtle);
    color: var(--primary);
    font-size: var(--text-sm); font-weight: var(--weight-bold);
    animation: fadeIn 0.2s ease both;
    transition: transform var(--t);
  }
  .sq-banner:active { transform: scale(0.98); }
  .sq-nav {
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
    min-height: 44px;
  }
  .sq-back {
    display: inline-flex; align-items: center; gap: var(--space-1-5);
    min-height: 44px; padding: 0 var(--space-4) 0 var(--space-3); border-radius: var(--radius-full);
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--text-primary);
    font-size: var(--text-sm); font-weight: var(--weight-semi);
    transition: transform var(--t), background var(--t);
  }
  .sq-back:active {
    transform: scale(0.97);
    background: var(--surface-3);
  }
  .sq-nav__title {
    flex: 1; min-width: 0;
    font-size: var(--text-sm); font-weight: var(--weight-semi);
    color: var(--text-secondary);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    text-align: right;
  }
  .sq-search {
    width: 100%;
    min-height: 44px;
    padding: 0 var(--space-5);
    border-radius: var(--radius-full);
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--text-primary);
    font-size: var(--text-base);
    outline: none;
    transition: border-color var(--t), box-shadow var(--t);
  }
  .sq-search::placeholder { color: var(--text-tertiary); }
  .sq-search:focus {
    border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-subtle);
  }
  .sq-empty {
    text-align: center;
    font-size: var(--text-sm);
    color: var(--text-secondary);
    padding: var(--space-5) 0;
  }
  .sq-topics,
  .sq-qlist {
    display: flex; flex-direction: column; gap: var(--space-2);
  }
  .sq-topic-row {
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
    width: 100%; min-height: 56px; padding: var(--space-3) var(--space-4);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    text-align: left;
    transition: background var(--t), transform var(--t), border-color var(--t);
  }
  .sq-topic-row:active { transform: scale(0.99); background: var(--surface-2); }
  .sq-topic-row--on,
  .sq-qrow--on {
    border-color: var(--primary);
    background: var(--primary-subtle);
  }
  .sq-topic-row__title { font-size: var(--text-base); font-weight: var(--weight-semi); color: var(--text-primary); }
  .sq-topic-row__count {
    flex-shrink: 0; font-size: var(--text-2xs); font-weight: var(--weight-bold);
    padding: 2px var(--space-2); border-radius: var(--radius-full);
    color: var(--primary);
    background: var(--primary-subtle);
  }
  .sq-qrow {
    display: flex; align-items: stretch; gap: var(--space-1);
    width: 100%;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    overflow: hidden;
    transition: background var(--t), border-color var(--t);
  }
  .sq-qrow__pick {
    flex: 1; min-width: 0;
    display: flex; align-items: flex-start; gap: var(--space-3);
    padding: var(--space-3) var(--space-1-5) var(--space-3) var(--space-4);
    text-align: left;
  }
  .sq-qrow__num {
    flex-shrink: 0;
    width: 22px; height: 22px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--surface-2);
    color: var(--text-secondary);
    font-size: var(--text-2xs); font-weight: var(--weight-bold);
  }
  .sq-qrow--on .sq-qrow__num {
    background: var(--brand);
    color: var(--on-brand);
  }
  .sq-qrow__text {
    font-size: var(--text-sm); font-weight: var(--weight-medium); line-height: 1.45;
    color: var(--text-primary);
  }
  .sq-qrow__tag {
    display: block; font-size: var(--text-2xs); font-weight: var(--weight-bold);
    color: var(--primary); margin-bottom: 2px;
    text-transform: uppercase; letter-spacing: 0.04em;
  }
  .sq-star {
    flex-shrink: 0;
    width: 44px;
    display: flex; align-items: center; justify-content: center;
    color: var(--text-tertiary);
    transition: transform var(--t), color var(--t);
  }
  .sq-star:active { transform: scale(0.9); }
  .sq-star--on { color: var(--vip-text); }
  .sq-cue { display: flex; flex-direction: column; gap: var(--space-3); }
  .sq-cue__head {
    display: flex; align-items: flex-start; gap: var(--space-2);
    background: var(--surface);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    padding: var(--space-4);
  }
  .sq-cue__prompt {
    flex: 1; min-width: 0;
    font-size: var(--text-base); font-weight: var(--weight-bold);
    line-height: 1.5; color: var(--text-primary);
    text-align: left;
  }
  .sq-bullets,
  .sq-timer {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: var(--space-3) var(--space-4);
  }
  .sq-bullets__label,
  .sq-timer__label {
    display: block;
    font-size: var(--text-2xs); font-weight: var(--weight-bold);
    color: var(--text-secondary);
    text-transform: uppercase; letter-spacing: 0.08em;
  }
  .sq-bullets__label { margin-bottom: var(--space-2); }
  .sq-bullets ul {
    list-style: none; padding: 0; margin: 0;
    display: flex; flex-direction: column; gap: var(--space-1-5);
  }
  .sq-bullets li {
    font-size: var(--text-sm);
    color: var(--text-primary);
    padding-left: var(--space-4); position: relative;
    line-height: 1.4;
  }
  .sq-bullets li::before {
    content: "•"; position: absolute; left: 2px;
    color: var(--primary); font-size: var(--text-sm); line-height: 1.3;
  }
  .sq-timer {
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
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
    min-height: 40px; padding: 0 var(--space-4);
    display: flex; align-items: center; justify-content: center; gap: var(--space-1);
    transition: transform var(--t), background var(--t);
  }
  .sq-tbtn:active { transform: scale(0.96); }
  .sq-tbtn--start {
    background: var(--brand); color: var(--on-brand); min-width: 90px;
  }
  .sq-tbtn--pause {
    background: var(--vip-bg); color: var(--vip-text);
    border: 1px solid var(--vip-border); min-width: 90px;
  }
  .sq-tbtn--reset {
    background: var(--surface-2); color: var(--text-secondary);
    min-width: 40px; padding: 0;
  }
  @media (max-width: 375px) {
    .sq { gap: var(--space-2); padding: 0 var(--space-3); }
    .sq-featured__question { font-size: var(--text-base); }
    .sq-card { min-height: 112px; }
  }
`;
