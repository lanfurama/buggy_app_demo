// SSE connection hub — manages driver EventSource connections
import logger from '../_utils/logger.js';
import type { Response } from 'express';

const clients = new Map<string, Set<Response>>();

let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
const HEARTBEAT_INTERVAL_MS = 30_000;

/** Format and write one SSE frame. Returns false if the write failed (dead client). */
function writeEvent(res: Response, event: string, data: object): boolean {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    return true;
  } catch {
    return false;
  }
}

function startHeartbeat() {
  if (heartbeatTimer) return;
  heartbeatTimer = setInterval(() => {
    for (const [driverId, resSet] of clients) {
      for (const res of resSet) {
        if (!writeEvent(res, 'ping', {})) {
          resSet.delete(res);
          logger.debug({ driverId }, '[SSE] Removed dead client on heartbeat');
        }
      }
      if (resSet.size === 0) clients.delete(driverId);
    }
  }, HEARTBEAT_INTERVAL_MS);
}

function stopHeartbeatIfEmpty() {
  if (clients.size === 0 && heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}

export const sseHub = {
  addClient(driverId: string, res: Response) {
    if (!clients.has(driverId)) clients.set(driverId, new Set());
    clients.get(driverId)!.add(res);
    startHeartbeat();
    logger.info({ driverId, total: this.getClientCount() }, '[SSE] Client connected');
  },

  removeClient(driverId: string, res: Response) {
    const resSet = clients.get(driverId);
    if (resSet) {
      resSet.delete(res);
      if (resSet.size === 0) clients.delete(driverId);
    }
    stopHeartbeatIfEmpty();
    logger.info({ driverId, total: this.getClientCount() }, '[SSE] Client disconnected');
  },

  /** Broadcast to ALL connected drivers. */
  broadcast(event: string, data: object) {
    for (const [driverId, resSet] of clients) {
      for (const res of resSet) {
        if (!writeEvent(res, event, data)) {
          resSet.delete(res);
          logger.debug({ driverId }, '[SSE] Removed dead client on broadcast');
        }
      }
      if (resSet.size === 0) clients.delete(driverId);
    }
    stopHeartbeatIfEmpty();
  },

  /** Send to a specific driver (all their tabs). */
  sendToDriver(driverId: string, event: string, data: object) {
    const resSet = clients.get(driverId);
    if (!resSet) return;
    for (const res of resSet) {
      if (!writeEvent(res, event, data)) {
        resSet.delete(res);
      }
    }
    if (resSet.size === 0) {
      clients.delete(driverId);
      stopHeartbeatIfEmpty();
    }
  },

  getClientCount(): number {
    let count = 0;
    for (const resSet of clients.values()) count += resSet.size;
    return count;
  },
};
