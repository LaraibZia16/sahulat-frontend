import { ShieldCheck } from 'lucide-react';

// Displays the verified provider credential badge only when admin-verified
export function VerifiedBadge({ compact = false, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 whitespace-nowrap ${className}`}
      title="CNIC and qualifications verified by Sahulat Admin"
    >
      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
      <span>{compact ? 'Verified' : 'Verified Provider'}</span>
    </span>
  );
}
