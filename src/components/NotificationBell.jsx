import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext.jsx';
import { formatDateTime } from '../utils/formatters.js';

export function NotificationBell({ dark = false }) {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
          dark
            ? 'border-white/15 bg-white/10 text-white hover:bg-white/15'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
        }`}
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="tabular-nums absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F59E0B] px-1 text-[11px] font-bold text-[#0F172A]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg z-50">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h4 className="font-display text-sm font-bold text-[#0F172A]">Notifications</h4>
              <p className="text-xs text-slate-500">
                {unreadCount} unread update{unreadCount === 1 ? '' : 's'}
              </p>
            </div>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#0F766E] hover:bg-teal-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-500">
                No notifications yet. Live updates appear here automatically.
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={async () => {
                    if (!item.isRead) {
                      await markAsRead(item._id);
                    }
                    setOpen(false);
                    if (item.relatedRoute) {
                      navigate(item.relatedRoute);
                    }
                  }}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${
                    item.isRead ? 'bg-white' : 'bg-teal-50/40'
                  }`}
                >
                  <span className="mt-1.5 shrink-0">
                    {!item.isRead ? (
                      <Circle className="h-2.5 w-2.5 fill-[#0F766E] text-[#0F766E]" />
                    ) : (
                      <Circle className="h-2.5 w-2.5 text-slate-300" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0F172A]">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{item.message}</p>
                    <p className="mt-1 font-mono text-[11px] text-slate-400">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
