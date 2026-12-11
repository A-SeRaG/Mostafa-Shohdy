import { getLocale, getTranslations } from "next-intl/server";
import { formatTime } from "@/lib/format";

export type SlotRow = { weekday: number; start_time: string; duration_minutes: number };

export async function SlotList({ slots }: { slots: SlotRow[] }) {
  const locale = await getLocale();
  const t = await getTranslations();
  const days = t.raw("weekdays") as string[];
  const sorted = [...slots].sort(
    (a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time),
  );

  return (
    <ul className="space-y-1 text-sm">
      {sorted.map((s) => (
        <li key={`${s.weekday}-${s.start_time}`}>
          {days[s.weekday]} · {formatTime(s.start_time, locale)} ·{" "}
          {t("common.minutes", { count: s.duration_minutes })}
        </li>
      ))}
    </ul>
  );
}
