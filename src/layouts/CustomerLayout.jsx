import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CalendarCheck2, Compass, Globe, MapPin, Wallet } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { NotificationBell } from '../components/NotificationBell.jsx';
import { ProfileDropdown } from '../components/ProfileDropdown.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPkr } from '../utils/formatters.js';

export function CustomerLayout({ children }) {
  const { user, walletBalancePkr } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/dashboard', label: 'Explore Services', icon: Compass },
    { to: '/bookings', label: 'My Bookings', icon: CalendarCheck2 },
    { to: '/wallet', label: 'Sahulat Wallet', icon: Wallet },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="text-left focus:outline-none"
            >
              <BrandLogo />
            </button>
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition whitespace-nowrap ${
                        isActive
                          ? 'bg-[#0F766E]/10 text-[#0F766E]'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] whitespace-nowrap"
              >
                <Globe className="h-4 w-4" />
                Public Site
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>{user?.area || 'Karachi'}</span>
              <span className="text-slate-300">·</span>
              <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
                {formatPkr(walletBalancePkr)}
              </span>
            </div>

            <NotificationBell />
            <ProfileDropdown />
          </div>
        </div>

        {/* Mobile sub-nav */}
        <div className="flex md:hidden border-t border-slate-100 px-2 py-1.5 gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                    isActive ? 'bg-[#0F766E]/10 text-[#0F766E]' : 'text-slate-600'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
