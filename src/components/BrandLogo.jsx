export function BrandLogo({ dark = false, subtitle = 'One App for Everyday Services' }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 items-center justify-center">
        <span className="absolute left-0.5 h-6 w-6 rounded-full bg-[#0F766E]" />
        <span
          className={`absolute right-0.5 h-6 w-6 rounded-full border-2 ${
            dark ? 'border-[#134E4A] bg-[#F59E0B]' : 'border-white bg-[#2DD4BF]'
          }`}
        />
      </div>
      <div className="leading-tight">
        <span
          className={`font-display block text-lg font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-[#0F172A]'
          }`}
        >
          Sahulat
        </span>
        {subtitle ? (
          <span
            className={`block text-[11px] font-medium ${
              dark ? 'text-teal-200/80' : 'text-slate-500'
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </div>
    </div>
  );
}
