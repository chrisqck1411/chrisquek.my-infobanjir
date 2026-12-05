import { browser } from "$app/environment";

export type Theme = "light" | "dark";

let theme = $state<Theme>("light");

/**
 * Sync the store with the pre-hydration value set by the inline script in
 * app.html (localStorage, falling back to prefers-color-scheme).
 */
export function initTheme(): void {
  if (!browser) return;
  const stored = localStorage.getItem("theme");
  theme =
    stored === "dark" || stored === "light"
      ? stored
      : matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  document.documentElement.dataset.theme = theme;
}

/** Current theme; reactive when read inside components/effects. */
export function getTheme(): Theme {
  return theme;
}

export function toggleTheme(): void {
  theme = theme === "light" ? "dark" : "light";
  if (browser) {
    localStorage.setItem("theme", theme);
    document.documentElement.dataset.theme = theme;
  }
}
