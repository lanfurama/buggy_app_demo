import React from 'react';
import {
  RefreshCw, Download, Star, ArrowRight, BarChart3, Loader2,
} from 'lucide-react';
import { RideRequest, User, UserRole } from '../../../types';
import { ReportStatistics, exportRidesToCSV, getHistoricalRideReports, getReportStatistics } from '../../../services/dataService';
import { ReportPeriod } from '../types';
import { useTranslation } from '../../../contexts/LanguageContext';

interface ReportsViewProps {
  reportRides: RideRequest[];
  reportStats: ReportStatistics | null;
  reportPeriod: ReportPeriod;
  setReportPeriod: (p: ReportPeriod) => void;
  reportStartDate: string;
  setReportStartDate: (d: string) => void;
  reportEndDate: string;
  setReportEndDate: (d: string) => void;
  reportDriverId: string;
  setReportDriverId: (id: string) => void;
  isLoadingReports: boolean;
  drivers: User[];
  users: User[];
}

const ReportsView: React.FC<ReportsViewProps> = ({
  reportRides,
  reportStats,
  reportPeriod,
  setReportPeriod,
  reportStartDate,
  setReportStartDate,
  reportEndDate,
  setReportEndDate,
  reportDriverId,
  setReportDriverId,
  isLoadingReports,
  drivers,
  users,
}) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{t('rp_period')}</label>
            <select
              value={reportPeriod}
              onChange={(e) => {
                setReportPeriod(e.target.value as ReportPeriod);
                if (e.target.value !== 'custom') {
                  setReportStartDate('');
                  setReportEndDate('');
                }
              }}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
            >
              <option value="day">{t('rp_today')}</option>
              <option value="week">{t('rp_last_7_days')}</option>
              <option value="month">{t('rp_this_month')}</option>
              <option value="custom">{t('rp_custom_range')}</option>
            </select>
          </div>

          {reportPeriod === 'custom' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('rp_start_date')}</label>
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={(e) => setReportStartDate(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('rp_end_date')}</label>
                <input
                  type="date"
                  value={reportEndDate}
                  onChange={(e) => setReportEndDate(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{t('rp_driver_optional')}</label>
            <select
              value={reportDriverId}
              onChange={(e) => setReportDriverId(e.target.value)}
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

        <div className="flex items-center gap-2">
          {reportRides.length > 0 && (
            <button
              onClick={() => {
                const periodLabel = reportPeriod === 'day' ? 'today' : reportPeriod === 'week' ? 'last7days' : reportPeriod === 'month' ? 'thismonth' : 'custom';
                const filename = `ride-reports-${periodLabel}-${new Date().toISOString().split('T')[0]}.csv`;
                exportRidesToCSV(reportRides, filename);
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-semibold flex items-center gap-2"
            >
              <Download size={14} />
              {t('rp_export_csv')}
            </button>
          )}
        </div>
      </div>

      {/* Statistics Cards */}
      {reportStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-sm text-gray-500 mb-1">{t('rp_total_rides')}</div>
            <div className="text-2xl font-bold text-emerald-600">{reportStats.totalRides}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-sm text-gray-500 mb-1">{t('rp_total_guests')}</div>
            <div className="text-2xl font-bold text-blue-600">{reportStats.totalGuests}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-sm text-gray-500 mb-1">{t('rp_avg_rating')}</div>
            <div className="text-2xl font-bold text-yellow-600">
              {reportStats.avgRating > 0 ? reportStats.avgRating.toFixed(1) : 'N/A'}
              {reportStats.avgRating > 0 && <Star size={16} className="inline ml-1 text-yellow-400" />}
            </div>
            <div className="text-xs text-gray-400 mt-1">({reportStats.totalRatings} ratings)</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-sm text-gray-500 mb-1">{t('rp_avg_response_time')}</div>
            <div className="text-2xl font-bold text-purple-600">
              {reportStats.avgResponseTime > 0
                ? `${Math.round(reportStats.avgResponseTime / 1000 / 60)} min`
                : 'N/A'}
            </div>
          </div>
        </div>
      )}

      {/* Rides Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="font-semibold text-gray-800">{t('rp_ride_history')}</h3>
          <span className="text-sm text-gray-500">{reportRides.length} {t('rp_rides')}</span>
        </div>

        {isLoadingReports ? (
          <div className="p-10 text-center">
            <Loader2 size={32} className="mx-auto mb-4 text-emerald-600 animate-spin" />
            <p className="text-gray-500">{t('rp_loading_reports')}</p>
          </div>
        ) : reportRides.length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            <BarChart3 size={48} className="mx-auto mb-4 opacity-20" />
            <p>{t('rp_no_rides_found')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_id')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_guest')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_room')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_route')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_driver')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_requested')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_completed')}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">{t('rp_col_rating')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {reportRides.map((ride) => {
                  const driver = users.find((u) => u.id === ride.driverId);
                  return (
                    <tr key={ride.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-600">#{ride.id}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{ride.guestName}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{ride.roomNumber}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <span className="text-emerald-600">{ride.pickup}</span>
                          <ArrowRight size={12} className="text-gray-400" />
                          <span className="text-blue-600">{ride.destination}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {driver ? `${driver.firstName} ${driver.lastName}` : `Driver ${ride.driverId || 'N/A'}`}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {ride.timestamp ? new Date(ride.timestamp).toLocaleString() : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {ride.completedAt ? new Date(ride.completedAt).toLocaleString() : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {ride.rating ? (
                          <div className="flex items-center gap-1">
                            <Star size={14} className="text-yellow-400 fill-yellow-400" />
                            <span className="font-semibold">{ride.rating}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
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

export default ReportsView;
