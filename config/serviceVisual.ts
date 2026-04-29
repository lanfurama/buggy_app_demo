import type { LucideIcon } from 'lucide-react';
import { resolveLucideIcon } from './lucideRegistry';
import type { ResortConfig } from './resort.config';
import type { ServiceMenuId, ServiceVisualFlat } from './serviceVisual.types';

/** Alias registry — dùng resolveLucideIcon / LUCIDE_ICON_REGISTRY */
export function resolveServiceIcon(iconName: string, fallback: LucideIcon): LucideIcon {
  return resolveLucideIcon(iconName, fallback);
}

const SERVICE_VISUAL_DEFAULTS: Record<ServiceMenuId, ServiceVisualFlat> = {
  DINING: {
    iconName: 'Utensils',
    homeGradient: 'from-orange-500 via-orange-600 to-red-600',
    homeLightBg: 'from-orange-50 to-amber-50',
    homeIconBg: 'bg-gradient-to-br from-orange-100 to-amber-100',
    homeIconColor: 'text-orange-600',
    homeBorderColor: 'border-orange-200',
    homeShadowColor: 'shadow-orange-300/50',
    bookingGradient: 'from-orange-500 via-orange-600 to-red-600',
    bookingBtnGradient: 'from-orange-500 to-red-600',
    bookingLightBg: 'bg-orange-50',
    bookingTextColor: 'text-orange-700',
    bookingBorderColor: 'border-orange-200',
    bookingShadowColor: 'shadow-orange-300/50',
    bookingPageBg: 'bg-gradient-to-br from-orange-50 via-amber-50/40 to-stone-50',
  },
  SPA: {
    iconName: 'Sparkles',
    homeGradient: 'from-purple-500 via-purple-600 to-pink-600',
    homeLightBg: 'from-purple-50 to-pink-50',
    homeIconBg: 'bg-gradient-to-br from-purple-100 to-pink-100',
    homeIconColor: 'text-purple-600',
    homeBorderColor: 'border-purple-200',
    homeShadowColor: 'shadow-purple-300/50',
    bookingGradient: 'from-purple-600 via-purple-700 to-pink-700',
    bookingBtnGradient: 'from-purple-500 to-pink-600',
    bookingLightBg: 'bg-purple-50',
    bookingTextColor: 'text-purple-700',
    bookingBorderColor: 'border-purple-200',
    bookingShadowColor: 'shadow-purple-300/50',
    bookingPageBg: 'bg-gradient-to-br from-purple-50/60 via-pink-50/20 to-stone-50',
  },
  POOL: {
    iconName: 'Waves',
    homeGradient: 'from-blue-500 via-cyan-500 to-teal-600',
    homeLightBg: 'from-blue-50 to-cyan-50',
    homeIconBg: 'bg-gradient-to-br from-blue-100 to-cyan-100',
    homeIconColor: 'text-blue-600',
    homeBorderColor: 'border-blue-200',
    homeShadowColor: 'shadow-blue-300/50',
    bookingGradient: 'from-blue-500 via-cyan-500 to-teal-500',
    bookingBtnGradient: 'from-blue-500 to-teal-500',
    bookingLightBg: 'bg-blue-50',
    bookingTextColor: 'text-blue-600',
    bookingBorderColor: 'border-blue-200',
    bookingShadowColor: 'shadow-blue-300/50',
    bookingPageBg: 'bg-gradient-to-br from-blue-50 via-cyan-50/50 to-sky-50/30',
  },
  BUTLER: {
    iconName: 'User',
    homeGradient: 'from-slate-500 via-slate-600 to-gray-700',
    homeLightBg: 'from-slate-50 to-gray-50',
    homeIconBg: 'bg-gradient-to-br from-slate-100 to-gray-100',
    homeIconColor: 'text-slate-600',
    homeBorderColor: 'border-slate-200',
    homeShadowColor: 'shadow-slate-300/50',
    bookingGradient: 'from-slate-600 via-slate-700 to-gray-700',
    bookingBtnGradient: 'from-slate-600 to-gray-700',
    bookingLightBg: 'bg-slate-50',
    bookingTextColor: 'text-slate-600',
    bookingBorderColor: 'border-slate-200',
    bookingShadowColor: 'shadow-slate-300/50',
    bookingPageBg: 'bg-gradient-to-br from-gray-50 via-blue-50/30 to-emerald-50/20',
  },
  EVENTS: {
    iconName: 'Calendar',
    homeGradient: 'from-pink-500 via-rose-500 to-red-600',
    homeLightBg: 'from-pink-50 to-rose-50',
    homeIconBg: 'bg-gradient-to-br from-pink-100 to-rose-100',
    homeIconColor: 'text-pink-600',
    homeBorderColor: 'border-pink-200',
    homeShadowColor: 'shadow-pink-300/50',
    bookingGradient: 'from-pink-500 via-rose-500 to-red-600',
    bookingBtnGradient: 'from-pink-500 to-rose-600',
    bookingLightBg: 'bg-pink-50',
    bookingTextColor: 'text-pink-700',
    bookingBorderColor: 'border-pink-200',
    bookingShadowColor: 'shadow-pink-300/50',
    bookingPageBg: 'bg-gradient-to-br from-pink-50 to-rose-50',
  },
  BUGGY: {
    iconName: 'Car',
    homeGradient: 'from-emerald-500 via-teal-500 to-green-600',
    homeLightBg: 'from-emerald-50 to-teal-50',
    homeIconBg: 'bg-gradient-to-br from-emerald-100 to-teal-100',
    homeIconColor: 'text-emerald-600',
    homeBorderColor: 'border-emerald-200',
    homeShadowColor: 'shadow-emerald-300/50',
    bookingGradient: 'from-emerald-500 via-teal-500 to-green-600',
    bookingBtnGradient: 'from-emerald-500 to-green-600',
    bookingLightBg: 'bg-emerald-50',
    bookingTextColor: 'text-emerald-700',
    bookingBorderColor: 'border-emerald-200',
    bookingShadowColor: 'shadow-emerald-300/50',
    bookingPageBg: 'bg-gradient-to-br from-emerald-50 via-teal-50/40 to-stone-50',
  },
};

export const SERVICE_MENU_ORDER: ServiceMenuId[] = ['DINING', 'SPA', 'POOL', 'BUTLER', 'EVENTS', 'BUGGY'];

function mergeVisual(id: ServiceMenuId, resortConfig: ResortConfig): ServiceVisualFlat {
  const base = SERVICE_VISUAL_DEFAULTS[id];
  const o = resortConfig.serviceMenu?.items?.[id];
  if (!o) return base;
  return { ...base, ...o };
}

export function mergeServiceVisual(id: ServiceMenuId, resortConfig: ResortConfig): ServiceVisualFlat {
  return mergeVisual(id, resortConfig);
}

export type ServiceBookingType = 'DINING' | 'SPA' | 'POOL' | 'BUTLER';

export function getServiceBookingVisuals(
  type: ServiceBookingType,
  resortConfig: ResortConfig
): Pick<
  ServiceVisualFlat,
  | 'bookingGradient'
  | 'bookingBtnGradient'
  | 'bookingLightBg'
  | 'bookingTextColor'
  | 'bookingBorderColor'
  | 'bookingShadowColor'
  | 'bookingPageBg'
> {
  const m = mergeVisual(type, resortConfig);
  return {
    bookingGradient: m.bookingGradient,
    bookingBtnGradient: m.bookingBtnGradient,
    bookingLightBg: m.bookingLightBg,
    bookingTextColor: m.bookingTextColor,
    bookingBorderColor: m.bookingBorderColor,
    bookingShadowColor: m.bookingShadowColor,
    bookingPageBg: m.bookingPageBg,
  };
}
