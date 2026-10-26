import Link from "next/link";
import { Carousel } from "@/components/carousel";
import { Flag } from "@/components/flag";
import { BANK_LIST, type Bank, type BankId } from "@/lib/banks";
import { getNextDecision, type Decision } from "@/lib/polymarket";
import { THEMES } from "@/lib/theme";

function DecisionLink({ bank, d, current }: { bank: Bank; d: Decision; current: boolean }) {
  return (
    <Link
      href={bank.path}
      aria-current={current ? "page" : undefined}
      title={`${bank.name}: ${d.implied.label} at the ${d.meetingLabel} ${bank.committee} meeting`}
      className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-1.5 py-1.5 text-muted transition hover:bg-black/5 hover:text-foreground aria-[current=page]:bg-black/5 aria-[current=page]:text-foreground dark:hover:bg-white/10 dark:aria-[current=page]:bg-white/10"
    >
      <span className="tabular-nums">{d.meetingShortLabel.replace(/, \d{4}$/, "")}</span>
      <span className="flex items-center gap-1.5 font-semibold text-foreground">
        <Flag code={bank.flag} />
        {bank.shortName}
      </span>
      <span
        className={`rounded-full px-1.5 py-0.5 text-[11px] font-medium ${THEMES[d.implied.direction].badge}`}
      >
        {d.implied.label}
      </span>
    </Link>
  );
}

// Every bank's next decision in date order, each linking to its page. The bank being
// viewed stays pinned at the start; the others slide past in a carousel.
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
  const pinned = upcoming.find((x) => x.bank.id === current);
  const others = upcoming.filter((x) => x.bank.id !== current);

  return (
    <nav aria-label="Upcoming rate decisions" className="border-y border-black/5 dark:border-white/10">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 py-2 text-sm sm:px-6">
        <span className="hidden shrink-0 pr-1 text-xs font-medium uppercase tracking-wider text-muted sm:block">
          Upcoming
        </span>
        {pinned && (
          <>
            <div className="shrink-0">
              <DecisionLink {...pinned} current />
            </div>
            <span aria-hidden className="h-5 w-px shrink-0 bg-black/10 dark:bg-white/15" />
          </>
        )}
        <Carousel label="Other central banks">
          {others.map(({ bank, d }) => (
            // Equal widths on larger screens keep the row evenly spaced.
            <li key={bank.id} className="shrink-0 sm:w-52">
              <DecisionLink bank={bank} d={d} current={false} />
            </li>
          ))}
        </Carousel>
      </div>
    </nav>
  );
}
