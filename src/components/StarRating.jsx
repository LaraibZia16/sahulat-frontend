import { Star } from 'lucide-react';

// Renders real aggregated customer ratings without any fabricated baseline rating
export function StarRatingDisplay({ ratingAvg = 0, reviewCount = 0, size = 'sm' }) {
  const count = Number(reviewCount) || 0;
  const avg = Number(ratingAvg) || 0;
  const iconCls = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  if (count === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
        <Star className={`${iconCls} text-slate-300`} />
        <span>New · No reviews yet</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 font-bold text-amber-800 border border-amber-200">
        <Star className={`${iconCls} fill-[#F59E0B] text-[#F59E0B]`} />
        <span className="tabular-nums">{avg.toFixed(2)}</span>
      </span>
      <span className="text-slate-500 tabular-nums">
        ({count} {count === 1 ? 'review' : 'reviews'})
      </span>
    </span>
  );
}

export function InteractiveStarRating({ value = 0, onChange, disabled = false }) {
  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Select star rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => onChange(star)}
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            aria-checked={value === star}
            role="radio"
            className="rounded-lg p-1 transition hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 disabled:opacity-50"
          >
            <Star
              className={`h-6 w-6 transition ${
                filled ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-slate-300 hover:text-amber-400'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
