import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";
const listeners = new Set<() => void>();

/** What the page shows now. index.html sets it before first paint, from the saved choice or the OS. */
export function currentTheme(): Theme {
  if (document.documentElement.dataset.theme === "dark") return "dark";

  return "light";
}

/** Shows `theme` and remembers it for next time. */
export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // A blocked store: the choice lasts until the tab closes.
  }
  listeners.forEach((listener) => listener());
}

export function toggleTheme() {
  if (currentTheme() === "dark") setTheme("light");
  else setTheme("dark");
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => "light");
}
