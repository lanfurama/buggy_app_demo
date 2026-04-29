import React from 'react';
import { RefreshCw, TrendingUp, Award, Star, Loader2 } from 'lucide-react';
import { User } from '../../../types';
import { DriverPerformanceStats, getDriverPerformanceStats } from '../../../services/dataService';
import { PerformancePeriod } from '../types';
import { useTranslation } from '../../../contexts/LanguageContext';

interface PerformanceViewProps {
  driverPerformanceStats: DriverPerformanceStats[];
  performancePeriod: PerformancePeriod;
  setPerformancePeriod: (p: PerformancePeriod) => void;
  performanceDriverId: string;
  setPerformanceDriverId: (id: string) => void;
  isLoadingPerformance: boolean;
  drivers: User[];
}

const PerformanceView: React.FC<PerformanceViewProps> = ({
  driverPerformanceStats,
  performancePeriod,
  setPerformancePeriod,
  performanceDriverId,
  setPerformanceDriverId,
  isLoadingPerformance,
  drivers,
}) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{t('rp_period')}</label>
            <select
              value={performancePeriod}
              onChange={(e) => setPerformancePeriod(e.target.value as PerformancePeriod)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
            >
              <option value="day">{t('rp_today')}</option>
              <option value="week">{t('rp_last_7_days')}</option>
              <option value="month">{t('rp_this_month')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{t('rp_driver_optional')}</label>
            <select
              value={performanceDriverId}
              onChange={(e) => setPerformanceDriverId(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
            >
              <option value="">{t('rp_all_drivers')}</option>
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.firstName} {driver.lastName} ({driver.roomNumber})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Performance Stats Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="font-semibold text-gray-800 flex items-center gap-2">
            <TrendingUp size={20} className="text-indigo-600" />
            {t('rp_driver_performance_analytics')}
          </h3>
          <span className="text-sm text-gray-500">{driverPerformanceStats.length} {t('rp_drivers')}</span>
        </div>

        {isLoadingPerformance ? (
          <div className="p-10 text-center">
            <Loader2 size={32} className="mx-auto mb-4 text-indigo-600 animate-spin" />
            <p className="text-gray-500">{t('rp_loading_performance')}</p>
          </div>
        ) : driverPerformanceStats.length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            <Award size={48} className="mx-auto mb-4 opacity-20" />
            <p>{t('rp_no_performance_data')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_rank')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_driver')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_total_rides')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_avg_rating')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_avg_response')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_avg_trip_time')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_performance_score')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {driverPerformanceStats.map((stats, index) => {
                  const rank = index + 1;
                  const scoreColor = stats.performance_score >= 80 ? 'text-green-600' :
                    stats.performance_score >= 60 ? 'text-yellow-600' : 'text-red-600';
                  return (
                    <tr key={stats.driver_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">
                        {rank === 1 && <Award size={16} className="inline text-yellow-500 mr-1" />}
                        <span className="font-bold text-gray-700">#{rank}</span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{stats.driver_name}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{stats.total_rides}</td>
                      <td className="px-4 py-3 text-sm">
                        {stats.avg_rating > 0 ? (
                          <div className="flex items-center gap-1">
                            <Star size={14} className="text-yellow-400 fill-yellow-400" />
                            <span className="font-semibold">{stats.avg_rating.toFixed(1)}</span>
                            <span className="text-xs text-gray-400">({stats.rating_count})</span>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {stats.avg_response_time > 0
                          ? `${Math.round(stats.avg_response_time / 1000 / 60)} min`
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {stats.avg_trip_time > 0
                          ? `${Math.round(stats.avg_trip_time / 1000 / 60)} min`
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${stats.performance_score >= 80 ? 'bg-green-500' : stats.performance_score >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                              style={{ width: `${Math.min(stats.performance_score, 100)}%` }}
                            />
                          </div>
                          <span className={`font-bold ${scoreColor} min-w-[50px]`}>
                            {stats.performance_score.toFixed(1)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PerformanceView;
