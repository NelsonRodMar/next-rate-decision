"use client";

import { useEffect, useId, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import type { BankId } from "@/lib/banks";
import type { ReminderLinks } from "@/lib/reminder";

const ITEM =
  "flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-left transition hover:bg-black/5 dark:hover:bg-white/10";

// A "Remind me" pill that opens a small menu of calendars to add the decision to.
// Clicking outside or pressing Escape closes it.
export function AddToCalendar({ bank, links }: { bank: BankId; links: ReminderLinks }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const options = [
    { name: "Google Calendar", calendar: "google", href: links.google, external: true },
    { name: "Outlook", calendar: "outlook", href: links.outlook, external: true },
    { name: "Apple Calendar & others (.ics)", calendar: "ics", href: links.ics, external: false },
  ];

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menu}
        onClick={() => setOpen((o) => !o)}
        {...(!open && track("reminder_opened", { bank }))}
        className="flex items-center gap-2 rounded-full border border-black/5 bg-white/70 px-4 py-2 text-sm font-medium text-zinc-600 shadow-sm backdrop-blur transition hover:text-foreground dark:border-white/10 dark:bg-white/5 dark:text-zinc-300"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        Remind me
      </button>
      {open && (
        <ul
          id={menu}
          className="absolute left-1/2 top-full z-20 mt-2 flex -translate-x-1/2 flex-col rounded-2xl border border-black/5 bg-white p-1.5 text-sm shadow-lg dark:border-white/10 dark:bg-zinc-900"
        >
          {options.map(({ name, calendar, href, external }) => (
            <li key={name}>
              <a
                href={href}
                {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                onClick={() => setOpen(false)}
                {...track("reminder_added", { bank, calendar })}
                className={ITEM}
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
