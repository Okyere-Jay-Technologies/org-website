import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DEFAULT_THEME, THEME_KEY, resolveInitialTheme } from "@/lib/theme";

const ThemeContext = createContext({
  theme: DEFAULT_THEME,
  setTheme: () => {},
  toggleTheme: () => {},
});

function applyTheme(theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  document.body.classList.toggle("dark", theme === "dark");
}

export function ThemeProvider({ children }) {
  // The server always renders light. The pre-paint script has already applied
  // the saved theme to the document, so we read it back after mounting.
  const [theme, setThemeState] = useState(DEFAULT_THEME);

  useEffect(() => {
    setThemeState(resolveInitialTheme(document.documentElement.getAttribute("data-theme")));

    // Keep tabs in sync when the theme changes in another tab.
    const onStorage = (event) => {
      if (event.key !== THEME_KEY) return;
      const next = resolveInitialTheme(event.newValue);
      applyTheme(next);
      setThemeState(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = useCallback((value) => {
    const next = resolveInitialTheme(value);
    applyTheme(next);
    setThemeState(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage can be unavailable (private mode). The theme still applies for this visit.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
