import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Globe, LayoutDashboard, LogOut, Settings, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getHomePathForRole } from '../routes/ProtectedRoute.jsx';

export function ProfileDropdown({ dark = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  if (!user) return null;

  const dashboardPath = getHomePathForRole(user.role);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition ${
          dark
            ? 'border-white/15 bg-white/10 text-white hover:bg-white/15'
            : 'border-slate-200 bg-white text-[#0F172A] hover:bg-slate-50'
        }`}
      >
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.fullName}
            className="h-7 w-7 rounded-full object-cover border border-slate-200 shrink-0"
          />
        ) : (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-xs font-bold text-white">
            {user.fullName?.charAt(0)?.toUpperCase() || <User className="h-3.5 w-3.5" />}
          </div>
        )}
        <div className="hidden sm:block leading-tight min-w-0">
          <p className="max-w-[120px] truncate text-xs font-semibold">{user.fullName}</p>
          <p className={`text-[11px] ${dark ? 'text-teal-200' : 'text-slate-500'}`}>{user.role}</p>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          } ${dark ? 'text-teal-200' : 'text-slate-400'}`}
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg z-50 text-[#0F172A]"
        >
          <div className="border-b border-slate-100 px-3 py-2.5">
            <p className="truncate text-sm font-bold text-[#0F172A]">{user.fullName}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <span className="mt-1 inline-block rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
              {user.role} Account
            </span>
          </div>

          <div className="py-1 space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                navigate(dashboardPath);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#0F766E]"
            >
              <LayoutDashboard className="h-4 w-4 text-[#0F766E]" />
              <span>Workspace Dashboard</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                navigate('/profile');
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#0F766E]"
            >
              <Settings className="h-4 w-4 text-[#0F766E]" />
              <span>My Profile &amp; Settings</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                navigate('/');
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#0F766E]"
            >
              <Globe className="h-4 w-4 text-[#0F766E]" />
              <span>Public Website</span>
            </button>
          </div>

          <div className="border-t border-slate-100 pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                setOpen(false);
                await logout();
                navigate('/auth');
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
