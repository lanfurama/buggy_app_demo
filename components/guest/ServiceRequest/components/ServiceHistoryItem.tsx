// Extracted from components/ServiceHistory.tsx — single history item card.
import React from 'react';
import { Clock, ShoppingBag, Car, Utensils, Sparkles, Waves, User as UserIcon, Star, ThumbsUp, AlertCircle, GitMerge } from 'lucide-react';
import type { ServiceRequest } from '../types';
import { getLocalizedValue } from '../../../../utils/i18nUtils';

const getIcon = (type: string) => {
  if (type === 'DINING') return <Utensils size={16} />;
  if (type === 'SPA') return <Sparkles size={16} />;
  if (type === 'BUGGY') return <Car size={16} />;
  if (type === 'POOL') return <Waves size={16} />;
  if (type === 'BUTLER') return <UserIcon size={16} />;
  return <ShoppingBag size={16} />;
};
const iconBg = (type: string) => type === 'DINING' ? 'bg-gradient-to-br from-orange-100 to-red-100 text-orange-600 border-orange-200' : type === 'SPA' ? 'bg-gradient-to-br from-purple-100 to-pink-100 text-purple-600 border-purple-200' : type === 'BUGGY' ? 'bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-600 border-emerald-200' : 'bg-gradient-to-br from-blue-100 to-cyan-100 text-blue-600 border-blue-200';

interface Props {
  req: ServiceRequest;
  language: string;
  activeRatingId: string | null;
  ratingValue: number;
  ratingComment: string;
  isSubmittingRating: boolean;
  onOpenRating: (id: string) => void;
  onCloseRating: () => void;
  onSetRatingValue: (v: number) => void;
  onSetRatingComment: (v: string) => void;
  onSubmitRating: (id: string, type?: string) => void;
  onOpenLostItem: (rideId: string) => void;
  t: (key: string) => string;
}

const getDetails = (req: ServiceRequest, lang: string) => req.items?.length ? req.items.map(i => getLocalizedValue(i, 'name', lang)).join(', ') : req.details;

export const ServiceHistoryItem: React.FC<Props> = ({ req, language, activeRatingId, ratingValue, ratingComment, isSubmittingRating, onOpenRating, onCloseRating, onSetRatingValue, onSetRatingComment, onSubmitRating, onOpenLostItem, t }) => {
  const notes = req.notes || '';
  const lostItems: string[] = [];
  let regularNotes = '';
  notes.split('\n').forEach(line => {
    const l = line.trim();
    if (l.startsWith('[Lost Item Report -')) { const m = l.match(/\[Lost Item Report - .+?\] (.+)/); lostItems.push(m?.[1]?.trim() || l.replace(/\[Lost Item Report - .+?\]\s*/, '').trim()); }
    else if (l) regularNotes += (regularNotes ? '\n' : '') + l;
  });
  return (
    <div className="backdrop-blur-sm bg-white/95 p-3 rounded-2xl shadow-lg border-2 border-gray-100/60 flex flex-col hover:shadow-xl" style={{ boxShadow: '0 4px 20px -5px rgba(0,0,0,0.1)' }}>
      <div className="flex items-start gap-3">
        <div className={`p-2.5 rounded-xl flex-shrink-0 shadow-md border-2 ${iconBg(req.type)}`}>{getIcon(req.type)}</div>
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-1">
            <p className="font-bold text-gray-800 text-sm">{req.type === 'BUGGY' ? t('buggy') : t(req.type.toLowerCase())}</p>
            <span className={`text-xs font-bold px-2 py-1 rounded-full border-2 shadow-sm ${req.status === 'COMPLETED' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>{t(req.status)}</span>
          </div>
          <p className="text-xs text-gray-600 mt-1 line-clamp-1 font-medium">{getDetails(req, language)}</p>
          {req.type === 'BUGGY' && (
            <div className="mt-1.5 space-y-1.5">
              {req.isMerged && <div className="flex items-center gap-1.5 text-xs text-indigo-700 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-200"><GitMerge size={12} className="text-indigo-500 flex-shrink-0" /><span className="font-semibold">{t('merged_ride')}</span></div>}
              {req.guestCount && <div className="flex items-center gap-1.5 text-xs text-gray-600"><span className="font-semibold">👥</span><span>{req.guestCount} {req.guestCount === 1 ? t('guest') : t('guests')}</span></div>}
              {regularNotes && <div className="flex items-start gap-1.5 text-xs text-gray-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200"><span className="font-semibold text-amber-600 flex-shrink-0 mt-0.5">📝</span><span className="flex-1 line-clamp-2">{regularNotes}</span></div>}
              {lostItems.map((r, i) => <div key={i} className="flex items-start gap-1.5 text-xs text-red-700 bg-red-50 px-2 py-1 rounded-lg border border-red-200"><AlertCircle size={12} className="text-red-600 flex-shrink-0 mt-0.5" /><span className="flex-1 font-medium">{t('lost_item_label')}: {r}</span></div>)}
            </div>
          )}
          <p className="text-xs text-gray-500 mt-2 flex items-center gap-1"><Clock size={12} className="text-gray-400" />{new Date(req.timestamp).toLocaleString()}</p>
        </div>
      </div>
      {req.status === 'COMPLETED' && (
        <div className="mt-3 pt-3 border-t-2 border-gray-100 space-y-2">
          {req.rating ? (
            <div className="flex items-center justify-between bg-gradient-to-r from-amber-50 to-yellow-50 p-2 rounded-xl border border-amber-200">
              <div className="flex text-amber-400 gap-0.5">{[...Array(req.rating)].map((_, i) => <Star key={i} size={14} fill="currentColor" />)}</div>
              {req.feedback && <span className="text-xs text-gray-600 italic">"{req.feedback}"</span>}
            </div>
          ) : activeRatingId === req.id ? (
            <div className="bg-gradient-to-br from-gray-50 to-blue-50 p-3 rounded-xl border-2 border-gray-200">
              <div className="flex items-center justify-center space-x-2 mb-3">{[1,2,3,4,5].map(s => <button key={s} onClick={() => onSetRatingValue(s)}><Star size={22} className={s <= ratingValue ? 'fill-amber-400 text-amber-400' : 'text-gray-200'} /></button>)}</div>
              <input type="text" placeholder={t('comments_optional')} className="w-full text-xs bg-white border-2 border-gray-200 rounded-xl p-2.5 mb-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-400" value={ratingComment} onChange={e => onSetRatingComment(e.target.value)} />
              <div className="flex space-x-2">
                <button onClick={onCloseRating} disabled={isSubmittingRating} className="flex-1 py-2 text-xs text-gray-600 rounded-xl border-2 border-gray-200 disabled:opacity-50 font-semibold">{t('cancel')}</button>
                <button onClick={() => onSubmitRating(req.id, req.type)} disabled={isSubmittingRating} className="flex-1 py-2 text-xs bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-bold disabled:opacity-50">{isSubmittingRating ? t('submitting') : t('submit')}</button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => onOpenRating(req.id)} className="flex-1 py-2 flex items-center justify-center text-xs text-emerald-700 font-bold bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border-2 border-emerald-200 shadow-md"><ThumbsUp size={14} className="mr-1.5" />{t('rate_service')}</button>
              {req.type === 'BUGGY' && <button onClick={() => onOpenLostItem(req.id)} className="flex-1 py-2 flex items-center justify-center text-xs text-amber-700 font-bold bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border-2 border-amber-200 shadow-md"><AlertCircle size={14} className="mr-1.5" />{t('report_lost_item')}</button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
