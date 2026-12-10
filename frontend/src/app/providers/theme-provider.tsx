import { createContext, useContext, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from "react";

type ColorScheme = "light" | "dark";
type Theme = ColorScheme | "system";

type ThemeContextValue = {
  resolvedTheme: ColorScheme;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const systemPreference = "(prefers-color-scheme: dark)";

function subscribeToSystemTheme(notify: () => void) {
  const preference = window.matchMedia(systemPreference);
  preference.addEventListener("change", notify);
  return () => preference.removeEventListener("change", notify);
}

function readSystemTheme(): ColorScheme {
  return window.matchMedia(systemPreference).matches ? "dark" : "light";
}

export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "vite-ui-theme",
}: {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
}) {
  const [theme, updateTheme] = useState<Theme>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "dark" || saved === "light" || saved === "system") return saved;
    } catch {
      // The theme remains usable if storage is unavailable.
    }
    return defaultTheme;
  });
  const systemTheme = useSyncExternalStore<ColorScheme>(subscribeToSystemTheme, readSystemTheme, () => "dark");
  const resolvedTheme = theme === "system" ? systemTheme : theme;

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", resolvedTheme === "light");
    root.classList.toggle("dark", resolvedTheme === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolvedTheme === "light" ? "#f5f1ec" : "#16130f");
    return () => {
      root.classList.remove("light");
      root.classList.add("dark");
    };
  }, [resolvedTheme]);

  function setTheme(nextTheme: Theme) {
    updateTheme(nextTheme);
    try {
      window.localStorage.setItem(storageKey, nextTheme);
    } catch {
      // Changes still apply to the current workspace.
    }
  }

  return <ThemeContext value={{ resolvedTheme, setTheme }}>{children}</ThemeContext>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
}
