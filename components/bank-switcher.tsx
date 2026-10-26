import Link from "next/link";
import { BANK_LIST, type BankId } from "@/lib/banks";

export function BankSwitcher({ current }: { current: BankId }) {
  return (
    <nav
      aria-label="Central bank"
      className="order-last flex w-full justify-center sm:order-none sm:w-auto"
    >
      <ul className="flex gap-0.5 rounded-full border border-black/5 bg-white/70 p-0.5 text-sm font-medium shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5">
        {BANK_LIST.map((bank) => (
          <li key={bank.id}>
            <Link
              href={bank.path}
              aria-current={bank.id === current ? "page" : undefined}
              title={bank.name}
              className="block rounded-full px-4 py-1.5 text-muted transition hover:text-foreground aria-[current=page]:bg-foreground aria-[current=page]:text-background"
            >
              {bank.shortName}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
