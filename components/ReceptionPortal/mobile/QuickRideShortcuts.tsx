import React from 'react';
import { MapPin, ArrowRight, Zap } from 'lucide-react';
import { useTranslation } from '../../../contexts/LanguageContext';

interface QuickRoute {
  pickup: string;
  destination: string;
}

interface QuickRideShortcutsProps {
  locations: Array<{ name: string }>;
  onSelectRoute: (pickup: string, destination: string) => void;
}

/** Popular routes derived from available locations for 1-tap ride creation. */
const POPULAR_ROUTES: QuickRoute[] = [
  { pickup: 'Lobby', destination: 'Restaurant' },
  { pickup: 'Lobby', destination: 'Pool' },
  { pickup: 'Lobby', destination: 'Spa' },
  { pickup: 'Restaurant', destination: 'Lobby' },
  { pickup: 'Pool', destination: 'Lobby' },
  { pickup: 'Spa', destination: 'Lobby' },
];

/**
 * Quick ride shortcut chips for mobile.
 * Shows popular routes that can be tapped to pre-fill the ride form.
 * Only visible on mobile (md:hidden).
 */
const QuickRideShortcuts: React.FC<QuickRideShortcutsProps> = ({
  locations,
  onSelectRoute,
}) => {
  const locationNames = new Set(locations.map((l) => l.name.toLowerCase()));

  // Filter routes to only show those whose locations exist
  const availableRoutes = POPULAR_ROUTES.filter(
    (r) =>
      locationNames.has(r.pickup.toLowerCase()) &&
      locationNames.has(r.destination.toLowerCase()),
  );

  // Match exact casing from location list
  const resolvedRoutes = availableRoutes.map((r) => ({
    pickup: locations.find((l) => l.name.toLowerCase() === r.pickup.toLowerCase())?.name ?? r.pickup,
    destination: locations.find((l) => l.name.toLowerCase() === r.destination.toLowerCase())?.name ?? r.destination,
  }));

  const { t } = useTranslation();

  if (resolvedRoutes.length === 0) return null;

  return (
    <div className="md:hidden px-3 py-2">
      <div className="flex items-center gap-1.5 mb-2">
        <Zap size={14} className="text-amber-500" />
        <span className="text-xs font-bold text-gray-700">{t('rp_quick_rides')}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {resolvedRoutes.slice(0, 6).map((route, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSelectRoute(route.pickup, route.destination)}
            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium text-gray-700 shadow-sm active:bg-emerald-50 active:border-emerald-300 touch-manipulation transition-colors"
          >
            <MapPin size={12} className="text-emerald-600 shrink-0" />
            <span className="truncate max-w-[60px]">{route.pickup}</span>
            <ArrowRight size={10} className="text-gray-400 shrink-0" />
            <span className="truncate max-w-[60px]">{route.destination}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuickRideShortcuts;
