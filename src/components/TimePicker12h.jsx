import { from24h, to24h } from '../utils/timeFormat';

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = ['00', '15', '30', '45'];

export default function TimePicker12h({ value, onChange, label }) {
  const { hour12, minute, period } = from24h(value || '20:00');
  const minuteOptions = MINUTES.includes(minute) ? MINUTES : [minute, ...MINUTES].sort();

  const update = (nextH, nextM, nextP) => {
    onChange(to24h(nextH, nextM, nextP));
  };

  return (
    <div>
      {label && <label className="block text-xs font-extrabold mb-1">{label}</label>}
      <div className="flex items-center gap-1" dir="ltr">
        <select
          value={hour12}
          onChange={(e) => update(Number(e.target.value), minute, period)}
          aria-label={`${label || 'Time'} hour`}
          className="border-2 border-[var(--ink)] rounded-xl px-2 py-2 bg-[var(--paper-sm)] font-bold text-xs"
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span className="font-extrabold text-sm">:</span>
        <select
          value={minute}
          onChange={(e) => update(hour12, e.target.value, period)}
          aria-label={`${label || 'Time'} minute`}
          className="border-2 border-[var(--ink)] rounded-xl px-2 py-2 bg-[var(--paper-sm)] font-bold text-xs"
        >
          {minuteOptions.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={period}
          onChange={(e) => update(hour12, minute, e.target.value)}
          aria-label={`${label || 'Time'} AM/PM`}
          className="border-2 border-[var(--ink)] rounded-xl px-2 py-2 bg-[#FBBC04] text-[#231f2e] font-extrabold text-xs"
        >
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </div>
    </div>
  );
}
