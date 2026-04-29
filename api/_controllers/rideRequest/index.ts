// Barrel: assembles rideRequestController from split handler files
import { getAll, getById, getByRoomNumber, getActiveByRoomNumber, getByStatus, getRoomActiveCount, getRoomActiveRides, getSharedRidesInfo } from './queryController.js';
import { create } from './createController.js';
import { update, delete_ as delete__, deleteAllActiveByRoom } from './updateController.js';
import { getHistoricalReports, getReportStatistics, getDriverPerformanceStats } from './reportController.js';

export const rideRequestController = {
  getAll,
  getById,
  getByRoomNumber,
  getActiveByRoomNumber,
  getByStatus,
  getRoomActiveCount,
  getRoomActiveRides,
  getSharedRidesInfo,
  create,
  update,
  delete: delete__,
  deleteAllActiveByRoom,
  getHistoricalReports,
  getReportStatistics,
  getDriverPerformanceStats,
};
