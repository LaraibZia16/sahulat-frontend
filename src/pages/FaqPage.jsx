import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, HelpCircle, Search, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';

// Accurately structured from backend/data/sahulat_policies_faq.md
const FAQ_SECTIONS = [
  {
    category: 'Refunds',
    items: [
      {
        q: 'When am I eligible for a full 100% refund?',
        a: 'You receive a full refund if the assigned provider does not arrive within 60 minutes of your booked time slot (No-show), or if a paid booking is cancelled at least 2 hours in advance.',
      },
      {
        q: 'What happens if work is left incomplete?',
        a: 'You may request a partial refund of up to 50% if a job is left incomplete, subject to review by Sahulat support within 48 hours.',
      },
      {
        q: 'How long do refunds take and is there a deadline?',
        a: 'Completed and rated bookings are non-refundable after 7 days. Approved refunds return to your original payment method within 3–5 working days (Raast or mobile wallets) or up to 7 days for cards. Sahulat Wallet refunds credit immediately.',
      },
    ],
  },
  {
    category: 'Cancellations & Rescheduling',
    items: [
      {
        q: 'Can I cancel or reschedule for free?',
        a: 'Yes. Cancellation or rescheduling is completely free up to 2 hours before your booked time slot.',
      },
      {
        q: 'What is the late cancellation fee?',
        a: 'Cancelling less than 2 hours before the slot incurs a PKR 200 late cancellation fee for Home Services, and PKR 0 (free) for Health or Education services.',
      },
    ],
  },
  {
    category: 'Pricing',
    items: [
      {
        q: 'How are service prices calculated?',
        a: 'Sahulat displays an official minimum–maximum PKR price range for each service. A baseline quote inside this range is confirmed prior to starting work.',
      },
      {
        q: 'Can a provider charge above the confirmed quote?',
        a: 'No. Charging above the confirmed quote without authorization is strictly against Sahulat policy and should be reported immediately through our Contact page.',
      },
    ],
  },
  {
    category: 'Payments & Sahulat Wallet',
    items: [
      {
        q: 'Which payment methods are documented under Sahulat policy?',
        a: 'Sahulat policy covers Raast, JazzCash, Easypaisa, debit/credit cards, Sahulat Wallet, and cash on service. On this platform build, digital payments operate through the simulated Sahulat Wallet with idempotent receipts.',
      },
      {
        q: 'What if money was deducted during a failed payment?',
        a: 'If funds are deducted on a failed payment, the transaction is auto-reversed within 24 hours; otherwise human support escalates the case.',
      },
    ],
  },
  {
    category: 'Safety & Support',
    items: [
      {
        q: 'How do I know a provider has been verified?',
        a: 'Only specialists who pass Admin CNIC and qualification checks receive the green Verified Provider badge and appear in booking selections.',
      },
      {
        q: 'Can I request a female provider for home visits?',
        a: 'Yes. Customers may request a female provider for home visits where available, particularly for healthcare, nursing, physiotherapy, and tutoring.',
      },
      {
        q: 'What are Sahulat support hours?',
        a: 'Digital guidance is available 24/7, human support operates 9:00 AM – 9:00 PM, and urgent safety issues are escalated immediately.',
      },
    ],
  },
];

export function FaqPage() {
  const [search, setSearch] = useState('');
  const [openKey, setOpenKey] = useState('Refunds-0');

  const query = search.trim().toLowerCase();
  const filteredSections = FAQ_SECTIONS.map((sec) => ({
    ...sec,
    items: sec.items.filter(
      (item) =>
        !query ||
        item.q.toLowerCase().includes(query) ||
        item.a.toLowerCase().includes(query) ||
        sec.category.toLowerCase().includes(query)
    ),
  })).filter((sec) => sec.items.length > 0);

  return (
    <PublicLayout>
      <section className="border-b border-teal-200/70 bg-[#E6F4F1]">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              <HelpCircle className="h-4 w-4" />
              Official Sahulat Policies &amp; FAQ
            </span>
            <h1 className="font-display text-3xl font-extrabold text-[#134E4A] sm:text-4xl">
              Frequently Asked Questions
            </h1>
            <p className="max-w-2xl text-sm text-slate-700 sm:text-base">
              Clear rules covering refunds, 2-hour free cancellation windows, verified provider
              checks, pricing transparency, and safety escalation.
            </p>

            <div className="relative max-w-md pt-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search refunds, cancellation fee, female provider..."
                aria-label="Search FAQ"
                className="w-full rounded-xl border border-teal-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-8">
        {filteredSections.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="font-display text-base font-bold text-[#0F172A]">
              No matching policy items found
            </p>
            <button
              type="button"
              onClick={() => setSearch('')}
              className="mt-2 text-xs font-semibold text-[#0F766E] hover:underline"
            >
              Show all FAQ topics
            </button>
          </div>
        ) : (
          filteredSections.map((section) => (
            <div key={section.category} className="space-y-3">
              <h2 className="font-display text-lg font-extrabold text-[#0F172A]">
                {section.category}
              </h2>
              <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {section.items.map((item, idx) => {
                  const key = `${section.category}-${idx}`;
                  const isOpen = openKey === key;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        onClick={() => setOpenKey(isOpen ? '' : key)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50 transition"
                      >
                        <span className="font-display text-sm font-bold text-[#0F172A]">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#0F766E] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen ? (
                        <div className="border-t border-slate-100 bg-[#F8FAFC] px-5 py-4 text-sm leading-relaxed text-slate-600">
                          {item.a}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}

        <div className="flex flex-col gap-4 rounded-2xl border border-teal-200 bg-[#E6F4F1] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F766E]" />
            <div>
              <h3 className="font-display text-base font-bold text-[#134E4A]">
                Still need help with a booking or verification?
              </h3>
              <p className="text-xs text-slate-700">
                Submit a support request directly to the Sahulat team or track an active job.
              </p>
            </div>
          </div>
          <Link
            to="/contact"
            className="rounded-xl bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#134E4A] whitespace-nowrap shrink-0 text-center"
          >
            Contact Support
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
