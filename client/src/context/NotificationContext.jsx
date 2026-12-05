import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { notificationsApi } from '../services/api';
import { useAuth } from './AuthContext';

const NotificationContext = createContext({ unread: 0, refreshUnread: () => {}, setUnread: () => {} });
export const useNotifications = () => useContext(NotificationContext);

// Keeps the unread badge fresh (FR-10): fetches on mount and every 60 seconds.
export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(() => {
    notificationsApi.unreadCount().then((d) => setUnread(d.unreadCount)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    refreshUnread();
    const timer = setInterval(refreshUnread, 60000);
    return () => clearInterval(timer);
  }, [user, refreshUnread]);

  const value = useMemo(() => ({ unread, refreshUnread, setUnread }), [unread, refreshUnread]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
