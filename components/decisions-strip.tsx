import Link from "next/link";
import { Carousel } from "@/components/carousel";
import { Flag } from "@/components/flag";
import { track } from "@/lib/analytics";
import { BANK_LIST, type Bank, type BankId } from "@/lib/banks";
import { getNextDecision, type Decision } from "@/lib/polymarket";
import { THEMES } from "@/lib/theme";

function DecisionLink({ bank, d, from }: { bank: Bank; d: Decision; from: BankId }) {
  return (
    <Link
      href={bank.path}
      {...track("carousel_bank_clicked", { bank: bank.id, from_bank: from })}
      title={`${bank.name}: ${d.implied.label} at the ${d.meetingLabel} ${bank.committee} meeting`}
      className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-1.5 py-1.5 text-muted transition hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10"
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

// The other banks' next decisions in date order, sliding past in a carousel; each
// links to its page. The bank being viewed is left out: the page below covers it.
export async function DecisionsStrip({ current }: { current: BankId }) {
  const decisions = await Promise.all(
    // A bank whose market can't be loaded is left out rather than breaking the page.
    BANK_LIST.filter((bank) => bank.id !== current).map((bank) =>
      getNextDecision(bank.id).then(
        (d) => ({ bank, d }),
        () => null,
      ),
    ),
  );
  const others = decisions
    .filter((x) => x !== null)
    .sort((a, b) => a.d.announcementDate.localeCompare(b.d.announcementDate));

  return (
    // Full-bleed bordered row on phones; it sits in the header row on larger screens.
    <nav
      aria-label="Upcoming rate decisions"
      className="-mx-4 border-y border-black/5 sm:mx-0 sm:min-w-0 sm:flex-1 sm:border-0 dark:border-white/10"
    >
      <div className="flex items-center gap-2 px-4 py-2 text-sm sm:p-0">
        <span className="hidden shrink-0 pr-1 text-xs font-medium uppercase tracking-wider text-muted sm:block">
          Upcoming
        </span>
        <Carousel label="Other central banks">
          {others.map(({ bank, d }) => (
            // Equal widths on larger screens keep the row evenly spaced.
            <li key={bank.id} className="shrink-0 sm:w-52">
              <DecisionLink bank={bank} d={d} from={current} />
            </li>
          ))}
        </Carousel>
      </div>
    </nav>
  );
}
