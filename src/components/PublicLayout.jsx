import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Menu, Search, ShieldCheck, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo.jsx';
import { ProfileDropdown } from './ProfileDropdown.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getHomePathForRole } from '../routes/ProtectedRoute.jsx';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About Us' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickTrack, setQuickTrack] = useState('');

  const handleFooterTrackSubmit = (e) => {
    e.preventDefault();
    const cleaned = quickTrack.trim().toUpperCase();
    if (!cleaned) return;
    setQuickTrack('');
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Sticky Public Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="shrink-0 focus:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2 text-sm font-semibold transition whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#0F766E]/10 text-[#0F766E]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <Link
                  to={getHomePathForRole(user.role)}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#134E4A] whitespace-nowrap shrink-0"
                >
                  Open Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <ProfileDropdown />
              </>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  Sign In
                </Link>
                <Link
                  to="/services"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134E4A] whitespace-nowrap shrink-0"
                >
                  Book a Service
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen ? (
          <div className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
            <nav className="flex flex-col space-y-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-[#0F766E]/10 text-[#0F766E]' : 'text-slate-700 hover:bg-slate-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {!user ? (
                <Link
                  to="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-2 rounded-xl border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-[#0F766E]"
                >
                  Sign In / Register
                </Link>
              ) : (
                <Link
                  to={getHomePathForRole(user.role)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-2 rounded-xl bg-[#0F766E] px-3 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Go to My Dashboard
                </Link>
              )}
            </nav>
          </div>
        ) : null}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Multi-Column Public Footer */}
      <footer className="border-t border-slate-200 bg-[#134E4A] text-teal-50">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-4">
              <BrandLogo dark />
              <p className="text-sm leading-relaxed text-teal-100/85 max-w-sm">
                One trusted marketplace for Karachi households — connecting families with
                CNIC-verified electricians, plumbers, doctors, tutors, and utility specialists.
              </p>
              <div className="flex items-center gap-2 text-xs text-teal-200">
                <ShieldCheck className="h-4 w-4 text-[#F59E0B] shrink-0" />
                <span>Verified ID checks · Non-PII public QR tracking</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-teal-200">
                <MapPin className="h-4 w-4 text-[#F59E0B] shrink-0" />
                <span>Serving 12 neighborhoods across Karachi, Pakistan</span>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                Explore
              </h3>
              <ul className="space-y-2 text-sm text-teal-100/85">
                <li>
                  <Link to="/" className="hover:text-white transition">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/services" className="hover:text-white transition">
                    All 17 Services
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-white transition">
                    About Sahulat
                  </Link>
                </li>
                <li>
                  <Link to="/faq" className="hover:text-white transition">
                    Policies &amp; FAQ
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-white transition">
                    Contact Support
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                For Accounts &amp; Providers
              </h3>
              <ul className="space-y-2 text-sm text-teal-100/85">
                <li>
                  <Link to="/auth" className="hover:text-white transition">
                    Customer Sign In / Register
                  </Link>
                </li>
                <li>
                  <Link to="/auth" className="hover:text-white transition">
                    Become a Verified Provider
                  </Link>
                </li>
                <li>
                  <Link to="/forgot-password" className="hover:text-white transition">
                    Reset Password
                  </Link>
                </li>
                <li>
                  <Link to="/faq" className="hover:text-white transition">
                    Refund &amp; Cancellation Rules
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                Quick Booking Tracker
              </h3>
              <p className="text-xs leading-relaxed text-teal-100/80">
                Enter your Sahulat tracking number (e.g. SH-2026-0001) to view real-time status
                without signing in.
              </p>
              <form onSubmit={handleFooterTrackSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-teal-300" />
                  <input
                    type="text"
                    value={quickTrack}
                    onChange={(e) => setQuickTrack(e.target.value)}
                    placeholder="SH-2026-0001"
                    aria-label="Tracking number"
                    className="w-full rounded-xl border border-white/20 bg-white/10 py-2 pl-8 pr-2.5 font-mono text-xs text-white placeholder:text-teal-200/70 focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#F59E0B] px-3 py-2 text-xs font-bold text-[#0F172A] hover:bg-amber-400 shrink-0"
                >
                  Track
                </button>
              </form>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 text-xs text-teal-200/80 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} Sahulat Marketplace · Built for reliable household,
              health, utility, and education bookings in Karachi.
            </p>
            <p>
              Payments on this platform operate through the simulated Sahulat Wallet for academic and
              demonstration verification.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
