import Link from "next/link";
import { Flag } from "@/components/flag";
import { ScrollCurrentIntoView } from "@/components/scroll-current-into-view";
import { BANK_LIST, type BankId } from "@/lib/banks";
import { getNextDecision } from "@/lib/polymarket";
import { THEMES } from "@/lib/theme";

// Every bank's next decision in date order; each links to that bank's page.
export async function DecisionsStrip({ current }: { current: BankId }) {
  const decisions = await Promise.all(
    // A bank whose market can't be loaded is left out rather than breaking the page.
    BANK_LIST.map((bank) =>
      getNextDecision(bank.id).then(
        (d) => ({ bank, d }),
        () => null,
      ),
    ),
  );
  const upcoming = decisions
    .filter((x) => x !== null)
    .sort((a, b) => a.d.announcementDate.localeCompare(b.d.announcementDate));

  return (
    <nav aria-label="Upcoming rate decisions" className="border-y border-black/5 dark:border-white/10">
      <ul
        id="upcoming-decisions"
        className="relative mx-auto flex w-full max-w-5xl snap-x items-center gap-1 overflow-x-auto px-4 py-2 text-sm [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        <li aria-hidden className="hidden shrink-0 pr-2 text-xs font-medium uppercase tracking-wider text-muted sm:block">
          Upcoming
        </li>
        {upcoming.map(({ bank, d }) => (
          <li key={bank.id} className="shrink-0 snap-start">
            <Link
              href={bank.path}
              aria-current={bank.id === current ? "page" : undefined}
              title={`${bank.name}: ${d.implied.label} at the ${d.meetingLabel} ${bank.committee} meeting`}
              className="flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-muted transition hover:bg-black/5 hover:text-foreground aria-[current=page]:bg-black/5 aria-[current=page]:text-foreground dark:hover:bg-white/10 dark:aria-[current=page]:bg-white/10"
            >
              <span className="tabular-nums">{d.meetingShortLabel.replace(/, \d{4}$/, "")}</span>
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <Flag code={bank.flag} />
                {bank.shortName}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${THEMES[d.implied.direction].badge}`}
              >
                {d.implied.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <ScrollCurrentIntoView listId="upcoming-decisions" />
    </nav>
  );
}
