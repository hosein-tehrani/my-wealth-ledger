"use client";

import { useEffect } from "react";

/**
 * Theme handling (spec §85). Theme is a UI preference, so localStorage is fine.
 * Authentication never touches localStorage.
 */
const STORAGE_KEY = "fundbox-theme";

const script = `
(function () {
  try {
    var stored = localStorage.getItem('${STORAGE_KEY}');
    var system = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = stored ? stored === 'dark' : system;
    document.documentElement.classList.toggle('dark', dark);
  } catch (e) {}
})();
`;

export function ThemeScript() {
  // Runs before paint to avoid a flash of the wrong theme.
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}

export function applyTheme(theme: "light" | "dark" | "system") {
  const system = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = theme === "system" ? system : theme === "dark";
  document.documentElement.classList.toggle("dark", dark);
  if (theme === "system") localStorage.removeItem(STORAGE_KEY);
  else localStorage.setItem(STORAGE_KEY, theme);
}

export function readTheme(): "light" | "dark" | "system" {
  if (typeof window === "undefined") return "system";
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === "dark" || stored === "light" ? stored : "system";
}

/** Keeps "system" preference in sync when the OS theme changes. */
export function ThemeWatcher() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (!localStorage.getItem(STORAGE_KEY)) {
        document.documentElement.classList.toggle("dark", media.matches);
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return null;
}
