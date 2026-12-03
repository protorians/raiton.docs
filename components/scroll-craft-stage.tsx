"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { asset } from "@/lib/site";

type ScrollCraftApi = {
  destroy: () => void;
  layout?: () => void;
  read?: () => void;
};

declare global {
  interface Window {
    ScrollCraft?: {
      mount: (root: Element, options?: { lerp?: number }) => ScrollCraftApi;
      instances: ScrollCraftApi[];
    };
  }
}

let enginePromise: Promise<void> | null = null;

/** Charge le moteur scrollcraft une seule fois depuis /public/vendor. */
function loadEngine(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.ScrollCraft) return Promise.resolve();
  if (enginePromise) return enginePromise;

  enginePromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = asset("/vendor/scrollcraft.js");
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Le moteur de défilement n'a pas pu être chargé."));
    document.head.appendChild(script);
  });

  return enginePromise;
}

/**
 * Racine d'une zone pilotée par scrollcraft.
 *
 * Le moteur ne génère aucun DOM : il lit les attributs `data-sc-*` présents
 * dans les enfants et anime les états depuis une seule boucle rAF.
 */
export function ScrollCraftStage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let instance: ScrollCraftApi | null = null;
    let cancelled = false;

    void loadEngine()
      .then(() => {
        if (cancelled || !ref.current || !window.ScrollCraft) return;
        instance = window.ScrollCraft.mount(ref.current);
      })
      .catch(() => {
        // Sans moteur, le contenu reste visible : la mise en scène est un
        // enrichissement, pas une condition d'affichage.
      });

    return () => {
      cancelled = true;
      instance?.destroy();
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
