// Migrated from components/ServiceBooking.tsx — orchestrator only, no inline render logic.
import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { ArrowLeft, ShoppingBag, Sparkles, QrCode, MapPin, X } from 'lucide-react';
import { SkeletonList } from '../../Skeleton';
import ServiceChat from '../../ServiceChat';
import { useTranslation } from '../../../contexts/LanguageContext';
import { useToast } from '../../../hooks/useToast';
import { getServiceBookingVisuals } from '../../../config/serviceVisual';
import { getMenu } from './services/menuService';
import { useServiceCart } from './hooks/useServiceCart';
import { useServiceSearch } from './hooks/useServiceSearch';
import { useServiceFilters } from './hooks/useServiceFilters';
import { ServiceSearchBar } from './components/ServiceSearchBar';
import { ServiceFilters } from './components/ServiceFilters';
import { MenuItemList } from './components/MenuItemList';
import { ServiceCart } from './components/ServiceCart';
import { getLocalizedValue } from '../../../utils/i18nUtils';
import type { ServiceRequestProps, QrLocationData } from './types';
import type { MenuItem } from './types';

const QrScannerModal = lazy(() => import('./components/QrScannerModal'));

const ServiceRequestModule: React.FC<ServiceRequestProps> = React.memo(({ type, user, onBack }) => {
  const { t, language, resortConfig } = useTranslation();
  const toast = useToast();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  const [qrLocation, setQrLocation] = useState<QrLocationData | null>(null);
  const [showQrScanner, setShowQrScanner] = useState(false);

  const categoryMap: Record<string, 'Dining' | 'Spa' | 'Pool' | 'Butler'> = { DINING: 'Dining', SPA: 'Spa', POOL: 'Pool', BUTLER: 'Butler' };
  const loadMenu = () => {
    setIsLoading(true); setLoadError(null);
    const t_ = setTimeout(() => { setIsLoading(false); setLoadError(t('error_request_timeout')); }, 15000);
    getMenu(categoryMap[type], language).then(d => { clearTimeout(t_); setItems(d); }).catch(err => { clearTimeout(t_); console.error(err); setLoadError(t('error_load_menu')); }).finally(() => setIsLoading(false));
    return () => clearTimeout(t_);
  };
  useEffect(loadMenu, [type, language]);

  const { cart, cartItems, addToCart, removeFromCart, addingItemId, totalPrice, totalCount, isSubmitting, isOrderPlaced, handlePlaceOrder, showConfirm, setShowConfirm, confirmAndPlace } = useServiceCart({ serviceType: type, roomNumber: user.roomNumber, qrLocation, onOrderPlaced: onBack, onError: (msg) => toast.error(msg) });
  const search = useServiceSearch(type, items);
  const filters = useServiceFilters(type, search.filteredItems);

  const config = useMemo(() => {
    const v = getServiceBookingVisuals(type, resortConfig);
    const titleKey = type === 'DINING' ? 'dining' : type === 'SPA' ? 'spa' : type === 'POOL' ? 'pool' : 'butler';
    const subtitleKey = `${titleKey}_subtitle` as any;
    return { gradient: v.bookingGradient, btnGradient: v.bookingBtnGradient, bookingPageBg: v.bookingPageBg, title: t(titleKey), subtitle: t(subtitleKey) };
  }, [type, resortConfig, t]);

  const hasActiveFilters = search.searchQuery !== '' || filters.priceFilter !== 'ALL' || filters.dietaryFilter !== 'ALL' || filters.durationFilter !== 'ALL';

  // Click-outside for suggestions
  useEffect(() => {
    const h = (e: MouseEvent) => { if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node) && search.searchInputRef.current && !search.searchInputRef.current.contains(e.target as Node)) search.setShowSuggestions(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  if (isOrderPlaced) return (
    <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-emerald-50 via-teal-50 to-blue-50 p-8 text-center">
      <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-3xl flex items-center justify-center mb-6 shadow-2xl shadow-emerald-300/50"><Sparkles className="w-12 h-12 text-white" /></div>
      <h2 className="text-3xl font-bold mb-3 text-gray-800">{t('request_received')}</h2>
      <p className="text-gray-600 text-lg">{t('request_confirm_msg')}</p>
    </div>
  );

  return (
    <div className={`flex flex-col h-full min-h-0 relative overflow-x-hidden ${config.bookingPageBg}`}>
      <div className={`px-3 py-1.5 text-white shadow-lg bg-gradient-to-r ${config.gradient} flex items-center justify-between z-10 border-b border-white/20`} style={{ paddingTop: 'max(0.375rem, env(safe-area-inset-top))' }}>
        <div className="flex items-center flex-1 min-w-0">
          <button onClick={onBack} className="mr-1.5 text-white/90 rounded-full p-1.5 flex-shrink-0"><ArrowLeft className="w-4 h-4" /></button>
          <div className="flex-1 min-w-0"><h2 className="text-xl font-bold tracking-tight truncate leading-tight">{config.title}</h2><p className="text-xs text-white/80 mt-px truncate">{config.subtitle}</p></div>
        </div>
        <div className="flex items-center gap-1 ml-1.5 flex-shrink-0">
          <button onClick={() => setShowQrScanner(true)} className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 touch-manipulation" title={t('qr_scan_title')}>
            <QrCode className="w-4 h-4" />
          </button>
          <div className="relative">
            <div className="p-1.5 rounded-full bg-white/10"><ShoppingBag className="w-4 h-4" /></div>
            {totalCount > 0 && <span className="absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-pink-600 text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full shadow-lg border-2 border-white">{totalCount}</span>}
          </div>
        </div>
      </div>
      {/* QR Location badge */}
      {qrLocation && (
        <div className="mx-3 mt-2 flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
          <MapPin className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="text-sm font-medium text-emerald-800 flex-1 truncate">{qrLocation.locationName}</span>
          <button onClick={() => setQrLocation(null)} className="p-0.5 rounded-full text-emerald-400 hover:text-emerald-600 touch-manipulation">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-4">
        {isLoading ? <SkeletonList count={4} variant="menu-item" /> : loadError ? (
          <div className="text-center py-16 px-4"><p className="text-red-500 font-medium">{loadError}</p><button onClick={loadMenu} className="mt-4 px-5 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold">{t('retry')}</button></div>
        ) : (
          <>
            <div className="mb-4 space-y-2.5">
              <ServiceSearchBar serviceType={type} searchQuery={search.searchQuery} suggestions={search.suggestions} history={search.history} showSuggestions={search.showSuggestions} searchInputRef={search.searchInputRef} suggestionsRef={suggestionsRef} onQueryChange={search.handleQueryChange} onSuggestionClick={search.handleSuggestionClick} onSearchSubmit={search.handleSearchSubmit} onClearQuery={() => { search.setSearchQuery(''); search.setShowSuggestions(false); }} onClearHistory={search.handleClearHistory} />
              <ServiceFilters serviceType={type} priceFilter={filters.priceFilter} dietaryFilter={filters.dietaryFilter} durationFilter={filters.durationFilter} sortBy={filters.sortBy} onPriceChange={filters.setPriceFilter} onDietaryChange={filters.setDietaryFilter} onDurationChange={filters.setDurationFilter} onSortChange={filters.setSortBy} />
            </div>
            <MenuItemList items={filters.filtered} serviceType={type} addingItemId={addingItemId} hasActiveFilters={hasActiveFilters} onAdd={addToCart} />
          </>
        )}
      </div>
      <ServiceCart serviceType={type} cartItems={cartItems} totalPrice={totalPrice} totalCount={totalCount} isSubmitting={isSubmitting} onSubmit={handlePlaceOrder} onAdd={addToCart} onRemove={removeFromCart} />

      {/* Order confirmation dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4" onClick={() => setShowConfirm(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-5 border-2 border-gray-200" onClick={e => e.stopPropagation()}>
            <h3 className="text-gray-800 font-bold text-base mb-2">{t('confirm_order_title') || 'Confirm Order'}</h3>
            <div className="bg-gray-50 rounded-xl p-3 mb-3 max-h-40 overflow-y-auto space-y-1">
              {cartItems.map(({ item, quantity }) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-gray-700">{getLocalizedValue(item, 'name', language)} x{quantity}</span>
                  <span className="text-gray-600 font-medium">{(item.price * quantity).toLocaleString('vi-VN')}</span>
                </div>
              ))}
            </div>
            {qrLocation && (
              <div className="flex items-center gap-2 bg-emerald-50 rounded-xl px-3 py-2 mb-3">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span className="text-xs font-medium text-emerald-700 truncate">{qrLocation.locationName}</span>
              </div>
            )}
            <div className="flex justify-between items-center mb-4 px-1">
              <span className="font-bold text-gray-800">{t('total') || 'Total'}</span>
              <span className="font-black text-lg text-gray-900">{totalPrice.toLocaleString('vi-VN')} VND</span>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowConfirm(false)} className="flex-1 py-2.5 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold text-sm hover:bg-gray-50">{t('back')}</button>
              <button onClick={confirmAndPlace} disabled={isSubmitting} className={`flex-1 py-2.5 rounded-xl text-white font-bold text-sm bg-gradient-to-r ${config.btnGradient || 'from-emerald-500 to-teal-500'} disabled:opacity-60`}>
                {isSubmitting ? t('placing_order') : t('confirm_order') || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ServiceChat serviceType={type} roomNumber={user.roomNumber} label={type === 'DINING' ? t('kitchen') : type === 'SPA' ? t('therapist') : type === 'BUTLER' ? t('butler') : t('staff')} />

      {/* QR Scanner Modal */}
      <Suspense fallback={null}>
        <QrScannerModal
          isOpen={showQrScanner}
          onClose={() => setShowQrScanner(false)}
          onScanSuccess={(data) => { setQrLocation(data); setShowQrScanner(false); }}
        />
      </Suspense>
    </div>
  );
});

ServiceRequestModule.displayName = 'ServiceRequestModule';
export default ServiceRequestModule;
