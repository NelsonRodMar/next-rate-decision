import type { Metadata } from "next";
import Link from "next/link";
import { Flag } from "@/components/flag";
import { Logo } from "@/components/logo";
import { MoneyPrinter } from "@/components/money-printer";
import { track } from "@/lib/analytics";
import { BANK_LIST } from "@/lib/banks";
import { SITE_NAME } from "@/lib/site";
import { THEMES } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Page not found",
};

// Money green, like the printer: printing money is as dovish as it gets.
const money = THEMES.cut;
const DIGIT = `bg-gradient-to-br bg-clip-text text-8xl font-bold tracking-tight text-transparent sm:text-9xl ${money.text}`;
const SONG_URL = "https://youtu.be/gVambSlvyg0";

// The 404 page: the zero in "404" is a money printer going brrr (press it to print
// more), a few jokes about it, then a way back to each bank's page.
export default function NotFound() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl justify-center px-4 py-5 sm:justify-start sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg font-semibold tracking-tight transition hover:opacity-80"
        >
          <Logo className="h-8 w-8" />
          {SITE_NAME}
        </Link>
      </header>

      <main className="relative flex flex-1 flex-col items-center justify-center gap-8 px-4 pb-24 text-center">
        <div
          aria-hidden
          className={`pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[24rem] w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl sm:h-[36rem] sm:w-[36rem] ${money.glow}`}
        />
        <span className="animate-fade-up rounded-full bg-zinc-100 px-4 py-1.5 text-sm font-medium text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
          Error 404 · Printer jammed
        </span>

        <div className="flex flex-col items-center gap-4">
          <div className="flex animate-fade-up items-center gap-3 pb-6 [animation-delay:80ms] sm:gap-5">
            <span className="sr-only">404</span>
            <span aria-hidden className={DIGIT}>
              4
            </span>
            <MoneyPrinter />
            <span aria-hidden className={DIGIT}>
              4
            </span>
          </div>
          <h1 className="animate-fade-up text-2xl font-semibold tracking-tight [animation-delay:160ms] sm:text-3xl">
            Money printer go brrr, page go 404
          </h1>
          <p className="max-w-md animate-fade-up text-zinc-600 [animation-delay:240ms] dark:text-zinc-300">
            Central banks have printed trillions, yet nobody ever printed this page.
            It was probably inflated away.
          </p>
          <a
            href={SONG_URL}
            {...track("anthem_played")}
            target="_blank"
            rel="noopener noreferrer"
            className="animate-fade-up text-sm font-medium text-emerald-700 underline decoration-emerald-700/30 underline-offset-4 transition [animation-delay:280ms] hover:decoration-emerald-700 dark:text-emerald-300 dark:decoration-emerald-300/30"
          >
            ♪ Play the official anthem of the printer
          </a>
        </div>

        <nav
          aria-label="Central banks"
          className="flex animate-fade-up flex-col items-center gap-3 [animation-delay:320ms]"
        >
          <p className="text-sm text-muted">Check where rates are heading instead:</p>
          <ul className="flex max-w-md flex-wrap justify-center gap-2 sm:max-w-xl">
            {BANK_LIST.map((bank) => (
              <li key={bank.id}>
                <Link
                  href={bank.path}
                  {...track("not_found_bank_clicked", { bank: bank.id })}
                  title={bank.name}
                  className="flex items-center gap-2 rounded-full border border-black/5 bg-white/70 px-3.5 py-2 text-sm font-medium shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:shadow dark:border-white/10 dark:bg-white/5"
                >
                  <Flag code={bank.flag} />
                  {bank.shortName}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <Link
          href="/"
          className="animate-fade-up rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition [animation-delay:400ms] hover:opacity-85"
        >
          Back to the home page
        </Link>
      </main>
    </>
  );
}
