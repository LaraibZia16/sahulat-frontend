export function formatPkr(amount) {
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString('en-PK')}`;
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const BOOKING_LIFECYCLE_STEPS = [
  'Requested',
  'Accepted',
  'On the way',
  'In Progress',
  'Completed',
];

export const STATUS_COLORS = {
  Requested: { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', chart: '#F59E0B' },
  Accepted: { text: 'text-sky-700', bg: 'bg-sky-50', border: 'border-sky-200', chart: '#0284C7' },
  'On the way': { text: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200', chart: '#4F46E5' },
  'In Progress': { text: 'text-teal-700', bg: 'bg-teal-50', border: 'border-teal-200', chart: '#0F766E' },
  Completed: { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', chart: '#16A34A' },
  Cancelled: { text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', chart: '#DC2626' },
  Pending: { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', chart: '#F59E0B' },
  Verified: { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', chart: '#16A34A' },
  Rejected: { text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', chart: '#DC2626' },
  'No-show': { text: 'text-slate-600', bg: 'bg-slate-100', border: 'border-slate-200', chart: '#64748B' },
  Paid: { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', chart: '#16A34A' },
  Unpaid: { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', chart: '#D97706' },
  Refunded: { text: 'text-sky-700', bg: 'bg-sky-50', border: 'border-sky-200', chart: '#0284C7' },
};

export function createIdempotencyKey(prefix = 'pay') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
