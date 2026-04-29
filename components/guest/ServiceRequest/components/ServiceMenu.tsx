// Migrated from components/ServiceMenu.tsx — no logic changes, re-homed in module.
import React, { memo, useMemo } from 'react';
import { Utensils, Sparkles, Waves, User, Calendar, Car } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { mergeServiceVisual, resolveServiceIcon, SERVICE_MENU_ORDER } from '../../../../config/serviceVisual';
import type { ServiceMenuId } from '../../../../config/serviceVisual.types';

interface ServiceMenuProps {
  onSelect: (type: string) => void;
}

const FALLBACK_ICONS: Record<ServiceMenuId, typeof Utensils> = {
  DINING: Utensils,
  SPA: Sparkles,
  POOL: Waves,
  BUTLER: User,
  EVENTS: Calendar,
  BUGGY: Car,
};

export const ServiceMenu: React.FC<ServiceMenuProps> = memo(({ onSelect }) => {
  const { t, resortConfig } = useTranslation();
  const services = useMemo(() => SERVICE_MENU_ORDER.map(id => {
    const v = mergeServiceVisual(id, resortConfig);
    const Icon = resolveServiceIcon(v.iconName, FALLBACK_ICONS[id]);
    const nameKey = id === 'DINING' ? 'dining' : id === 'SPA' ? 'spa' : id === 'POOL' ? 'pool' : id === 'BUTLER' ? 'butler' : id === 'EVENTS' ? 'events' : 'buggy';
    return { id, name: t(nameKey), Icon, v };
  }), [t, resortConfig]);

  return (
    <div className="px-4 py-2 grid grid-cols-2 gap-2.5">
      {services.map(s => (
        <button key={s.id} onClick={() => onSelect(s.id)}
          className={`relative flex flex-col items-center justify-center py-4 px-3 bg-white rounded-2xl border transition-all duration-300 hover:shadow-md active:scale-95 ${s.v.homeBorderColor.replace('border-2', 'border')}`}
          style={{ boxShadow: '0 4px 12px -2px rgba(0,0,0,0.05), 0 0 0 1px rgba(0,0,0,0.02)', transform: 'translateZ(0)', willChange: 'transform' }}
        >
          <div className={`absolute inset-0 bg-gradient-to-br ${s.v.homeLightBg} opacity-40`} />
          <div className="absolute inset-0 opacity-[0.03]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(0,0,0,1)_1px,transparent_1px)] [background-size:20px_20px]" />
          </div>
          <div className={`relative z-10 p-3 rounded-2xl mb-2.5 ${s.v.homeIconBg.replace('rounded-xl', 'rounded-2xl')} border border-white shadow-sm`} style={{ boxShadow: '0 4px 12px -4px rgba(0,0,0,0.1)' }}>
            {s.v.imageUrl ? (
              <img src={s.v.imageUrl} alt={s.v.imageAlt || s.name} className="w-6 h-6 object-contain" loading="lazy" />
            ) : (
              <s.Icon size={24} className={s.v.homeIconColor} strokeWidth={2} />
            )}
          </div>
          <span className="relative z-10 font-bold text-gray-800 text-center text-xs uppercase tracking-wide leading-tight">{s.name}</span>
        </button>
      ))}
    </div>
  );
});

ServiceMenu.displayName = 'ServiceMenu';
