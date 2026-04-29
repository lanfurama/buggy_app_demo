import React from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';

interface LoadingOverlayProps {
    loadingAction: string | null;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = React.memo(({ loadingAction }) => {
    const { t } = useTranslation();
    if (!loadingAction) return null;

    const getMessage = () => {
        if (loadingAction.startsWith('pickup-')) return t('driver_loading_picking_up');
        if (loadingAction.startsWith('complete-')) return t('driver_loading_completing');
        return t('driver_loading_processing');
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-white rounded-[24px] shadow-2xl px-7 py-6 flex flex-col items-center gap-4 min-w-[220px]">
                <div className="w-14 h-14 rounded-full bg-[#0a0a0a] flex items-center justify-center">
                    <Loader2 size={22} className="animate-spin text-emerald-400" strokeWidth={2.5} />
                </div>
                <p className="font-barlow font-semibold text-[14px] text-[#0a0a0a] tracking-tight text-center">
                    {getMessage()}
                </p>
            </div>
        </div>
    );
});
