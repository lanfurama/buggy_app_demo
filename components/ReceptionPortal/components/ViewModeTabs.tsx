import React from 'react';
import { Car, BarChart3, TrendingUp } from 'lucide-react';
import { ViewMode } from '../types';
import { useTranslation } from '../../../contexts/LanguageContext';

interface ViewModeTabsProps {
  viewMode: ViewMode;
  onChangeMode: (mode: ViewMode) => void;
}

const ViewModeTabs: React.FC<ViewModeTabsProps> = ({ viewMode, onChangeMode }) => {
  const { t } = useTranslation();
  const tabs: Array<{ mode: ViewMode; icon: React.ElementType; label: string; activeClass: string }> = [
    { mode: 'BUGGY', icon: Car, label: t('rp_buggy_fleet'), activeClass: 'bg-emerald-600 text-white shadow-sm' },
    { mode: 'REPORTS', icon: BarChart3, label: t('rp_reports'), activeClass: 'bg-purple-600 text-white shadow-sm' },
    { mode: 'PERFORMANCE', icon: TrendingUp, label: t('rp_performance'), activeClass: 'bg-indigo-600 text-white shadow-sm' },
  ];

  return (
    <nav
      role="navigation"
      aria-label={t('rp_view_mode_nav')}
      className="hidden md:flex flex-nowrap items-stretch gap-2 mb-3 md:mb-4 overflow-x-auto pb-1 -mx-1 px-1 md:mx-0 md:px-4 scrollbar-thin snap-x snap-mandatory"
    >
      {tabs.map(({ mode, icon: Icon, label, activeClass }) => (
        <button
          key={mode}
          onClick={() => onChangeMode(mode)}
          aria-current={viewMode === mode ? 'page' : undefined}
          aria-label={`Switch to ${label} view`}
          className={`snap-start shrink-0 flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-4 py-2.5 rounded-xl font-semibold text-xs md:text-sm min-h-[48px] md:min-h-[44px] touch-manipulation ${
            viewMode === mode ? activeClass : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <Icon size={16} className="md:w-[18px] md:h-[18px]" aria-hidden="true" />
          <span className="whitespace-nowrap">{label}</span>
        </button>
      ))}
    </nav>
  );
};

export default ViewModeTabs;
