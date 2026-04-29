import React from 'react';
import { Car, BarChart3, TrendingUp } from 'lucide-react';
import { User, RideRequest } from '../../../types';
import { ViewMode } from '../types';
import BuggyNotificationBell from '../../BuggyNotificationBell';
import { useTranslation } from '../../../contexts/LanguageContext';

interface PortalHeaderProps {
  user: User;
  viewMode: ViewMode;
  rides: RideRequest[];
  users: User[];
  soundEnabled: boolean;
  onSoundToggle: (enabled: boolean) => void;
  onLogout: () => void;
}

const PortalHeader: React.FC<PortalHeaderProps> = ({
  user,
  viewMode,
  rides,
  users,
  soundEnabled,
  onSoundToggle,
  onLogout,
}) => {
  const { t } = useTranslation();
  const viewConfig = {
    BUGGY: { icon: Car, bgClass: 'bg-emerald-700', subtitleKey: 'rp_buggy_fleet_mgmt' },
    REPORTS: { icon: BarChart3, bgClass: 'bg-purple-600', subtitleKey: 'rp_service_request_mgmt' },
    PERFORMANCE: { icon: TrendingUp, bgClass: 'bg-indigo-600', subtitleKey: 'rp_service_request_mgmt' },
  };

  const config = viewConfig[viewMode] || viewConfig.BUGGY;
  const Icon = config.icon;

  return (
    <header
      role="banner"
      aria-label={t('rp_dispatch_center')}
      className="bg-emerald-900 text-white py-2 md:py-3 px-3 md:px-4 flex justify-between items-center shadow-lg sticky top-0 z-20"
    >
      <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
        <img src="/logo.png" alt="Logo" className="w-10 h-10 object-contain bg-white/90 rounded-full p-0.5 shadow-md flex-shrink-0" />
        <div className={`w-8 h-8 md:w-10 md:h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${config.bgClass}`}>
          <Icon size={20} className="md:w-6 md:h-6 text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-sm md:text-lg font-bold truncate">{t('rp_dispatch_center')}</h1>
          <p className="text-[10px] md:text-xs text-emerald-100 truncate">{t(config.subtitleKey)}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 md:gap-3 flex-shrink-0">
        {viewMode === 'BUGGY' && (
          <BuggyNotificationBell
            rides={rides}
            users={users}
            onNavigate={() => {}}
            soundEnabled={soundEnabled}
            onSoundToggle={(enabled) => {
              onSoundToggle(enabled);
              localStorage.setItem('reception_sound_enabled', String(enabled));
            }}
            localStorageKey="reception_sound_enabled"
            showCompleted={true}
            showAssigned={true}
            showActive={true}
          />
        )}
        <div className="text-right hidden sm:block">
          <div className="text-xs md:text-sm font-semibold">{user.lastName || 'Hotline'}</div>
          <div className="text-[10px] md:text-xs text-emerald-100">ID: {user.id || 'N/A'}</div>
        </div>
        <button
          onClick={onLogout}
          aria-label={t('logout')}
          className="text-xs md:text-sm bg-emerald-800 px-2 md:px-3 py-1.5 md:py-2 rounded hover:bg-emerald-700 border border-emerald-700 flex items-center gap-1 min-h-[36px] touch-manipulation"
        >
          <span className="hidden sm:inline">{t('logout')}</span>
          <span className="sm:hidden">{t('logout')}</span>
        </button>
      </div>
    </header>
  );
};

export default PortalHeader;
