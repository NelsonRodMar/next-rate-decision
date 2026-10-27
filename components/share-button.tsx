"use client";

import { useEffect, useId, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import type { BankId } from "@/lib/banks";
import type { Share, ShareNetwork } from "@/lib/share";

const ITEM =
  "flex w-full items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-left transition hover:bg-black/5 dark:hover:bg-white/10";

// Each network's logo in one color, filled (24 × 24 viewBox).
const LOGOS: Record<ShareNetwork, string> = {
  x: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  linkedin:
    "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  telegram:
    "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z",
};

const ICON = "h-4 w-4 shrink-0";

// Phones and tablets get their own share sheet, which lists the apps the visitor uses.
const nativeShare = () =>
  typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches;

// A "Share" pill next to Remind me. On touch screens it opens the system share sheet;
// elsewhere a small menu to copy the link or share it on a social network.
export function ShareButton({ bank, share }: { bank: BankId; share: Share }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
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

  useEffect(() => {
    if (!copied) return;
    const reset = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(reset);
  }, [copied]);

  const onClick = () => {
    if (!open && nativeShare()) {
      // Cancelling the share sheet rejects; there's nothing to do then.
      navigator.share({ title: share.title, text: share.text, url: share.url }).catch(() => {});
      return;
    }
    setOpen((o) => !o);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(share.url);
      setCopied(true);
    } catch {}
  };

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menu}
        onClick={onClick}
        {...(!open && track("share_opened", { bank }))}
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
          <path d="M12 3v12" />
          <path d="m8 7 4-4 4 4" />
          <path d="M4 13v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6" />
        </svg>
        Share
      </button>
      {open && (
        <ul
          id={menu}
          className="absolute left-1/2 top-full z-20 mt-2 flex -translate-x-1/2 flex-col rounded-2xl border border-black/5 bg-white p-1.5 text-sm shadow-lg dark:border-white/10 dark:bg-zinc-900"
        >
          <li>
            <button
              type="button"
              onClick={copy}
              {...track("share_sent", { bank, network: "copy" })}
              className={ITEM}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className={ICON}
                aria-hidden
              >
                {copied ? (
                  <path d="M20 6 9 17l-5-5" />
                ) : (
                  <>
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </>
                )}
              </svg>
              <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
            </button>
          </li>
          {share.links.map(({ network, name, href }) => (
            <li key={network}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                {...track("share_sent", { bank, network })}
                className={ITEM}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className={ICON} aria-hidden>
                  <path d={LOGOS[network]} />
                </svg>
                {name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
