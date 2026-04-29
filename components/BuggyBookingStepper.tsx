// 4-step visual progress indicator for the buggy booking flow (pickup → destination → details → ready)
import React from 'react';
import { Car, CheckCircle } from 'lucide-react';
import { useTranslation } from '../contexts/LanguageContext';

interface BuggyBookingStepperProps {
  pickup: string;
  destination: string;
}

export const BuggyBookingStepper: React.FC<BuggyBookingStepperProps> = ({ pickup, destination }) => {
  const { t } = useTranslation();
  return (
    <div className="mb-1.5">
      <div className="bg-white/90 backdrop-blur-md rounded-[14px] shadow-sm border border-black/[0.04] py-[6px] px-3">
        <div className="flex items-start justify-between relative">
          <div className="absolute top-[9px] left-6 right-6 h-[2px] bg-gray-100/80 -translate-y-1/2 rounded-full" />
          <div
            className="absolute top-[9px] h-[2px] bg-emerald-500 -translate-y-1/2 transition-all duration-500 ease-out rounded-full"
            style={{ left: '1.5rem', width: destination ? 'calc(100% - 3rem)' : pickup ? '33%' : '0%' }}
          />
          {/* Step 1: Pickup */}
          <div className="flex flex-col items-center relative z-10 flex-1">
            <div className={`w-[18px] h-[18px] rounded-full flex items-center justify-center border transition-all duration-300 ${pickup ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-200/50' : 'bg-white border-gray-200 text-gray-300'}`}>
              {pickup ? <CheckCircle className="w-3 h-3" strokeWidth={3} /> : <div className="w-1 h-1 rounded-full bg-current" />}
            </div>
            <span className={`text-[9px] font-bold mt-1 uppercase tracking-wide text-center leading-none transition-colors ${pickup ? 'text-emerald-600' : 'text-gray-400'}`}>{t('pickup_point')}</span>
          </div>
          {/* Step 2: Destination */}
          <div className="flex flex-col items-center relative z-10 flex-1">
            <div className={`w-[18px] h-[18px] rounded-full flex items-center justify-center border transition-all duration-300 ${destination ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-200/50' : pickup ? 'bg-white border-emerald-400 text-emerald-500 shadow-sm' : 'bg-white border-gray-200 text-gray-300'}`}>
              {destination ? <CheckCircle className="w-3 h-3" strokeWidth={3} /> : <div className="w-1 h-1 rounded-full bg-current" />}
            </div>
            <span className={`text-[9px] font-bold mt-1 uppercase tracking-wide text-center leading-none transition-colors ${destination ? 'text-emerald-600' : pickup ? 'text-emerald-500' : 'text-gray-400'}`}>{t('destination')}</span>
          </div>
          {/* Step 3: Details */}
          <div className="flex flex-col items-center relative z-10 flex-1">
            <div className={`w-[18px] h-[18px] rounded-full flex items-center justify-center border transition-all duration-300 ${destination ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-200/50' : 'bg-white border-gray-200 text-gray-300'}`}>
              {destination ? <CheckCircle className="w-3 h-3" strokeWidth={3} /> : <div className="w-1 h-1 rounded-full bg-current" />}
            </div>
            <span className={`text-[9px] font-bold mt-1 uppercase tracking-wide text-center leading-none transition-colors ${destination ? 'text-emerald-600' : 'text-gray-400'}`}>{t('details')}</span>
          </div>
          {/* Step 4: Ready */}
          <div className="flex flex-col items-center relative z-10 flex-1">
            <div className={`w-[18px] h-[18px] rounded-full flex items-center justify-center border transition-all duration-300 ${destination ? 'bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-200/60 animate-pulse' : 'bg-white border-gray-200 text-gray-300'}`}>
              <Car className="w-2.5 h-2.5" />
            </div>
            <span className={`text-[9px] font-bold mt-1 uppercase tracking-wide text-center leading-none transition-colors ${destination ? 'text-emerald-600' : 'text-gray-400'}`}>{t('ready')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
