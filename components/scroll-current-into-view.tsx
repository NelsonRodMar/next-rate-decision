"use client";

import { useEffect } from "react";

// Scrolls a horizontally overflowing list so its aria-current item is visible.
export function ScrollCurrentIntoView({ listId }: { listId: string }) {
  useEffect(() => {
    const list = document.getElementById(listId);
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current) return;
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [listId]);
  return null;
}
