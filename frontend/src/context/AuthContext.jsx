import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch, clearSession, getStoredToken, getStoredUser, saveSession, updateStoredUser } from "../api/client";
import { getProfile } from "../api/profile";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = getStoredToken();
    const storedUser = getStoredUser();

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(storedUser);
      // Silently refresh user profile from backend
      getProfile()
        .then((profile) => {
          setUser(profile);
          updateStoredUser(profile);
          if (profile.themePreference === "dark" || profile.themePreference === "light") {
            document.documentElement.setAttribute("data-theme", profile.themePreference);
            localStorage.setItem("finsync_theme", profile.themePreference);
          }
        })
        .catch(() => {
          // 401 listener clears session if expired
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }

    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener("finsync:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("finsync:unauthorized", handleUnauthorized);
  }, []);

  const persistSession = (data, remember = true) => {
    const { token: newToken, ...userInfo } = data;
    saveSession(newToken, userInfo, remember);
    setToken(newToken);
    setUser(userInfo);
    if (userInfo.themePreference === "dark" || userInfo.themePreference === "light") {
      document.documentElement.setAttribute("data-theme", userInfo.themePreference);
      localStorage.setItem("finsync_theme", userInfo.themePreference);
    }
  };

  const login = async (identifier, password, remember = true) => {
    const data = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, email: identifier, password }),
    });
    persistSession(data, remember);
    return data;
  };

  const register = async (name, email, mobileNumber, password) => {
    const data = await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, mobileNumber, password }),
    });
    persistSession(data, true);
    return data;
  };

  const setUserProfile = (profile) => {
    setUser(profile);
    updateStoredUser(profile);
  };

  const logout = () => {
    clearSession();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, setUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
