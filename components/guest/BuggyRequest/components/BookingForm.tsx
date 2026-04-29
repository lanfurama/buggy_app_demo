// Migrated from components/BuggyBooking/BookingForm.tsx
import React, { useMemo } from 'react';
import { Car, LocateFixed, MapPin, ChevronDown, Loader2, ArrowUpDown, Minus, Plus, Users, Clock } from 'lucide-react';
import type { Location } from '../../../../types';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { LocationPickerModal } from '../../../LocationPickerModal';
import { BuggyBookingStepper } from '../../../BuggyBookingStepper';

interface BookingFormProps {
  pickup: string; destination: string; guestCount: number; notes: string;
  locations: Location[]; isDetectingLocation: boolean; isBooking: boolean;
  maxGuestsPerVehicle: number;
  showPickupDropdown: boolean; showDestinationDropdown: boolean;
  onPickupChange: (v: string) => void; onDestinationChange: (v: string) => void;
  onGuestCountChange: (v: number) => void; onNotesChange: (v: string) => void;
  onBook: () => void; onSwap: () => void;
  onShowPickupDropdown: (v: boolean) => void; onShowDestinationDropdown: (v: boolean) => void;
  onValidationError: (msg: string) => void;
}

const NOTE_TAGS = [
  { key: 'luggage',  tKey: 'buggy_note_luggage' },
  { key: 'child',    tKey: 'buggy_note_child'   },
  { key: 'assist',   tKey: 'buggy_note_assist'  },
] as const;

const MAX_GUESTS = 14; // DB cap is 7/ride × up to 2 rides split max

const CREAM = { r: 196, g: 138, b: 58 } as const;
const rgba = (a: number) => `rgba(${CREAM.r},${CREAM.g},${CREAM.b},${a})`;
const SURFACE = '#ffffff';
const FIELD_BG = '#f9fafb';
const BORDER = 'rgba(15, 23, 42, 0.08)';
const BORDER_STRONG = 'rgba(15, 23, 42, 0.12)';
const ICON_MUTED = '#64748b';
const TEXT_SECONDARY = '#78716c';

const LABEL_STYLE: React.CSSProperties = {
  fontSize: '10px',
  fontWeight: 700,
  color: '#64748b',
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  marginBottom: '7px',
  display: 'block',
};

export const BookingForm: React.FC<BookingFormProps> = (props) => {
  const { t } = useTranslation();
  const {
    pickup, destination, guestCount, notes, locations, isDetectingLocation, isBooking,
    maxGuestsPerVehicle, showPickupDropdown, showDestinationDropdown,
    onPickupChange, onDestinationChange, onGuestCountChange, onNotesChange,
    onBook, onSwap, onShowPickupDropdown, onShowDestinationDropdown, onValidationError,
  } = props;

  const splitBookingCount = Math.ceil(guestCount / maxGuestsPerVehicle);
  const splitBookingsMessage = t('orders_will_split').replace(/\{count\}/g, String(splitBookingCount));

  // Quick destinations: first 4 locations that aren't the current pickup
  const quickDests = useMemo(() =>
    locations.filter(l => l.name !== pickup).slice(0, 4),
    [locations, pickup],
  );

  const handleTagToggle = (tagText: string) => {
    if (notes.includes(tagText)) {
      onNotesChange(notes.replace(tagText, '').replace(/^,\s*|,\s*$/, '').trim());
    } else {
      onNotesChange(notes ? `${notes}, ${tagText}` : tagText);
    }
  };

  return (
    <div
      className="flex-1 overflow-y-auto px-3 py-2 min-h-0"
      style={{ overflowX: 'hidden', paddingBottom: 'calc(4rem + max(0.75rem, env(safe-area-inset-bottom)))' }}
    >
      <BuggyBookingStepper pickup={pickup} destination={destination} />

      <div
        className="space-y-4 p-4"
        style={{
          background: SURFACE,
          borderRadius: '20px',
          boxShadow: '0 2px 20px rgba(0,0,0,0.06), 0 1px 4px rgba(0,0,0,0.04)',
          border: `1px solid ${BORDER}`,
        }}
      >

        {/* ── Pickup ─────────────────────────────────────────────── */}
        <div className="relative">
          <label style={LABEL_STYLE}>{t('pickup_point')}</label>
          {isDetectingLocation ? (
            <div className="relative">
              <LocateFixed className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: ICON_MUTED }} />
              <input
                type="text" value={t('detecting_location')} readOnly
                className="w-full pl-11 pr-3 py-3 min-h-[48px] text-sm rounded-2xl font-medium focus:outline-none"
                style={{ background: FIELD_BG, border: `1.5px solid ${BORDER_STRONG}`, color: '#57534e' }}
              />
            </div>
          ) : (
            <button
              onClick={() => onShowPickupDropdown(!showPickupDropdown)}
              className="w-full relative flex items-center justify-between pl-11 pr-3 py-3 min-h-[48px] text-sm rounded-2xl font-semibold focus:outline-none touch-manipulation transition-all"
              style={{
                background: FIELD_BG,
                border: `1.5px solid ${pickup ? rgba(0.38) : BORDER_STRONG}`,
                color: '#1c1409',
                boxShadow: pickup ? `0 1px 8px ${rgba(0.12)}` : 'none',
              }}
            >
              <LocateFixed className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: pickup ? '#b45309' : ICON_MUTED }} />
              <span className="truncate flex-1 text-left">{pickup}</span>
              <ChevronDown
                className={`w-4 h-4 flex-shrink-0 transition-transform ${showPickupDropdown ? 'rotate-180' : ''}`}
                style={{ color: pickup ? '#b45309' : ICON_MUTED }}
              />
            </button>
          )}
        </div>

        {/* ── Swap button ────────────────────────────────────────── */}
        <div className="flex justify-center -my-1">
          <button
            type="button"
            onClick={onSwap}
            disabled={isBooking || (!pickup && !destination)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold disabled:opacity-35 transition-all touch-manipulation active:scale-95"
            style={{ border: `1px solid ${BORDER_STRONG}`, background: FIELD_BG, color: '#57534e' }}
          >
            <ArrowUpDown size={12} />
            {t('buggy_swap_locations')}
          </button>
        </div>

        {/* ── Destination ────────────────────────────────────────── */}
        <div className="relative">
          <label style={LABEL_STYLE}>{t('destination')}</label>
          <button
            onClick={() => onShowDestinationDropdown(true)}
            className="w-full relative flex items-center justify-between pl-11 pr-3 py-3 min-h-[48px] text-sm rounded-2xl font-semibold focus:outline-none touch-manipulation transition-all"
            style={{
              background: FIELD_BG,
              border: `1.5px solid ${destination ? rgba(0.38) : BORDER_STRONG}`,
              color: destination ? '#1c1409' : TEXT_SECONDARY,
              boxShadow: destination ? `0 1px 8px ${rgba(0.12)}` : 'none',
            }}
          >
            <MapPin
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4"
              style={{ color: destination ? '#b45309' : '#a8a29e' }}
            />
            <span className="truncate flex-1 text-left">{destination || t('select_destination')}</span>
            <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: destination ? '#b45309' : '#a8a29e' }} />
          </button>

          {/* Quick destinations */}
          {!destination && quickDests.length > 0 && (
            <div className="mt-2.5">
              <p style={{ fontSize: '10px', fontWeight: 600, color: TEXT_SECONDARY, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
                {t('buggy_quick_destinations')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {quickDests.map(loc => (
                  <button
                    key={loc.id ?? loc.name}
                    type="button"
                    onClick={() => {
                      if (loc.name === pickup) {
                        onValidationError(t('pickup_destination_same_error'));
                        return;
                      }
                      onDestinationChange(loc.name);
                    }}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold touch-manipulation transition-all active:scale-95"
                    style={{ border: `1px solid ${BORDER_STRONG}`, background: SURFACE, color: '#57534e' }}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Divider ────────────────────────────────────────────── */}
        <div style={{ height: '1px', background: `linear-gradient(to right, transparent, ${BORDER_STRONG}, transparent)`, margin: '0 -4px' }} />

        {/* ── Guest count stepper ────────────────────────────────── */}
        <div>
          <label style={{ ...LABEL_STYLE, display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Users size={11} style={{ color: ICON_MUTED }} />
            {t('number_of_guests')}
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onGuestCountChange(Math.max(1, guestCount - 1))}
              disabled={isBooking || guestCount <= 1}
              className="w-12 h-12 rounded-full flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed transition-all active:scale-90 touch-manipulation flex-shrink-0"
              style={{ border: `2px solid ${BORDER_STRONG}`, background: SURFACE, color: '#57534e' }}
            >
              <Minus size={18} strokeWidth={2.5} />
            </button>
            <div className="flex-1 text-center">
              <span className="tabular-nums" style={{ fontSize: '38px', fontWeight: 900, color: '#1c1409', letterSpacing: '-0.02em', lineHeight: 1 }}>{guestCount}</span>
              <span className="text-sm ml-1.5" style={{ color: TEXT_SECONDARY }}>{guestCount === 1 ? t('guest') : t('guests')}</span>
            </div>
            <button
              type="button"
              onClick={() => onGuestCountChange(Math.min(MAX_GUESTS, guestCount + 1))}
              disabled={isBooking || guestCount >= MAX_GUESTS}
              className="w-12 h-12 rounded-full flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed transition-all active:scale-90 touch-manipulation flex-shrink-0"
              style={{ border: `2px solid ${rgba(0.45)}`, background: rgba(0.08), color: '#9a3412' }}
            >
              <Plus size={18} strokeWidth={2.5} />
            </button>
          </div>

          {guestCount > maxGuestsPerVehicle && (
            <div
              className="mt-2.5 px-3 py-2 rounded-2xl flex items-center gap-2"
              style={{ background: rgba(0.06), border: `1px solid ${rgba(0.22)}` }}
            >
              <span className="text-lg flex-shrink-0">🚙</span>
              <p className="text-[11px] font-medium leading-tight" style={{ color: '#9a3412' }}>{splitBookingsMessage}</p>
            </div>
          )}
        </div>

        {/* ── Divider ────────────────────────────────────────────── */}
        <div style={{ height: '1px', background: `linear-gradient(to right, transparent, ${BORDER_STRONG}, transparent)`, margin: '0 -4px' }} />

        {/* ── Notes + quick tags ─────────────────────────────────── */}
        <div>
          <label style={LABEL_STYLE}>{t('notes_optional')}</label>
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {NOTE_TAGS.map(tag => {
              const text = t(tag.tKey);
              const active = notes.includes(text);
              return (
                <button
                  key={tag.key}
                  type="button"
                  onClick={() => handleTagToggle(text)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all touch-manipulation active:scale-95"
                  style={{
                    border: active ? 'none' : `1px solid ${BORDER_STRONG}`,
                    background: active ? 'linear-gradient(135deg, #c48a3a, #a3712a)' : SURFACE,
                    color: active ? '#fff' : '#57534e',
                    boxShadow: active ? `0 2px 10px ${rgba(0.35)}` : 'none',
                  }}
                >
                  {text}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder={t('luggage_special_requests')}
            maxLength={100}
            className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-2xl font-medium focus:outline-none touch-manipulation"
            style={{ background: FIELD_BG, border: `1.5px solid ${BORDER_STRONG}`, color: '#1c1409' }}
          />
        </div>

        {/* ── ETA preview ────────────────────────────────────────── */}
        <div className="flex items-center gap-2 px-0.5" style={{ marginTop: '-2px' }}>
          <Clock size={12} className="flex-shrink-0" style={{ color: ICON_MUTED }} />
          <span style={{ fontSize: '11px', color: TEXT_SECONDARY }}>{t('buggy_eta_preview')}</span>
        </div>

        {/* ── Book button ────────────────────────────────────────── */}
        <button
          onClick={onBook}
          disabled={!destination || isBooking}
          className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2.5 transition-all active:scale-[0.97] touch-manipulation min-h-[56px]"
          style={{
            background: destination && !isBooking
              ? 'linear-gradient(135deg, #c48a3a 0%, #a3712a 100%)'
              : '#e5e7eb',
            color: destination && !isBooking ? '#fff' : '#9ca3af',
            boxShadow: destination && !isBooking
              ? `0 4px 22px ${rgba(0.4)}, 0 2px 6px rgba(0,0,0,0.08)`
              : 'none',
            letterSpacing: '0.01em',
          }}
        >
          {isBooking
            ? <><Loader2 className="w-5 h-5 animate-spin" /><span>{t('processing')}</span></>
            : splitBookingCount > 1
              ? <><Car className="w-5 h-5" /><span>{t('split_book_btn').replace('{count}', String(splitBookingCount))}</span></>
              : <><Car className="w-5 h-5" /><span>{t('request_buggy')}</span></>
          }
        </button>
      </div>

      <LocationPickerModal
        isOpen={showPickupDropdown} title={t('select_pickup_location')}
        locations={locations} selectedLocation={pickup} excludeLocation={destination}
        onSelect={onPickupChange} onClose={() => onShowPickupDropdown(false)}
        onValidationError={onValidationError} themeColor="blue"
      />
      <LocationPickerModal
        isOpen={showDestinationDropdown} title={t('select_destination_location')}
        locations={locations} selectedLocation={destination} excludeLocation={pickup}
        onSelect={onDestinationChange} onClose={() => onShowDestinationDropdown(false)}
        onValidationError={onValidationError} themeColor="emerald"
      />
    </div>
  );
};
