import { useEffect, useState } from 'react';
import { CalendarClock, MessageCircle } from 'lucide-react';
import { getSpeakingHour, SpeakingHourInfo } from '../api/endpoints';

/**
 * Home'dagi Speaking Hour kartasi: har kuni bitta soat (admin `prime_time_hour`, default 20:00),
 * hamma bir vaqtda keladi va sherik tez topiladi. Bot shu soatdan ~15 daqiqa oldin eslatadi.
 *
 * Nega Home'da: foydalanuvchi kunduzi kirib navbatni bo'sh ko'rsa, "qachon kelishim kerak?"
 * degan savolga shu yerda javob bo'lsin. Jonli paytda karta asosiy harakatga aylanadi.
 * Ma'lumot har daqiqada yangilanadi (soat boshlanishi va tugashi sahifani qayta ochmasdan ko'rinsin).
 */
export function formatStartsIn(minutes: number): string {
  if (minutes <= 0) return 'now';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `in ${m} min`;
  return m === 0 ? `in ${h}h` : `in ${h}h ${m}m`;
}

export default function SpeakingHourCard({ onJoin }: { onJoin: () => void }) {
  const [info, setInfo] = useState<SpeakingHourInfo | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => {
      getSpeakingHour()
        .then((d) => { if (alive) setInfo(d); })
        .catch(() => { /* karta shunchaki ko'rinmaydi: asosiy oqimni to'smasin */ });
    };
    load();
    const id = window.setInterval(load, 60_000);
    return () => { alive = false; window.clearInterval(id); };
  }, []);

  if (!info) return null;

  const start = `${String(info.hour).padStart(2, '0')}:00`;
  const end = `${String((info.hour + 1) % 24).padStart(2, '0')}:00`;

  return (
    <section
      aria-labelledby="speaking-hour-title"
      className={`rounded-2xl border p-4 flex flex-col gap-3 ${
        info.live ? 'bg-success-soft border-success/40' : 'bg-surface border-border'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="speaking-hour-title" className="text-base font-bold text-content inline-flex items-center gap-2">
          <CalendarClock size={18} className={info.live ? 'text-success' : 'text-accent-cyan'} aria-hidden="true" />
          {'Speaking Hour'}
        </h2>
        {info.live ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success text-on-brand text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
            {`Live · until ${end}`}
          </span>
        ) : (
          <span className="text-sm font-semibold text-content-secondary tabular-nums">
            {`${start} · ${formatStartsIn(info.startsInMinutes)}`}
          </span>
        )}
      </div>

      <p className="text-sm text-content-secondary">
        {info.live
          ? 'People are here now. You will find a partner fast.'
          : `Every day ${start}–${end}. Come at this time to find a partner fast.`}
      </p>

      <div className="rounded-xl bg-surface-2 border border-border px-3 py-2.5 flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-content-secondary inline-flex items-center gap-1.5">
          <MessageCircle size={13} aria-hidden="true" />
          {info.live ? "Today's topic" : 'Next topic'}
        </span>
        <span className="text-sm font-semibold text-content">{info.topic.title}</span>
        <span className="text-sm text-content-secondary">{info.topic.questions[0]}</span>
      </div>

      {info.live && (
        <button type="button" className="btn-primary w-full" onClick={onJoin}>
          {'Join Speaking Hour'}
        </button>
      )}
    </section>
  );
}
