import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getUnreadCount } from "../api/notifications";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { token } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await getUnreadCount();
      setUnreadCount(res?.unreadCount ?? 0);
    } catch {
      // ignore transient failures
    }
  }, [token]);

  useEffect(() => {
    refreshUnread();
    if (!token) return;
    const interval = setInterval(refreshUnread, 25000);
    return () => clearInterval(interval);
  }, [token, refreshUnread]);

  return (
    <NotificationContext.Provider value={{ unreadCount, setUnreadCount, refreshUnread }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationProvider");
  return ctx;
}
