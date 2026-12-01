"use client";

import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RaitonMark } from "@/components/raiton-mark";
import { getMessages, interpolate, localizePath } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n-client";
import { getLatestVersion } from "@/lib/versions";

/** Stores the last version whose notes were acknowledged. */
const STORAGE_KEY = "raiton-release-notes";
const FIRST_DELAY = 1100;
const AFTER_SPLASH_DELAY = 3400;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

function GlitchedMark() {
  return (
    <span className="release-notes__mark" aria-hidden="true">
      <span className="release-notes__mark-ghost release-notes__mark-ghost--rose">
        <RaitonMark gradientId="raiton-release-gradient-rose" />
      </span>
      <span className="release-notes__mark-ghost release-notes__mark-ghost--mint">
        <RaitonMark gradientId="raiton-release-gradient-mint" />
      </span>
      <span className="release-notes__mark-base">
        <RaitonMark gradientId="raiton-release-gradient" />
      </span>
    </span>
  );
}

/**
 * Release note plate for the first visit to a new version. It waits for the
 * splash to hand over, then holds the night: the mark glitches on the left,
 * the notes scroll on the right. Dismissing it records the version, so the
 * dialog returns only when a new latest version ships (or with `?release=1`).
 */
export function ReleaseNotesDialog() {
  const locale = useLocale();
  const messages = getMessages(locale);
  const copy = messages.releaseNotes;
  const version = getLatestVersion(locale);
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const dismiss = useCallback(() => {
    setOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY, version.id);
    } catch {
      /* storage can be unavailable in private contexts */
    }
  }, [version.id]);

  useEffect(() => {
    let seen: string | null = null;
    let forced = false;

    try {
      seen = localStorage.getItem(STORAGE_KEY);
      forced = /[?&]release=1(&|$)/.test(window.location.search);
    } catch {
      /* treat as unseen */
    }

    if (seen === version.id && !forced) return;

    // Never compete with the first-paint splash: wait for it to leave.
    const afterSplash = document.documentElement.dataset.splash === "on";
    const timer = window.setTimeout(
      () => setOpen(true),
      afterSplash ? AFTER_SPLASH_DELAY : FIRST_DELAY,
    );

    return () => window.clearTimeout(timer);
  }, [version.id]);

  useEffect(() => {
    if (!open) return;

    returnFocus.current = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((element) => element.offsetParent !== null);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (!panelRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
        return;
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 80);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      root.style.overflow = previousOverflow;
      returnFocus.current?.focus({ preventScroll: true });
    };
  }, [open, dismiss]);

  if (!open) return null;

  const releaseHref = localizePath(locale, `/docs/${version.id}/releases/`);

  return (
    <div
      className="release-notes"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={interpolate(copy.aria, { version: version.label })}
        aria-describedby="release-notes-summary"
        className="release-notes__panel"
      >
        <aside className="release-notes__brand">
          <span className="release-notes__scan" aria-hidden="true" />
          <span className="release-notes__tear" aria-hidden="true" />

          <div className="release-notes__brand-top" aria-hidden="true">
            <span className="release-notes__brand-label">
              {copy.channelLabel}
            </span>
            <span className="release-notes__brand-dot" />
          </div>

          <div className="release-notes__mark-wrap">
            <GlitchedMark />
          </div>

          <div className="release-notes__brand-bottom">
            <span className="release-notes__brand-rule" aria-hidden="true" />
            <p className="release-notes__brand-version">{version.label}</p>
            <p className="release-notes__brand-channel">
              {version.tag} · {copy.channel}
            </p>
          </div>
        </aside>

        <div className="release-notes__body">
          <button
            ref={closeRef}
            type="button"
            className="release-notes__close"
            aria-label={copy.closeAria}
            title={messages.common.close}
            onClick={dismiss}
          >
            <X aria-hidden="true" />
          </button>

          <div
            className="release-notes__scroll"
            role="region"
            aria-label={copy.kicker}
            tabIndex={0}
          >
            <p className="release-notes__eyebrow">
              <span className="release-notes__pulse" aria-hidden="true" />
              {copy.kicker}
            </p>

            <div className="release-notes__meta">
              <span className="release-notes__version-chip">{version.tag}</span>
              <span className="release-notes__meta-date">
                {interpolate(copy.released, { date: version.released })}
              </span>
            </div>

            <h2 id="release-notes-title" className="release-notes__title">
              {version.headline}
            </h2>
            <p id="release-notes-summary" className="release-notes__lede">
              {version.summary}
            </p>

            <div className="release-notes__divider" aria-hidden="true" />

            <p className="release-notes__section-label">{copy.highlights}</p>
            <ol className="release-notes__list">
              {version.highlights.map((highlight, index) => (
                <li key={highlight} className="release-notes__item">
                  <span className="release-notes__index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{highlight}</span>
                </li>
              ))}
            </ol>
          </div>

          <footer className="release-notes__footer">
            <Link
              href={releaseHref}
              className="release-notes__cta"
              onClick={dismiss}
            >
              {copy.readAll}
              <ArrowRight aria-hidden="true" />
            </Link>
            <div className="flex-auto"></div>
            {/*<span className="release-notes__hint">{copy.once}</span>*/}
            <button
              type="button"
              className="release-notes__dismiss"
              onClick={dismiss}
            >
              {copy.dismiss}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
