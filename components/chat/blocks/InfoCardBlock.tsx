import React from 'react';
import { Info, Clock, Phone, Mail, Globe, Star, MapPin, DollarSign, Users, Wifi } from 'lucide-react';

const CARD_ICONS: Record<string, React.ElementType> = {
  info: Info, time: Clock, hours: Clock, phone: Phone, contact: Phone,
  email: Mail, website: Globe, web: Globe, rating: Star, review: Star,
  location: MapPin, address: MapPin, price: DollarSign, cost: DollarSign,
  capacity: Users, group: Users, wifi: Wifi, internet: Wifi,
};

interface InfoItem {
  label: string;
  value: string;
  icon?: string;
}

export const InfoCardBlock: React.FC<{
  title?: string;
  description?: string;
  items?: InfoItem[];
  image?: string;
  badge?: string;
}> = ({ title, description, items, image, badge }) => {
  if (!title && !items?.length) return null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {image && (
        <div className="w-full h-32 overflow-hidden">
          <img src={image} alt={title || ''} className="w-full h-full object-cover" loading="lazy" />
        </div>
      )}
      <div className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          {title && <p className="text-[13px] font-black text-gray-900 leading-tight">{title}</p>}
          {badge && (
            <span className="text-[9px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100 flex-shrink-0 uppercase">
              {badge}
            </span>
          )}
        </div>
        {description && <p className="text-[12px] text-gray-600 leading-snug">{description}</p>}
        {items && items.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-gray-100">
            {items.map((item, i) => {
              const Icon = CARD_ICONS[item.icon?.toLowerCase() || ''] || Info;
              return (
                <div key={i} className="flex items-start gap-2">
                  <Icon size={12} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-gray-500">{item.label}: </span>
                    <span className="text-[11px] font-bold text-gray-800">{item.value}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
