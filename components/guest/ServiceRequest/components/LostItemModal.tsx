// Extracted from components/ServiceHistory.tsx — lost item report modal.
import React from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';

interface LostItemModalProps {
  description: string;
  isSubmitting: boolean;
  onDescriptionChange: (v: string) => void;
  onSubmit: () => void;
  onDismiss: () => void;
}

export const LostItemModal: React.FC<LostItemModalProps> = ({ description, isSubmitting, onDescriptionChange, onSubmit, onDismiss }) => {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))', paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm sm:max-w-md w-full p-4 sm:p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <AlertCircle className="text-amber-600" size={24} />
            {t('report_lost_item')}
          </h3>
          <button onClick={onDismiss} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{t('item_description')} <span className="text-red-500">*</span></label>
            <textarea
              value={description}
              onChange={e => onDescriptionChange(e.target.value)}
              placeholder={t('lost_item_description_placeholder')}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-200 outline-none resize-none"
              rows={4}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={onDismiss} className="flex-1 py-3 px-4 border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50">{t('cancel')}</button>
            <button onClick={onSubmit} disabled={isSubmitting || !description.trim()} className="flex-1 py-3 px-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting ? t('submitting') : t('submit_report')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
