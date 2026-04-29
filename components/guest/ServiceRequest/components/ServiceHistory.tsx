// Migrated from components/ServiceHistory.tsx — filter + list orchestrator.
// Heavy logic extracted to: useServiceHistory, ServiceHistoryItem, LostItemModal.
import React, { useState } from 'react';
import { Filter, ShoppingBag } from 'lucide-react';
import Loading from '../../../Loading';
import type { ServiceRequest } from '../types';
import { ServiceHistoryItem } from './ServiceHistoryItem';
import { LostItemModal } from './LostItemModal';
import { useServiceHistory } from '../hooks/useServiceHistory';
import { useTranslation } from '../../../../contexts/LanguageContext';

interface ServiceHistoryProps {
  history: ServiceRequest[];
  isLoading: boolean;
  onHistoryUpdate?: () => void;
}

type HistoryFilter = 'ALL' | 'DINING' | 'SPA' | 'POOL' | 'BUGGY' | 'BUTLER';

export const ServiceHistory: React.FC<ServiceHistoryProps> = ({ history, isLoading, onHistoryUpdate }) => {
  const { t, language } = useTranslation();
  const [serviceFilter, setServiceFilter] = useState<HistoryFilter>('ALL');
  const h = useServiceHistory(onHistoryUpdate);
  const filtered = serviceFilter === 'ALL' ? history : history.filter(r => r.type === serviceFilter);

  return (
    <>
      <div>
        <div className="flex items-center justify-between mb-3 px-2">
          <div className="flex items-center gap-2">
            <div className="w-1 h-6 bg-gradient-to-b from-blue-500 to-cyan-600 rounded-full" />
            <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide">{t('completed_orders')}</h4>
          </div>
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <select value={serviceFilter} onChange={e => setServiceFilter(e.target.value as HistoryFilter)} className="text-xs font-semibold bg-white text-gray-700 border-2 border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-400">
              <option value="ALL">{t('filter_all')}</option>
              <option value="BUGGY">{t('buggy')}</option>
              <option value="DINING">{t('dining')}</option>
              <option value="SPA">{t('spa')}</option>
              <option value="POOL">{t('pool')}</option>
              <option value="BUTLER">{t('butler')}</option>
            </select>
          </div>
        </div>
        {isLoading ? <Loading size="sm" message={t('loading') || 'Loading history...'} /> : filtered.length === 0 ? (
          <div className="text-center py-6 sm:py-10 px-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3"><ShoppingBag className="w-7 h-7 sm:w-8 sm:h-8 text-gray-400" /></div>
            <p className="text-gray-500 font-medium text-sm">{serviceFilter === 'ALL' ? t('no_completed_orders') : t('no_type_orders').replace('{type}', t(serviceFilter.toLowerCase()))}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((req) => (
              <ServiceHistoryItem key={req.id} req={req} language={language} activeRatingId={h.activeRatingId} ratingValue={h.ratingValue} ratingComment={h.ratingComment} isSubmittingRating={h.isSubmittingRating} onOpenRating={h.openRating} onCloseRating={h.closeRating} onSetRatingValue={h.setRatingValue} onSetRatingComment={h.setRatingComment} onSubmitRating={h.submitRating} onOpenLostItem={h.openLostItem} t={t} />
            ))}
          </div>
        )}
      </div>
      {h.showLostItemModal && <LostItemModal description={h.lostItemDescription} isSubmitting={h.isSubmittingLostItem} onDescriptionChange={h.setLostItemDescription} onSubmit={h.submitLostItem} onDismiss={h.closeLostItem} />}
    </>
  );
};
