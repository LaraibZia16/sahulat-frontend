import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';

const KARACHI_NEIGHBORHOODS = [
  'DHA',
  'Clifton',
  'PECHS',
  'Gulshan-e-Iqbal',
  'Gulistan-e-Johar',
  'North Nazimabad',
  'Nazimabad',
  'FB Area',
  'Saddar',
  'Malir',
  'Korangi',
  'Lyari',
];

const ECOSYSTEM_PILLARS = [
  {
    role: 'Customers & Households',
    desc: 'Browse transparent PKR rate bands, check live provider slot availability in Asia/Karachi time, pay cleanly with Sahulat Wallet, and rate completed visits.',
    icon: Users,
  },
  {
    role: 'Verified Service Providers',
    desc: 'Onboard with CNIC and trade/medical credentials, control weekly availability and blocked days, update arrival milestones live, and track settled earnings.',
    icon: UserCheck,
  },
  {
    role: 'Admin Oversight',
    desc: 'Inspect protected verification documents, approve or reject applications with mandatory reasons, audit statusHistory timelines, and export CSV/PDF reports.',
    icon: Building2,
  },
];

export function AboutPage() {
  return (
    <PublicLayout>
      {/* Header Banner */}
      <section className="border-b border-teal-200/70 bg-[#E6F4F1]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              <Sparkles className="h-4 w-4 text-[#F59E0B]" />
              About Sahulat
            </span>
            <h1 className="font-display text-3xl font-extrabold text-[#134E4A] sm:text-4xl">
              Bringing Verified Accountability to Everyday Home &amp; Health Services in Karachi
            </h1>
            <p className="text-base leading-relaxed text-slate-700">
              Finding a reliable electrician, a qualified home-visit doctor, or a trustworthy tutor
              in Karachi shouldn&apos;t rely on word-of-mouth guesswork. Sahulat unites discovery,
              CNIC verification, live slot scheduling, and transparent PKR pricing in one workspace.
            </p>
          </div>
        </div>
      </section>

      {/* Story, Mission, Vision */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 space-y-12">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">Our Story</p>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Built for Real Neighborhood Needs
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Across Karachi&apos;s diverse neighborhoods, households juggle separate contacts for
              appliance repairs, utility bills, nursing care, and home tuition — often without
              upfront estimates or proof of identity. Sahulat organizes all 17 essential services
              under verified standards.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">Our Mission</p>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Safe, Traceable Service Bookings
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Ensure every doorstep booking is backed by verified provider credentials, an
              append-only status history, fair late-cancellation rules, and real customer review
              accountability.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">Our Vision</p>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Empowering Local Skilled Professionals
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Help independent technicians, paramedics, and educators build verifiable digital
              reputations, manage schedules cleanly, and grow predictable household demand across
              the city.
            </p>
          </div>
        </div>

        {/* Three-Sided Ecosystem */}
        <div className="space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Platform Architecture
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A]">
              How Our Three-Sided Marketplace Connects Everyone
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {ECOSYSTEM_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.role}
                  className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E] border border-teal-200">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A]">{item.role}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Verification & Trust Process */}
        <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                <ShieldCheck className="h-4 w-4" />
                <span>Verification &amp; Trust</span>
              </div>
              <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
                How Providers Earn the Verified Badge
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Sahulat strictly separates customer bookings from unverified signups. No provider
                appears in customer booking results until their documentation passes Admin review.
              </p>

              <ul className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                  <span>
                    <strong>1. Encrypted Protected Upload:</strong> Providers upload CNIC,
                    diplomas, or PMDC certificates verified via magic-byte validation.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                  <span>
                    <strong>2. Admin Inspection &amp; Audit:</strong> Admins inspect protected
                    documents via authenticated endpoints and record approval or rejection reasons.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    <strong>3. Verified Badge Activation:</strong> Approved providers receive a
                    notification and display the green Verified badge marketplace-wide.
                  </span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-teal-200 bg-[#F8FAFC] p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                <MapPin className="h-4 w-4" />
                <span>Karachi Neighborhood Coverage</span>
              </div>
              <p className="text-xs text-slate-600">
                Filter services and provider availability across 12 major Karachi zones:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {KARACHI_NEIGHBORHOODS.map((area) => (
                  <Link
                    key={area}
                    to={`/services?area=${encodeURIComponent(area)}`}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] transition text-center"
                  >
                    {area}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* CTAs */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-[#134E4A] p-7 text-white">
          <div>
            <h2 className="font-display text-xl font-extrabold">
              Explore 17 Verified Household, Health, Utility &amp; Education Services
            </h2>
            <p className="mt-1 text-sm text-teal-100/90">
              See transparent PKR ranges or create your account in under a minute.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#134E4A] hover:bg-teal-50"
            >
              Browse Services
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/contact"
              className="rounded-xl bg-[#F59E0B] px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-amber-400"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
