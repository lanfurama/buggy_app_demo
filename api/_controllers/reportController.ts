// Report endpoints: rides-over-time, avg-wait-time, driver-performance, fleet-status
import { Request, Response } from 'express';
import { getRidesOverTime, getAvgWaitTime, getDriverPerformanceReport, getFleetStatus } from '../_models/reportModel.js';
import { getUserFriendlyError } from '../_utils/errorUtils.js';
import logger from '../_utils/logger.js';

type RangeQuery = { range?: string; from?: string; to?: string };

function parseRange(q: RangeQuery) {
  const range = (q.range === 'today' || q.range === '7days' || q.range === 'month' || q.range === 'custom')
    ? q.range : 'today';
  return { range, from: q.from, to: q.to } as const;
}

export async function ridesOverTime(req: Request, res: Response) {
  try {
    const { range, from, to } = parseRange(req.query as RangeQuery);
    res.json(await getRidesOverTime(range, from, to));
  } catch (error: any) {
    logger.error({ err: error }, 'Error fetching rides-over-time');
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function avgWaitTime(req: Request, res: Response) {
  try {
    const { range, from, to } = parseRange(req.query as RangeQuery);
    res.json(await getAvgWaitTime(range, from, to));
  } catch (error: any) {
    logger.error({ err: error }, 'Error fetching avg-wait-time');
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function driverPerformance(req: Request, res: Response) {
  try {
    const { range, from, to } = parseRange(req.query as RangeQuery);
    res.json({ drivers: await getDriverPerformanceReport(range, from, to) });
  } catch (error: any) {
    logger.error({ err: error }, 'Error fetching driver-performance');
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function fleetStatus(req: Request, res: Response) {
  try {
    res.json(await getFleetStatus());
  } catch (error: any) {
    logger.error({ err: error }, 'Error fetching fleet-status');
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}
