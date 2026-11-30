import { announcementTime, meetingName, type Bank } from "@/lib/banks";
import type { MeetingYear } from "@/lib/meeting-dates";
import type { Direction } from "@/lib/polymarket";
import { CARD, THEMES } from "@/lib/theme";

// The bank's meetings still to come this year and next, as its calendar lists them: a
// page of a calendar each, by year, the next one marked in the color of its forecast.
// Past decisions are in the track record. Hidden when the bank's dates can't be read.
export function MeetingDates({
  bank,
  years,
  direction,
}: {
  bank: Bank;
  years: MeetingYear[];
  direction: Direction; // the next meeting's forecast
}) {
  if (years.length === 0) return null;
  const twoDays = years.some(({ meetings }) => meetings.some((m) => m.days.includes("–")));

  return (
    <section aria-labelledby="dates-heading" className={`${CARD} gap-5`}>
      <div className="flex flex-col gap-1">
        <h2 id="dates-heading" className="text-base font-semibold tracking-tight">
          Next {meetingName(bank)} meeting dates
        </h2>
        <p className="text-sm text-muted">
          As {bank.article ? `${bank.article} ` : ""}
          {bank.name}&apos;s calendar lists them. Decisions are announced{" "}
          {announcementTime(bank)}
          {twoDays ? ", on the last day of the meeting" : ""}.
        </p>
      </div>

      {years.map(({ year, meetings }) => (
        <div key={year} className="flex w-full flex-col gap-3">
          <h3 className="flex items-center gap-3 text-xs font-medium text-muted">
            {year}
            <span aria-hidden className="h-px flex-1 bg-black/5 dark:bg-white/10" />
          </h3>
          <ol className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
            {meetings.map((m) => (
              <li
                key={m.decisionDay}
                className={`relative flex flex-col items-center rounded-2xl px-2 pb-2.5 pt-3 ${
                  m.next
                    ? "bg-zinc-100 ring-1 ring-black/10 dark:bg-white/10 dark:ring-white/20"
                    : "bg-zinc-50 dark:bg-white/5"
                }`}
              >
                {m.next && (
                  <span
                    className={`absolute -top-2 rounded-full px-2 py-px text-[10px] font-semibold uppercase tracking-wider ${THEMES[direction].badge}`}
                  >
                    Next
                  </span>
                )}
                <time dateTime={m.decisionDay} className="flex flex-col items-center">
                  <span className="sr-only">{m.label}</span>
                  <span
                    aria-hidden
                    className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted"
                  >
                    {m.month}
                  </span>
                  <span aria-hidden className="text-2xl font-semibold tracking-tight">
                    {m.days}
                  </span>
                </time>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
