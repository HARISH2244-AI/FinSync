import { createContext, useContext, useEffect, useState } from "react";
import { updatePreferences } from "../api/profile";
import { getStoredToken } from "../api/client";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem("finsync_theme");
    if (saved === "dark" || saved === "light") return saved;
    return "light";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("finsync_theme", theme);
  }, [theme]);

  const setTheme = async (nextTheme, syncRemote = true) => {
    const resolved = nextTheme === "dark" ? "dark" : "light";
    setThemeState(resolved);
    if (syncRemote && getStoredToken()) {
      try {
        await updatePreferences({ themePreference: resolved });
      } catch {
        // non-blocking preference sync
      }
    }
  };

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark", true);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
