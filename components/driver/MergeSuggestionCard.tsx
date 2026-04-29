import React from 'react';
import { Users, Loader2, Check, X, ArrowUpRight } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { MergeSuggestion } from './hooks/useDriverMerge';

interface MergeSuggestionCardProps {
    suggestion: MergeSuggestion;
    onAccept: () => void;
    onReject: () => void;
    isMerging: boolean;
}

export const MergeSuggestionCard: React.FC<MergeSuggestionCardProps> = React.memo(({
    suggestion,
    onAccept,
    onReject,
    isMerging
}) => {
    const { t } = useTranslation();
    const { ride1, ride2 } = suggestion;
    const totalGuests = (ride1.guestCount || 1) + (ride2.guestCount || 1);
    const guestWord = totalGuests === 1 ? t('guest') : t('guests');

    return (
        <div className="rounded-[16px] bg-amber-50 border border-amber-200 shadow-[0_4px_16px_rgba(245,158,11,0.12)] mx-3 my-2 p-3.5">
            {/* Header */}
            <div className="flex items-center gap-2 mb-2.5">
                <div className="w-9 h-9 rounded-full bg-amber-500 flex items-center justify-center flex-shrink-0">
                    <Users size={16} className="text-white" strokeWidth={2.25} />
                </div>
                <span className="font-barlow font-semibold text-[14px] text-amber-950 leading-tight tracking-tight flex-1">
                    {t('driver_merge_title')}
                </span>
                <span className="font-barlow text-[11px] font-bold text-amber-900 bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-full flex-shrink-0 tabular-nums">
                    {totalGuests} {guestWord}
                </span>
            </div>

            {/* Rides with Instrument Serif for room numbers */}
            <div className="flex items-center gap-2 mb-3 flex-wrap">
                <span className="font-barlow font-bold text-[16px] leading-tight text-[#0a0a0a] tracking-tight px-2 py-0.5 rounded-md bg-white border border-amber-200">
                    {ride1.roomNumber}
                </span>
                <span className="font-barlow text-[12px] text-gray-500">({ride1.guestCount || 1})</span>
                <span className="font-barlow text-gray-400 font-semibold text-[16px]">+</span>
                <span className="font-barlow font-bold text-[16px] leading-tight text-[#0a0a0a] tracking-tight px-2 py-0.5 rounded-md bg-white border border-amber-200">
                    {ride2.roomNumber}
                </span>
                <span className="font-barlow text-[12px] text-gray-500">({ride2.guestCount || 1})</span>
            </div>

            {/* Actions */}
            <div className="flex items-stretch gap-2">
                <button
                    onClick={onAccept}
                    disabled={isMerging}
                    className="flex-1 flex items-center justify-between gap-2 rounded-full bg-amber-600 hover:bg-amber-700 pl-5 pr-1.5 py-1.5 font-barlow font-semibold text-[14px] text-white disabled:opacity-50 touch-manipulation active:scale-[0.98] transition-transform min-h-[52px]"
                >
                    <span className="flex items-center gap-2 tracking-tight">
                        {isMerging ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} strokeWidth={2.5} />}
                        <span className="truncate">{t('driver_accept_merge')}</span>
                    </span>
                    {!isMerging && (
                        <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center flex-shrink-0">
                            <ArrowUpRight size={14} className="text-amber-600" strokeWidth={2.5} />
                        </span>
                    )}
                </button>
                <button
                    onClick={onReject}
                    disabled={isMerging}
                    className="w-14 min-h-[52px] flex-shrink-0 bg-white hover:bg-gray-50 active:bg-gray-100 text-gray-500 rounded-full flex items-center justify-center disabled:opacity-50 touch-manipulation active:scale-95 transition-all border border-gray-200"
                    aria-label={t('driver_reject_merge')}
                    title={t('driver_reject_merge')}
                >
                    <X size={20} strokeWidth={2.25} />
                </button>
            </div>
        </div>
    );
});
