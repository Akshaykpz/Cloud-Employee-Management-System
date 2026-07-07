import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from './api';
import { getToken, isAuthenticated, getStoredUser } from './auth';

const NotificationContext = createContext(null);

/**
 * NotificationProvider
 *
 * Manages the SSE connection and local notification state for both Admin and Employee.
 * Re-initialises automatically when the logged-in user changes (e.g. after logout/login).
 * Wrap <App> (or the authenticated portion) with this provider.
 */
export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [connected, setConnected] = useState(false);
  // Track the current userId so we re-init when it changes
  const [userId, setUserId] = useState(() => getStoredUser()?.id ?? getStoredUser()?._id ?? null);

  const esRef = useRef(null);
  const reconnectTimer = useRef(null);

  // Derived: number of unread notifications
  const unreadCount = notifications.filter((n) => !n.readAt).length;

  // ── Helpers ────────────────────────────────────────────────────────────────
  const closeSSE = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
    setConnected(false);
  }, []);

  // ── Fetch initial list from REST ──────────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated()) return;
    try {
      const res = await api.get('/notifications?limit=50');
      setNotifications(res.data);
    } catch {
      // Silently ignore
    }
  }, []);

  // ── Open SSE connection ───────────────────────────────────────────────────
  const connect = useCallback(() => {
    if (!isAuthenticated()) return;
    if (esRef.current) return; // Already connected

    const token = getToken();
    const url = `/api/notifications/stream?token=${encodeURIComponent(token)}`;

    const es = new EventSource(url);
    esRef.current = es;

    es.addEventListener('connected', () => {
      setConnected(true);
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
    });

    es.addEventListener('notification', (e) => {
      try {
        const incoming = JSON.parse(e.data);
        setNotifications((prev) => {
          if (prev.some((n) => String(n._id) === String(incoming._id))) return prev;
          return [incoming, ...prev].slice(0, 50);
        });
      } catch {
        /* ignore malformed data */
      }
    });

    es.onerror = () => {
      setConnected(false);
      es.close();
      esRef.current = null;
      // Reconnect after 5 s
      reconnectTimer.current = setTimeout(() => {
        if (isAuthenticated()) connect();
      }, 5000);
    };
  }, []);

  // ── Sync userId whenever storage changes (login / logout from another tab) ─
  useEffect(() => {
    const syncUser = () => {
      const user = getStoredUser();
      const id = user?.id ?? user?._id ?? null;
      setUserId(id);
    };
    window.addEventListener('storage', syncUser);
    return () => window.removeEventListener('storage', syncUser);
  }, []);

  // ── Lifecycle: reconnect whenever userId changes ───────────────────────────
  useEffect(() => {
    // Tear down any existing connection + clear old notifications
    closeSSE();
    setNotifications([]);

    if (!userId || !isAuthenticated()) return;

    fetchNotifications();
    connect();

    return closeSSE;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // ── Actions exposed to consumers ──────────────────────────────────────────
  const markRead = useCallback(async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (String(n._id) === String(id) ? { ...n, readAt: new Date().toISOString() } : n))
      );
    } catch {
      /* ignore */
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() }))
      );
    } catch {
      /* ignore */
    }
  }, []);

  /**
   * Call this after login to re-trigger the effect with the new user.
   */
  const reinit = useCallback(() => {
    const user = getStoredUser();
    const id = user?.id ?? user?._id ?? null;
    setUserId(id);
  }, []);

  /**
   * Call this on logout to tear down the SSE and clear state.
   */
  const reset = useCallback(() => {
    closeSSE();
    setNotifications([]);
    setUserId(null);
  }, [closeSSE]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        connected,
        markRead,
        markAllRead,
        fetchNotifications,
        reinit,
        reset,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

/** Hook to consume the notification context */
export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside <NotificationProvider>');
  return ctx;
}
