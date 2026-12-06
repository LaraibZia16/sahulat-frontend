import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../services/api.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const SocketContext = createContext(null);

const REALTIME_MODE =
  (import.meta.env.VITE_REALTIME_MODE || 'socket').toLowerCase() === 'polling'
    ? 'polling'
    : 'socket';
const POLL_INTERVAL_MS = 4000;

export function SocketProvider({ children }) {
  const { user, token, refreshMe } = useAuth();
  const { showToast } = useToast();
  const socketRef = useRef(null);
  const isSyncingRef = useRef(false);
  const seenNotificationIdsRef = useRef(new Set());
  const initializedSeenRef = useRef(false);

  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastBookingEvent, setLastBookingEvent] = useState(null);
  const [realtimeTick, setRealtimeTick] = useState(0);

  const syncNotifications = useCallback(
    async ({ notifyNew = false, emitTick = false } = {}) => {
      if (!token || !user) {
        setNotifications([]);
        setUnreadCount(0);
        return;
      }
      if (isSyncingRef.current) return;
      isSyncingRef.current = true;

      try {
        const { data } = await api.get('/notifications');
        const list = data.notifications || [];
        const nextUnread = data.unreadCount || 0;

        if (!initializedSeenRef.current) {
          for (const item of list) {
            seenNotificationIdsRef.current.add(item._id);
          }
          initializedSeenRef.current = true;
        } else {
          const fresh = [];
          for (const item of list) {
            if (!seenNotificationIdsRef.current.has(item._id)) {
              seenNotificationIdsRef.current.add(item._id);
              fresh.push(item);
            }
          }

          if (notifyNew && fresh.length > 0) {
            let needsProfileRefresh = false;
            let bookingNotice = null;

            for (const notif of fresh) {
              if (!notif.isRead) {
                showToast({
                  title: notif.title,
                  message: notif.message,
                  variant: 'info',
                });
              }
              if (notif.type === 'PROVIDER_VERIFICATION') {
                needsProfileRefresh = true;
              }
              if (
                notif.type === 'BOOKING_CREATED' ||
                notif.type === 'BOOKING_STATUS_CHANGED' ||
                notif.type === 'WALLET_REFUND'
              ) {
                bookingNotice = notif;
              }
            }

            if (needsProfileRefresh) {
              refreshMe();
            }
            if (bookingNotice) {
              setLastBookingEvent({
                bookingId: bookingNotice.relatedEntityId || '',
                type: bookingNotice.type,
                receivedAt: Date.now(),
              });
            }
          }
        }

        setNotifications(list);
        setUnreadCount(nextUnread);
        if (emitTick) {
          setRealtimeTick((t) => t + 1);
        }
      } catch {
        // Ignore transient fetch errors during background sync
      } finally {
        isSyncingRef.current = false;
      }
    },
    [token, user, showToast, refreshMe]
  );

  const syncNow = useCallback(async () => {
    await syncNotifications({
      notifyNew: REALTIME_MODE === 'polling',
      emitTick: true,
    });
  }, [syncNotifications]);

  useEffect(() => {
    seenNotificationIdsRef.current = new Set();
    initializedSeenRef.current = false;
    isSyncingRef.current = false;

    if (!token || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    syncNotifications({ notifyNew: false, emitTick: false });

    // Polling mode for Vercel serverless production (no persistent WebSocket/Socket.IO attempts)
    if (REALTIME_MODE === 'polling') {
      setConnected(true);

      const pollIfVisible = () => {
        if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
        syncNotifications({ notifyNew: true, emitTick: true });
      };

      const intervalId = window.setInterval(pollIfVisible, POLL_INTERVAL_MS);
      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          syncNotifications({ notifyNew: true, emitTick: true });
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        window.clearInterval(intervalId);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        setConnected(false);
      };
    }

    // Socket.IO real-time mode for local Node HTTP + Socket.IO server
    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;
    const sock = io(socketUrl, {
      auth: { token },
      transports: ['polling', 'websocket'],
      reconnectionAttempts: 5,
    });
    socketRef.current = sock;

    sock.on('connect', () => {
      setConnected(true);
      syncNotifications({ notifyNew: false, emitTick: true });
    });

    sock.on('disconnect', () => {
      setConnected(false);
    });

    sock.on('notification:new', (notif) => {
      const isDuplicate = seenNotificationIdsRef.current.has(notif._id);
      seenNotificationIdsRef.current.add(notif._id);

      setNotifications((prev) => [notif, ...prev.filter((n) => n._id !== notif._id)].slice(0, 50));
      if (!isDuplicate) {
        setUnreadCount((c) => c + 1);
        showToast({
          title: notif.title,
          message: notif.message,
          variant: 'info',
        });
      }
    });

    sock.on('booking:updated', (payload) => {
      setLastBookingEvent({ ...payload, receivedAt: Date.now() });
    });

    sock.on('booking:created', (payload) => {
      setLastBookingEvent({ bookingId: payload._id, ...payload, receivedAt: Date.now() });
    });

    sock.on('provider:verification_updated', () => {
      refreshMe();
    });

    const handleVisibilitySocket = () => {
      if (document.visibilityState === 'visible') {
        syncNotifications({ notifyNew: false, emitTick: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilitySocket);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilitySocket);
      sock.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [token, user?.id, syncNotifications, showToast, refreshMe]);

  const joinBookingRoom = useCallback((bookingId) => {
    if (REALTIME_MODE !== 'socket' || !socketRef.current || !bookingId) return;
    socketRef.current.emit('booking:join', { bookingId });
  }, []);

  const leaveBookingRoom = useCallback((bookingId) => {
    if (REALTIME_MODE !== 'socket' || !socketRef.current || !bookingId) return;
    socketRef.current.emit('booking:leave', { bookingId });
  }, []);

  const markAsRead = useCallback(async (notificationId) => {
    const { data } = await api.patch(`/notifications/${notificationId}/read`);
    setNotifications((prev) =>
      prev.map((n) => (n._id === notificationId ? data.notification : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const markAllAsRead = useCallback(async () => {
    await api.patch('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);

  return (
    <SocketContext.Provider
      value={{
        connected,
        realtimeMode: REALTIME_MODE,
        realtimeTick,
        notifications,
        unreadCount,
        lastBookingEvent,
        syncNotifications,
        syncNow,
        joinBookingRoom,
        leaveBookingRoom,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
}
