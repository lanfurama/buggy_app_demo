import React from 'react';
import { Car, Plus, List, BarChart3, TrendingUp } from 'lucide-react';
import { useTranslation } from '../../../contexts/LanguageContext';

export type MobileTab = 'BUGGY' | 'REPORTS' | 'PERFORMANCE';

interface MobileBottomTabBarProps {
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
  onCreatePress: () => void;
  pendingCount: number;
}

/**
 * Fixed bottom tab bar for mobile navigation.
 * Hidden on md+ screens. The center "Create" button opens the ride modal directly.
 */
const MobileBottomTabBar: React.FC<MobileBottomTabBarProps> = ({
  activeTab,
  onTabChange,
  onCreatePress,
  pendingCount,
}) => {
  const { t } = useTranslation();

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label={t('rp_view_mode_nav')}
    >
      <div className="flex items-end justify-around px-2 pt-1 pb-1">
        {/* Dispatch tab */}
        <TabButton
          active={activeTab === 'BUGGY'}
          onClick={() => onTabChange('BUGGY')}
          icon={<Car size={20} />}
          label={t('rp_dispatch')}
          badge={pendingCount > 0 ? pendingCount : undefined}
        />

        {/* Create - center, elevated */}
        <button
          type="button"
          onClick={onCreatePress}
          className="flex flex-col items-center justify-center -mt-4 touch-manipulation"
          aria-label={t('rp_create_new_ride')}
        >
          <div className="w-14 h-14 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 active:scale-95 transition-transform">
            <Plus size={26} strokeWidth={2.5} />
          </div>
          <span className="text-[10px] font-bold text-emerald-700 mt-0.5">{t('rp_create_ride')}</span>
        </button>

        {/* Reports tab */}
        <TabButton
          active={activeTab === 'REPORTS'}
          onClick={() => onTabChange('REPORTS')}
          icon={<BarChart3 size={20} />}
          label={t('rp_reports')}
        />
      </div>
    </nav>
  );
};

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: number;
}

const TabButton: React.FC<TabButtonProps> = ({ active, onClick, icon, label, badge }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex flex-col items-center justify-center py-1.5 px-3 min-w-[64px] touch-manipulation rounded-lg transition-colors ${
      active ? 'text-emerald-700' : 'text-gray-400'
    }`}
    aria-current={active ? 'page' : undefined}
  >
    <div className="relative">
      {icon}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </div>
    <span className={`text-[10px] mt-0.5 ${active ? 'font-bold' : 'font-medium'}`}>{label}</span>
  </button>
);

export default MobileBottomTabBar;
