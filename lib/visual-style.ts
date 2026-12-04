export const VISUAL_STYLE_KEY = "raiton-visual-style";

export type VisualStyle = "current" | "legacy";

export const VISUAL_STYLE_EVENT = "raiton:visual-style";

/** Read the persisted visual style. Defaults to the current flat style. */
export function readVisualStyle(): VisualStyle {
  if (typeof window === "undefined") return "current";
  try {
    return window.localStorage.getItem(VISUAL_STYLE_KEY) === "legacy" ? "legacy" : "current";
  } catch {
    return "current";
  }
}

/** Apply a visual style to <html> and remember it for the next visit. */
export function applyVisualStyle(style: VisualStyle) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("legacy-visual", style === "legacy");
  try {
    window.localStorage.setItem(VISUAL_STYLE_KEY, style);
  } catch {
    /* storage can be unavailable in private mode */
  }
  window.dispatchEvent(new CustomEvent(VISUAL_STYLE_EVENT, { detail: style }));
}
