import React from 'react';
import { Star, ThumbsUp, Trash2, Map, ShoppingBag } from 'lucide-react';
import { ServiceRequest } from '../../../types';
import { useTranslation } from '../../../contexts/LanguageContext';
import { getLocalizedField } from '../../../utils/i18nUtils';
import { SERVICE_ICON, STATUS_COLOR } from '../constants';

interface Props {
  req: ServiceRequest;
  activeRatingId: string | null;
  ratingValue: number;
  ratingComment: string;
  onCancel: (id: string, type: string) => void;
  onRate: (id: string, type: string) => void;
  onSetActiveRatingId: (id: string | null) => void;
  onSetRatingValue: (v: number) => void;
  onSetRatingComment: (v: string) => void;
  onClose: () => void;
}

export const RequestCard: React.FC<Props> = ({
  req, activeRatingId, ratingValue, ratingComment,
  onCancel, onRate, onSetActiveRatingId, onSetRatingValue, onSetRatingComment, onClose,
}) => {
  const { t, language } = useTranslation();
  const isCompleted = req.status === 'COMPLETED';
  const isCancellable = ['PENDING', 'SEARCHING', 'ASSIGNED'].includes(req.status);
  const Icon = SERVICE_ICON[req.type] || ShoppingBag;
  const statusStyle = STATUS_COLOR[req.status] || { bg: 'bg-gray-200', text: 'text-gray-700', border: 'border-gray-400' };

  return (
    <div className="bg-[#ffffff] rounded-2xl shadow-md border-2 border-gray-200 overflow-hidden w-full transition-all hover:shadow-lg">
      <div className="flex items-center gap-2.5 px-3 py-2 border-b-2 border-gray-100 bg-gray-50/50">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0 shadow-inner border border-emerald-200">
          <Icon size={20} className="text-emerald-700" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-extrabold text-gray-900 leading-tight">{t(`category_${req.type.toLowerCase()}`) || req.type}</p>
          <p className="text-[11px] text-gray-500 mt-0.5 font-bold uppercase tracking-tighter">
            {new Date(req.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg border-2 ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border} shadow-sm`}>
          {t(req.status) || req.status}
        </span>
      </div>

      <div className="px-3 py-2 bg-white">
        <div className="flex gap-2.5">
          <div className="w-1.5 h-auto bg-emerald-500 rounded-full flex-shrink-0 shadow-sm" />
          <p className="text-[13px] text-gray-700 leading-relaxed font-semibold italic">"{getLocalizedField(req.details, language)}"</p>
        </div>
      </div>

      {(isCancellable || (req.type === 'BUGGY' && !isCompleted && req.status !== 'CANCELLED') || (isCompleted && !req.rating) || activeRatingId === req.id || req.rating) && (
        <div className="px-3 pb-2 flex flex-wrap gap-2 pt-0.5 bg-white">
          {isCancellable && (
            <button onClick={() => onCancel(req.id, req.type)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-100 text-red-700 text-xs font-black hover:bg-red-200 transition-all border-2 border-red-200 active:scale-95 shadow-sm">
              <Trash2 size={13} strokeWidth={3} /> {t('cancel')}
            </button>
          )}
          {req.type === 'BUGGY' && !isCompleted && req.status !== 'CANCELLED' && (
            <button onClick={onClose} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-black hover:bg-emerald-800 transition-all shadow-md border-2 border-emerald-800 active:scale-95 touch-manipulation min-h-[36px]">
              <Map size={13} strokeWidth={3} /> {t('track')}
            </button>
          )}
          {isCompleted && !req.rating && activeRatingId !== req.id && (
            <button onClick={() => onSetActiveRatingId(req.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-black hover:bg-amber-200 transition-all border-2 border-amber-200 active:scale-95 shadow-sm">
              <ThumbsUp size={13} strokeWidth={3} /> {t('rate_service')}
            </button>
          )}
          {activeRatingId === req.id && (
            <div className="w-full space-y-3 pt-2 bg-gray-50 p-3 rounded-2xl border-2 border-amber-200">
              <div className="flex justify-center gap-3">
                {[1, 2, 3, 4, 5].map(v => (
                  <button key={v} onClick={() => onSetRatingValue(v)} className="transition-transform active:scale-125">
                    <Star size={28} className={v <= ratingValue ? 'fill-amber-500 text-amber-500' : 'text-gray-300'} strokeWidth={2} />
                  </button>
                ))}
              </div>
              <input type="text" value={ratingComment} onChange={e => onSetRatingComment(e.target.value)} placeholder={t('feedback_placeholder') || 'How was it?'} className="w-full text-sm px-4 py-3 rounded-xl border-2 border-gray-200 bg-white outline-none focus:border-emerald-500 transition-all font-semibold" />
              <div className="flex gap-2">
                <button onClick={() => onSetActiveRatingId(null)} className="flex-1 py-3 text-xs font-black text-gray-600 rounded-xl border-2 border-gray-200 bg-white hover:bg-gray-100 active:scale-95 transition-all">{t('cancel')}</button>
                <button onClick={() => onRate(req.id, req.type)} className="flex-1 py-3 text-xs font-black text-white rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-95 transition-all shadow-md border-2 border-emerald-800">{t('submit')}</button>
              </div>
            </div>
          )}
          {req.rating && (
            <div className="w-full flex flex-col gap-2 py-2 bg-amber-50 p-3 rounded-xl border-2 border-amber-200/50">
              <div className="flex items-center gap-2">
                <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => (<Star key={i} size={14} className={i < (req.rating || 0) ? 'fill-amber-500 text-amber-500' : 'text-gray-300'} strokeWidth={2} />))}</div>
                <span className="text-[10px] font-black text-amber-700 uppercase tracking-widest">{t('your_rating') || 'Your Rating'}</span>
              </div>
              {req.feedback && <p className="text-[11px] text-gray-700 italic font-bold leading-tight">"{req.feedback}"</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
