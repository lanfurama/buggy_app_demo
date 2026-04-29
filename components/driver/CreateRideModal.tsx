import React, { useState, useEffect, useCallback } from 'react';
import { X, Loader2, ArrowUpDown, MapPin, LocateFixed, ChevronDown, Clock, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import SearchableLocationInput from './SearchableLocationInput';
import { displayDestination } from './utils/rideUtils';
import { GuestCountStepper, OptionalInput } from './RideFormFields';

const RECENT_ROUTES_KEY = 'recentRideRoutes';
const MAX_RECENT_ROUTES = 5;

interface RecentRoute {
  pickup: string;
  destination: string;
  roomNumber?: string;
  guestCount?: number;
  ts: number;
}

function getRecentRoutes(): RecentRoute[] {
  try {
    const raw = localStorage.getItem(RECENT_ROUTES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveRecentRoute(route: Omit<RecentRoute, 'ts'>) {
  const routes = getRecentRoutes().filter(
    (r) => !(r.pickup === route.pickup && r.destination === route.destination),
  );
  routes.unshift({ ...route, ts: Date.now() });
  localStorage.setItem(RECENT_ROUTES_KEY, JSON.stringify(routes.slice(0, MAX_RECENT_ROUTES)));
}

interface Location {
  id?: string;
  name: string;
}

export interface CreateRideData {
  roomNumber: string;
  pickup: string;
  destination: string;
  guestCount?: number;
  guestName?: string;
  notes?: string;
}

interface CreateRideModalProps {
  isOpen: boolean;
  isCreating: boolean;
  rideData: CreateRideData;
  locations: Location[];
  onClose: () => void;
  onDataChange: (data: CreateRideData) => void;
  onSubmit: () => void;
  onSubmitSuccess?: () => void;
}

export const CreateRideModal: React.FC<CreateRideModalProps> = ({
  isOpen,
  isCreating,
  rideData,
  locations,
  onClose,
  onDataChange,
  onSubmit,
  onSubmitSuccess,
}) => {
  const { t } = useTranslation();
  const [showOptional, setShowOptional] = useState(false);
  const [recentRoutes, setRecentRoutes] = useState<RecentRoute[]>([]);

  useEffect(() => {
    if (isOpen) setRecentRoutes(getRecentRoutes());
  }, [isOpen]);

  const handleSubmitWithSave = useCallback(async () => {
    try {
      await onSubmit();
      if (rideData.pickup) {
        saveRecentRoute({
          pickup: rideData.pickup,
          destination: rideData.destination || '',
          roomNumber: rideData.roomNumber || undefined,
          guestCount: rideData.guestCount,
        });
      }
      onSubmitSuccess?.();
    } catch {
      // Submission failed
    }
  }, [rideData, onSubmit, onSubmitSuccess]);

  const handleApplyRecent = (route: RecentRoute) => {
    onDataChange({
      ...rideData,
      pickup: route.pickup,
      destination: route.destination,
      roomNumber: route.roomNumber || rideData.roomNumber,
      guestCount: route.guestCount ?? rideData.guestCount ?? 1,
    });
  };

  if (!isOpen) return null;

  const handleChange = (field: keyof CreateRideData, value: string | number) => {
    onDataChange({ ...rideData, [field]: value });
  };

  const handleSwap = () => {
    if (isCreating) return;
    onDataChange({ ...rideData, pickup: rideData.destination, destination: rideData.pickup });
  };

  const guestCount = rideData.guestCount ?? 1;
  const sameLocation = Boolean(rideData.pickup && rideData.destination && rideData.pickup === rideData.destination);
  const canSubmit = rideData.pickup && !sameLocation && !isCreating;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-end z-50" onClick={() => !isCreating && onClose()}>
      <div
        className="w-full bg-white rounded-t-[28px] shadow-2xl max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        <div className="flex justify-between items-center px-5 pt-2 pb-3">
          <div>
            <span className="font-barlow text-[10px] font-semibold text-emerald-600 uppercase tracking-[0.2em]">
              New Trip
            </span>
            <h3 className="font-instrument italic text-[28px] leading-tight tracking-[-0.02em] text-[#0a0a0a]">
              {t('driver_create_new_ride')}
            </h3>
          </div>
          <button
            onClick={() => !isCreating && onClose()}
            disabled={isCreating}
            className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center disabled:opacity-50 touch-manipulation"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-3.5">
          {/* Recent Routes */}
          {recentRoutes.length > 0 && !rideData.pickup && !rideData.destination && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Clock size={11} className="text-gray-400" strokeWidth={2.25} />
                <span className="font-barlow text-[10px] uppercase font-semibold text-gray-400 tracking-[0.15em]">
                  {t('driver_recent_routes')}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentRoutes.map((r, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleApplyRecent(r)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded-full font-barlow text-[12px] text-gray-700 active:bg-emerald-50 active:border-emerald-300 touch-manipulation transition-colors max-w-[calc(50%-0.375rem)] tracking-tight"
                  >
                    {r.roomNumber && <span className="text-gray-400 font-semibold">#{r.roomNumber}</span>}
                    <MapPin size={10} className="text-emerald-600 shrink-0" strokeWidth={2.25} />
                    <span className="truncate min-w-0 flex-1">{r.pickup}</span>
                    <ArrowRight size={9} className="text-gray-300 shrink-0" />
                    <span className="truncate min-w-0 flex-1">{displayDestination(r.destination, t)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Pickup + Destination */}
          <div>
            <label className="block font-barlow text-[11px] uppercase text-gray-500 font-semibold mb-2 tracking-[0.15em]">
              {t('driver_pickup_location')}
            </label>
            <SearchableLocationInput
              value={rideData.pickup}
              onChange={(val) => handleChange('pickup', val)}
              locations={locations}
              placeholder={t('driver_select_pickup')}
              disabled={isCreating}
              includeCurrentLocation
              currentLocationLabel={t('driver_current_location')}
              icon={<LocateFixed size={16} className="text-emerald-600" />}
              suggestNearestFromGps
            />

            <div className="flex items-center justify-center my-2">
              <button
                type="button"
                onClick={handleSwap}
                disabled={isCreating || (!rideData.pickup && !rideData.destination)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 bg-white hover:bg-gray-50 font-barlow text-[11px] font-semibold text-gray-600 disabled:opacity-40 transition-colors shadow-sm touch-manipulation min-h-[40px] tracking-tight"
              >
                <ArrowUpDown size={12} strokeWidth={2.25} />
                {t('driver_swap_locations')}
              </button>
            </div>

            <label className="block font-barlow text-[11px] uppercase text-gray-500 font-semibold mb-2 tracking-[0.15em]">
              {t('driver_destination')}{' '}
              <span className="normal-case font-normal text-gray-400">({t('driver_optional')})</span>
            </label>
            <SearchableLocationInput
              value={rideData.destination}
              onChange={(val) => handleChange('destination', val)}
              locations={locations}
              placeholder={t('driver_destination_hint')}
              disabled={isCreating}
              icon={<MapPin size={16} className="text-gray-400" />}
            />
          </div>

          {/* Guest count */}
          <GuestCountStepper
            value={guestCount}
            onChange={(v) => handleChange('guestCount', v)}
            disabled={isCreating}
            label={t('number_of_guests')}
            paxLabel={t('driver_pax')}
          />

          {/* Collapsible optional fields */}
          <button
            type="button"
            onClick={() => setShowOptional((v) => !v)}
            className="flex items-center gap-1.5 font-barlow text-[12px] text-gray-500 font-semibold touch-manipulation py-1 tracking-tight"
          >
            <ChevronDown size={14} strokeWidth={2.25} className={`transition-transform ${showOptional ? 'rotate-180' : ''}`} />
            {t('driver_additional_info')}
          </button>

          {showOptional && (
            <div className="space-y-3">
              <OptionalInput
                label={t('driver_room_optional')}
                value={rideData.roomNumber}
                onChange={(v) => handleChange('roomNumber', v)}
                placeholder={t('driver_room_placeholder')}
                disabled={isCreating}
              />
              {'guestName' in rideData && (
                <OptionalInput
                  label={t('driver_guest_name_optional')}
                  value={rideData.guestName ?? ''}
                  onChange={(v) => handleChange('guestName', v)}
                  placeholder={t('driver_guest_name_placeholder')}
                  disabled={isCreating}
                />
              )}
              {'notes' in rideData && (
                <OptionalInput
                  label={t('driver_notes_optional')}
                  value={rideData.notes ?? ''}
                  onChange={(v) => handleChange('notes', v)}
                  placeholder={t('driver_notes_placeholder')}
                  disabled={isCreating}
                />
              )}
            </div>
          )}

          {sameLocation && (
            <p className="font-barlow text-[13px] text-amber-800 font-medium bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2.5 tracking-tight">
              {t('pickup_destination_same_error')}
            </p>
          )}

          {/* Submit — dark pill with circular arrow */}
          <button
            onClick={handleSubmitWithSave}
            disabled={!canSubmit}
            className="w-full flex items-center justify-between gap-2 rounded-full bg-[#0a0a0a] hover:bg-gray-900 pl-6 pr-1.5 py-1.5 font-barlow font-semibold text-[15px] text-white disabled:opacity-50 active:scale-[0.98] transition-transform min-h-[60px] touch-manipulation shadow-[0_12px_32px_rgba(0,0,0,0.2)]"
          >
            <span className="flex items-center gap-2 tracking-tight">
              {isCreating ? <Loader2 size={18} className="animate-spin" /> : null}
              {isCreating ? t('driver_creating_ride') : t('driver_start_trip')}
            </span>
            <span className="w-12 h-12 rounded-full bg-emerald-400 flex items-center justify-center flex-shrink-0">
              <ArrowUpRight size={16} className="text-[#0a0a0a]" strokeWidth={2.5} />
            </span>
          </button>

          <div style={{ height: 'env(safe-area-inset-bottom, 0px)' }} />
        </div>
      </div>
    </div>
  );
};
