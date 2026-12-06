import { STATUS_COLORS } from '../utils/formatters.js';

export function StatusBadge({ status }) {
  const palette = STATUS_COLORS[status] || {
    text: 'text-slate-700',
    bg: 'bg-slate-100',
    border: 'border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${palette.bg} ${palette.text} ${palette.border}`}
    >
      {status}
    </span>
  );
}
