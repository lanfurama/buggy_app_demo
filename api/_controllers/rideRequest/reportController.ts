// Report endpoints: historical rides, aggregate statistics, driver performance
import { Request, Response } from 'express';
import { rideRequestModel } from '../../_models/rideRequestModel.js';
import { userModel } from '../../_models/userModel.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import logger from '../../_utils/logger.js';

type ReportQuery = { startDate?: string; endDate?: string; period?: string; driverId?: string; status?: string };

function parseReportParams(q: ReportQuery) {
  const p: any = {};
  if (q.startDate) p.startDate = new Date(q.startDate as string);
  if (q.endDate) p.endDate = new Date(q.endDate as string);
  if (q.period === 'day' || q.period === 'week' || q.period === 'month') p.period = q.period;
  if (q.driverId) { const n = parseInt(q.driverId as string); if (!isNaN(n)) p.driverId = n; }
  return p;
}

export async function getHistoricalReports(req: Request, res: Response) {
  try {
    const params = parseReportParams(req.query as ReportQuery);
    if (req.query.status) params.status = req.query.status as any;
    res.json(await rideRequestModel.getHistoricalReports(params));
  } catch (error: any) {
    logger.error({ err: error, query: req.query }, 'Error fetching historical reports');
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function getReportStatistics(req: Request, res: Response) {
  try {
    const stats = await rideRequestModel.getReportStatistics(parseReportParams(req.query as ReportQuery));
    if (stats.ridesByDriver.length > 0) {
      const allUsers = await userModel.getAll();
      stats.ridesByDriver = stats.ridesByDriver.map((ds: any) => {
        const driver = allUsers.find((u: any) => u.id === ds.driver_id);
        return { ...ds, driver_name: driver ? (`${driver.last_name || ''}`.trim() || `Driver ${ds.driver_id}`) : ds.driver_name };
      });
    }
    res.json(stats);
  } catch (error: any) {
    logger.error({ err: error, query: req.query }, 'Error fetching report statistics');
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function getDriverPerformanceStats(req: Request, res: Response) {
  try {
    res.json(await rideRequestModel.getDriverPerformanceStats(parseReportParams(req.query as ReportQuery)));
  } catch (error: any) {
    logger.error({ err: error, query: req.query }, 'Error fetching driver performance stats');
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}
