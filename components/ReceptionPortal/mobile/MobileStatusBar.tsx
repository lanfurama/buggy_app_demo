import React from 'react';
import { AlertCircle, Users, CheckCircle } from 'lucide-react';
import { useTranslation } from '../../../contexts/LanguageContext';

interface MobileStatusBarProps {
  pendingCount: number;
  onlineDrivers: number;
  completedToday: number;
}

/**
 * Compact status bar shown below the header on mobile.
 * Displays key metrics at a glance: pending rides, online drivers, completed today.
 * Hidden on md+ screens (desktop shows inline stats).
 */
const MobileStatusBar: React.FC<MobileStatusBarProps> = ({
  pendingCount,
  onlineDrivers,
  completedToday,
}) => {
  const { t } = useTranslation();

  return (
    <div className="md:hidden flex items-center justify-around px-3 py-3 bg-white border-b border-gray-100">
      <StatusPill
        icon={<AlertCircle size={18} className="text-orange-500" />}
        value={pendingCount}
        label={t('rp_pending')}
        color="orange"
      />
      <div className="w-px h-7 bg-gray-200" />
      <StatusPill
        icon={<Users size={18} className="text-emerald-600" />}
        value={onlineDrivers}
        label={t('rp_online')}
        color="emerald"
      />
      <div className="w-px h-7 bg-gray-200" />
      <StatusPill
        icon={<CheckCircle size={18} className="text-blue-500" />}
        value={completedToday}
        label={t('rp_done')}
        color="blue"
      />
    </div>
  );
};

interface StatusPillProps {
  icon: React.ReactNode;
  value: number;
  label: string;
  color: string;
}

const StatusPill: React.FC<StatusPillProps> = ({ icon, value, label }) => (
  <div className="flex items-center gap-2">
    {icon}
    <span className="text-lg font-bold text-gray-800 tabular-nums">{value}</span>
    <span className="text-xs text-gray-500">{label}</span>
  </div>
);

export default MobileStatusBar;
