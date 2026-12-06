import {
  BookOpen,
  Droplets,
  Flame,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Receipt,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Thermometer,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';

export const CATEGORY_STYLE_MAP = {
  'Home Services': {
    icon: Home,
    badgeCls: 'bg-teal-50 text-[#0F766E] border-teal-200',
    subtitle: 'AC Repair, Electrician, Plumber, Carpenter & Deep Cleaning',
  },
  Health: {
    icon: HeartPulse,
    badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
    subtitle: 'Doctor Home Visit, Nursing Care, Lab Collection & Physio',
  },
  'Bills & Top-ups': {
    icon: Receipt,
    badgeCls: 'bg-amber-50 text-amber-700 border-amber-200',
    subtitle: 'Electricity, Gas, Water & Internet Bill Assistance',
  },
  Education: {
    icon: BookOpen,
    badgeCls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    subtitle: 'Home Math, Science, Quran & Coding Tutoring',
  },
};

export function getServiceIcon(serviceId = '', category = '') {
  const id = String(serviceId).toUpperCase();
  if (id === 'S001' || id === 'S006') return Thermometer;
  if (id === 'S002') return Zap;
  if (id === 'S003') return Droplets;
  if (id === 'S004' || id === 'S005') return Sparkles;
  if (id === 'S007' || id === 'S008') return Stethoscope;
  if (id === 'S009' || id === 'S010') return HeartPulse;
  if (id === 'S011' || id === 'S012') return Flame;
  if (id === 'S013' || id === 'S014') return Wifi;
  if (id === 'S015' || id === 'S016') return GraduationCap;
  if (id === 'S017') return Laptop;

  return CATEGORY_STYLE_MAP[category]?.icon || Wrench;
}

export function getCategoryMeta(category) {
  return (
    CATEGORY_STYLE_MAP[category] || {
      icon: ShieldCheck,
      badgeCls: 'bg-slate-100 text-slate-700 border-slate-200',
      subtitle: 'Verified neighborhood specialists across Karachi',
    }
  );
}
