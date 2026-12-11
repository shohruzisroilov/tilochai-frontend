import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Pause, Play, Repeat, Send, Timer } from 'lucide-react';
import { PART1, PART2, PART3 } from '../constants/speakingTopics';
import { notifyHaptic, selectionHaptic, tapHaptic } from '../utils/haptics';
import { playTimerDoneSound } from '../utils/audio';

/**
 * Exam mode — real odam bilan IELTS/Multilevel formatidagi mock (egasi qarori 2026-12-11).
 *
 * Avvalgi "IELTS/CEFR mock" AI bilan ishlardi va qimmat bo'lgani uchun olib tashlangan
 * (2026-12-01). Bu boshqa narsa: AI yo'q, xarajat yo'q. Bir sherik imtihonchi bo'lib savol
 * beradi, ikkinchisi javob beradi, keyin rollar almashadi. Strategiya hisobotida asosiy farq
 * shu: "imtihonga real odam bilan, imtihon formatida tayyorlan".
 *
 * Bosqichlar haqiqiy imtihon vaqtiga yaqin: Part 1 — 4 daqiqa, Part 2 — 1 daqiqa tayyorlanish
 * + 2 daqiqa gapirish, Part 3 — 4 daqiqa. Har bosqich mavzusi sherikka ham yuboriladi
 * (mavjud changeSpeakingTopic sinxronlashi), shunda ikkalasi bir xil kartani ko'radi.
 * Taymer har kimda o'zida ishlaydi: sinxron taymer uchun server holati kerak bo'lardi.
 *
 * Baho: imtihonchi 4 mezonni 1–5 ga baholaydi, natija suhbat chatiga xabar bo'lib ketadi
 * (yangi jadval kerak emas, sherik uni chatda ko'radi). Ball taxminiy, rasmiy emas — buni
 * matnda aniq aytamiz, va'da qilmaymiz.
 */

type Role = 'examiner' | 'candidate';
type StepKey = 'p1' | 'p2prep' | 'p2' | 'p3' | 'rate';

const STEPS: Array<{ key: Exclude<StepKey, 'rate'>; label: string; seconds: number; part: 1 | 2 | 3 }> = [
  { key: 'p1', label: 'Part 1 · Interview', seconds: 4 * 60, part: 1 },
  { key: 'p2prep', label: 'Part 2 · Prepare', seconds: 60, part: 2 },
  { key: 'p2', label: 'Part 2 · Long turn', seconds: 2 * 60, part: 2 },
  { key: 'p3', label: 'Part 3 · Discussion', seconds: 4 * 60, part: 3 },
];

const CRITERIA = ['Fluency', 'Vocabulary', 'Grammar', 'Pronunciation'] as const;
type Criterion = (typeof CRITERIA)[number];

/** 1–5 o'rtachani taxminiy IELTS band'ga aylantiradi (0.5 qadam). Faqat mo'ljal uchun. */
export function estimateBand(scores: number[]): number {
  if (!scores.length) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const band = 2 + avg; // 1 → 3.0, 3 → 5.0, 5 → 7.0
  return Math.round(band * 2) / 2;
}

export function feedbackMessage(scores: Record<Criterion, number>, partnerName?: string): string {
  const parts = CRITERIA.map((c) => `${c} ${scores[c]}/5`).join(' · ');
  const band = estimateBand(CRITERIA.map((c) => scores[c]));
  return (
    `📝 Mock exam feedback${partnerName ? ` for ${partnerName}` : ''}\n` +
    `${parts}\n` +
    `Estimated band ≈ ${band.toFixed(1)} (peer estimate, not an official score)`
  );
}

const pickRandom = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

interface ExamModeProps {
  partnerName?: string;
  onBack: () => void;
  /** Mavzuni sherikka ulashadi (SpeakingQuestions.applySelection). */
  onShare: (topicId: string, part: number, questionIndex: number) => void;
  /** Bahoni suhbat chatiga yuboradi. */
  onSendFeedback: (text: string) => void;
}

export default function ExamMode({ partnerName, onBack, onShare, onSendFeedback }: ExamModeProps) {
  const [role, setRole] = useState<Role | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [rating, setRating] = useState(false);
  const [round, setRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(STEPS[0].seconds);
  const [running, setRunning] = useState(false);
  const [scores, setScores] = useState<Record<Criterion, number>>({ Fluency: 3, Vocabulary: 3, Grammar: 3, Pronunciation: 3 });
  const [sent, setSent] = useState(false);
  const intervalRef = useRef<number | null>(null);

  // Har raund uchun yangi kartalar; raund almashganda yangilanadi.
  const topics = useMemo(
    () => ({ p1: pickRandom(PART1), p2: pickRandom(PART2), p3: pickRandom(PART3) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round],
  );

  const step = STEPS[stepIndex];
  const name = partnerName || 'your partner';

  useEffect(() => () => {
    if (intervalRef.current) window.clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
  }, [running]);

  useEffect(() => {
    if (running && secondsLeft === 0) {
      setRunning(false);
      playTimerDoneSound();
      notifyHaptic('success');
    }
  }, [running, secondsLeft]);

  // Bosqich ochilganda uning kartasi sherikka yuboriladi.
  useEffect(() => {
    if (!role || rating) return;
    const t = step.part === 1 ? topics.p1 : step.part === 2 ? topics.p2 : topics.p3;
    onShare(t.id, step.part, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, stepIndex, rating, round]);

  const goToStep = (i: number) => {
    setRunning(false);
    setStepIndex(i);
    setSecondsLeft(STEPS[i].seconds);
  };

  const next = () => {
    tapHaptic('light');
    if (stepIndex < STEPS.length - 1) {
      goToStep(stepIndex + 1);
      // Tayyorlanish tugagach gapirish taymeri darhol boshlanadi, xuddi imtihondagidek.
      if (STEPS[stepIndex].key === 'p2prep') setRunning(true);
    } else {
      setRunning(false);
      setRating(true);
    }
  };

  const swapRoles = () => {
    selectionHaptic();
    setRole((r) => (r === 'examiner' ? 'candidate' : 'examiner'));
    setRound((n) => n + 1);
    setRating(false);
    setSent(false);
    setScores({ Fluency: 3, Vocabulary: 3, Grammar: 3, Pronunciation: 3 });
    goToStep(0);
  };

  const header = (
    <header className="flex items-center gap-3 pt-[calc(10px+var(--safe-top))]">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to questions"
        className="w-11 h-11 rounded-full bg-surface border border-border flex items-center justify-center text-content shrink-0 active:scale-95 transition-transform"
      >
        <ArrowLeft size={20} aria-hidden="true" />
      </button>
      <div className="flex flex-col min-w-0">
        <h2 className="text-lg font-bold text-content leading-tight">Mock exam</h2>
        <span className="text-xs text-content-secondary truncate">
          {role ? (role === 'examiner' ? `You ask, ${name} answers` : `${name} asks, you answer`) : 'Speaking test with a real person'}
        </span>
      </div>
    </header>
  );

  // 1) Rol tanlash
  if (!role) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <p className="text-sm text-content-secondary">
          About 11 minutes, like the real test: Part 1, Part 2 and Part 3. One of you is the examiner, then you swap.
        </p>
        <div className="grid grid-cols-1 gap-2.5">
          <button type="button" className="btn-primary w-full" onClick={() => { selectionHaptic(); setRole('examiner'); }}>
            I ask first (examiner)
          </button>
          <button
            type="button"
            className="w-full min-h-[48px] rounded-full bg-surface border border-border text-content font-semibold"
            onClick={() => { selectionHaptic(); setRole('candidate'); }}
          >
            {`${partnerName || 'My partner'} asks first`}
          </button>
        </div>
        <p className="text-xs text-content-secondary">Tell your partner which role you chose — they open Mock exam too.</p>
      </div>
    );
  }

  // 3) Baholash (faqat imtihonchi baholaydi; nomzod natijani chatda ko'radi)
  if (rating) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        {role === 'examiner' ? (
          <>
            <p className="text-sm text-content">{`How did ${name} do? Be kind and honest.`}</p>
            <div className="flex flex-col gap-3">
              {CRITERIA.map((c) => (
                <div key={c} className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-content-secondary">{c}</span>
                  <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={c}>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <button
                        key={v}
                        type="button"
                        role="radio"
                        aria-checked={scores[c] === v}
                        onClick={() => { selectionHaptic(); setScores((s) => ({ ...s, [c]: v })); }}
                        className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                          scores[c] === v ? 'bg-brand text-on-brand' : 'bg-surface-2 border border-border text-content-secondary'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-sm text-content-secondary">
              {`Estimated band ≈ ${estimateBand(CRITERIA.map((c) => scores[c])).toFixed(1)} · peer estimate, not official`}
            </p>
            <button
              type="button"
              className="btn-primary w-full inline-flex items-center justify-center gap-2"
              disabled={sent}
              onClick={() => {
                onSendFeedback(feedbackMessage(scores, partnerName));
                notifyHaptic('success');
                setSent(true);
              }}
            >
              {sent ? <Check size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
              <span>{sent ? 'Sent to chat' : 'Send feedback'}</span>
            </button>
          </>
        ) : (
          <p className="text-sm text-content">{`Well done! ${name} will send your scores to the chat.`}</p>
        )}
        <button
          type="button"
          className="w-full min-h-[48px] rounded-full bg-surface border border-border text-content font-semibold inline-flex items-center justify-center gap-2"
          onClick={swapRoles}
        >
          <Repeat size={18} aria-hidden="true" />
          <span>Swap roles</span>
        </button>
      </div>
    );
  }

  // 2) Bosqichlar
  const card =
    step.part === 1 ? (
      <ul className="flex flex-col gap-2">
        {topics.p1.questions.slice(0, 5).map((q) => (
          <li key={q} className="text-sm text-content leading-snug">• {q}</li>
        ))}
      </ul>
    ) : step.part === 2 ? (
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-content">{topics.p2.cue}</p>
        <p className="text-xs text-content-secondary">You should say:</p>
        <ul className="flex flex-col gap-1">
          {topics.p2.bullets.map((b) => (
            <li key={b} className="text-sm text-content leading-snug">• {b}</li>
          ))}
        </ul>
      </div>
    ) : (
      <ul className="flex flex-col gap-2">
        {topics.p3.questions.slice(0, 4).map((q) => (
          <li key={q} className="text-sm text-content leading-snug">• {q}</li>
        ))}
      </ul>
    );

  const hint =
    role === 'examiner'
      ? step.key === 'p2prep'
        ? `Read the card to ${name}. They have 1 minute to prepare.`
        : step.key === 'p2'
        ? `${name} speaks for 2 minutes. Do not interrupt.`
        : 'Ask the questions one by one. Keep it friendly.'
      : step.key === 'p2prep'
      ? 'Make short notes in your head. You will speak for 2 minutes.'
      : step.key === 'p2'
      ? 'Speak for 2 minutes. Cover all the points.'
      : 'Answer with 2–3 sentences. Give reasons and examples.';

  return (
    <div className="flex flex-col gap-4">
      {header}
      <ol className="grid grid-cols-4 gap-1.5" aria-label="Exam steps">
        {STEPS.map((s, i) => (
          <li
            key={s.key}
            aria-current={i === stepIndex ? 'step' : undefined}
            className={`h-1.5 rounded-full ${i < stepIndex ? 'bg-success' : i === stepIndex ? 'bg-brand' : 'bg-surface-2'}`}
          />
        ))}
      </ol>
      <div className="rounded-2xl bg-surface border border-border p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-content">{step.label}</span>
          <span className={`inline-flex items-center gap-1.5 text-base font-bold tabular-nums ${secondsLeft === 0 ? 'text-success' : 'text-content'}`}>
            <Timer size={16} aria-hidden="true" />
            {fmt(secondsLeft)}
          </span>
        </div>
        <span className="text-xs font-semibold text-content-secondary">
          {step.part === 1 ? topics.p1.title : step.part === 2 ? topics.p2.title : topics.p3.title}
        </span>
        {card}
        <p className="text-xs text-content-secondary">{hint}</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          className="min-h-[48px] rounded-full bg-surface border border-border text-content font-semibold inline-flex items-center justify-center gap-2"
          onClick={() => {
            tapHaptic('light');
            if (secondsLeft === 0) setSecondsLeft(step.seconds);
            setRunning((r) => !r);
          }}
        >
          {running ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          <span>{running ? 'Pause' : 'Start timer'}</span>
        </button>
        <button type="button" className="btn-primary w-full" onClick={next}>
          {stepIndex < STEPS.length - 1 ? 'Next part' : 'Finish'}
        </button>
      </div>
    </div>
  );
}
