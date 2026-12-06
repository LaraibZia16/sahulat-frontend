import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  MailCheck,
  MessageSquare,
  Send,
  ShieldAlert,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api.js';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const SUPPORT_CATEGORIES = [
  {
    value: 'Booking & Cancellation',
    label: 'Booking & Cancellation',
    desc: 'Slot changes, late fee checks, or no-show refund escalation.',
  },
  {
    value: 'Payment & Wallet',
    label: 'Payment & Wallet',
    desc: 'Payment reversal questions or Sahulat Wallet ledger queries.',
  },
  {
    value: 'Provider Verification',
    label: 'Provider Verification',
    desc: 'CNIC document review status or resubmission questions.',
  },
  {
    value: 'Safety & Urgent Issue',
    label: 'Safety & Urgent Issue',
    desc: 'Overcharging reports or urgent household visit safety concerns.',
  },
  {
    value: 'General Inquiry',
    label: 'General Inquiry',
    desc: 'Feedback, Karachi coverage requests, or general platform help.',
  },
];

export function ContactPage() {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      category: 'Booking & Cancellation',
      subject: '',
      message: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    setSubmittedResult(null);
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', values);
      setSubmittedResult(data);
      reset({
        fullName: user?.fullName || '',
        email: user?.email || '',
        category: 'Booking & Cancellation',
        subject: '',
        message: '',
      });
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="border-b border-teal-200/70 bg-[#E6F4F1]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Sahulat Help Centre
            </p>
            <h1 className="font-display text-3xl font-extrabold text-[#134E4A] sm:text-4xl">
              Contact Sahulat Support
            </h1>
            <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
              Need help with a booking, provider verification, refund policy, or safety escalation?
              Submit a tracked support ticket directly to our operations queue.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Support Info */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                <Clock className="h-4 w-4" />
                <span>Support Hours &amp; Escalation</span>
              </div>
              <div className="space-y-2.5 text-sm text-slate-600">
                <p>
                  <strong className="text-[#0F172A]">Human Support Window:</strong> 9:00 AM – 9:00 PM
                  PKT daily for booking reviews, partial refund assessments (within 48 hours), and
                  provider onboarding checks.
                </p>
                <p>
                  <strong className="text-[#0F172A]">Digital Ticket Queue:</strong> Available 24/7
                  for submitting booking references and written inquiries.
                </p>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Urgent Safety &amp; Overcharging:</strong> Select &ldquo;Safety &amp;
                  Urgent Issue&rdquo; and include your <span className="font-mono">SH-2026-XXXX</span>{' '}
                  booking code for immediate escalation.
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Support Categories
              </h2>
              <div className="space-y-2.5">
                {SUPPORT_CATEGORIES.map((item) => (
                  <div key={item.value} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs font-bold text-[#0F172A]">{item.label}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{item.desc}</p>
                  </div>
                ))}
              </div>
              <Link
                to="/faq"
                className="inline-flex items-center gap-1.5 pt-2 text-xs font-semibold text-[#0F766E] hover:underline"
              >
                <HelpCircle className="h-4 w-4" />
                Review official Policies &amp; FAQ first →
              </Link>
            </div>
          </div>

          {/* Right Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-[#0F766E]" />
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  Send a Support Message
                </h2>
              </div>

              {submittedResult ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Support Ticket Recorded</span>
                  </div>
                  <p className="text-xs text-emerald-900">{submittedResult.message}</p>
                  <p className="font-mono text-xs font-bold text-[#0F766E]">
                    Ticket Reference: {submittedResult.ticketId}
                  </p>
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                    <MailCheck className="h-3.5 w-3.5 text-[#0F766E]" />
                    {submittedResult.emailNotified
                      ? 'Email copy dispatched via Gmail SMTP.'
                      : 'Saved in the Sahulat Support Queue (Gmail SMTP notifications are not configured in this environment).'}
                  </p>
                </div>
              ) : null}

              {serverError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
                >
                  {serverError}
                </div>
              ) : null}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="Your full name"
                      {...register('fullName', {
                        required: 'Full name is required',
                        minLength: { value: 2, message: 'Enter at least 2 characters' },
                      })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                    {errors.fullName ? (
                      <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>
                    ) : null}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="you@example.pk"
                      {...register('email', { required: 'Valid email address is required' })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                    {errors.email ? (
                      <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Support Category
                    </label>
                    <select
                      {...register('category')}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                    >
                      {SUPPORT_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Subject
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Question about SH-2026-0001"
                      {...register('subject', {
                        required: 'Subject is required',
                        minLength: { value: 3, message: 'At least 3 characters' },
                      })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                    />
                    {errors.subject ? (
                      <p className="mt-1 text-xs text-rose-600">{errors.subject.message}</p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Message Details
                  </label>
                  <textarea
                    rows={5}
                    placeholder="Describe your booking ID, neighborhood, or question clearly..."
                    {...register('message', {
                      required: 'Please describe your inquiry',
                      minLength: { value: 10, message: 'Please enter at least 10 characters' },
                    })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0F766E] focus:outline-none"
                  />
                  {errors.message ? (
                    <p className="mt-1 text-xs text-rose-600">{errors.message.message}</p>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#134E4A] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? 'Submitting Ticket...' : 'Submit Support Request'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
