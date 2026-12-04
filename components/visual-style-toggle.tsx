"use client";

import { useEffect, useState } from "react";
import { getMessages, type Locale } from "@/lib/i18n";
import {
  applyVisualStyle,
  readVisualStyle,
  VISUAL_STYLE_EVENT,
  type VisualStyle,
} from "@/lib/visual-style";

export function VisualStyleToggle({ locale }: { locale: Locale }) {
  const t = getMessages(locale).footer;
  const [style, setStyle] = useState<VisualStyle>("current");

  useEffect(() => {
    setStyle(readVisualStyle());
    const sync = () => setStyle(readVisualStyle());
    window.addEventListener(VISUAL_STYLE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(VISUAL_STYLE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const choose = (next: VisualStyle) => {
    setStyle(next);
    applyVisualStyle(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--faint)]">
        {t.visualStyle}
      </span>
      <div
        role="group"
        aria-label={t.visualStyleAria}
        className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--panel-solid)] p-0.5"
      >
        <button
          type="button"
          onClick={() => choose("current")}
          aria-pressed={style === "current"}
          className="rounded-[4px] px-2 py-1 text-[11px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--fg)] aria-pressed:bg-[var(--accent-soft)] aria-pressed:text-[var(--accent-strong)]"
        >
          {t.visualStyleCurrent}
        </button>
        <button
          type="button"
          onClick={() => choose("legacy")}
          aria-pressed={style === "legacy"}
          className="rounded-[4px] px-2 py-1 text-[11px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--fg)] aria-pressed:bg-[var(--accent-soft)] aria-pressed:text-[var(--accent-strong)]"
        >
          {t.visualStyleLegacy}
        </button>
      </div>
    </div>
  );
}
