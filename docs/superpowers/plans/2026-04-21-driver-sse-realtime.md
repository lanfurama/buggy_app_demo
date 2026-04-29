# Driver SSE Real-Time Updates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Server-Sent Events so driver module receives ride/chat updates instantly instead of waiting for 5s polling.

**Architecture:** Backend SSE hub singleton manages driver connections via `Map<string, Set<Response>>`. Controllers emit lightweight signal events after successful DB writes. Frontend `useDriverSSE` hook receives events and triggers existing `loadRidesWithRetry()`. Polling remains as fallback at reduced frequency.

**Tech Stack:** Express (existing), native `EventSource` browser API, no new dependencies.

**Spec:** `docs/superpowers/specs/2026-04-21-driver-sse-realtime-design.md`

---

## File Structure

**New files:**
| File | Responsibility |
|------|---------------|
| `api/_services/sseHub.ts` | SSE connection manager singleton — add/remove clients, broadcast/send events, heartbeat |
| `api/_routes/sseRoutes.ts` | `GET /events/driver` endpoint — SSE handshake, auth, cleanup |
| `hooks/useDriverSSE.ts` | Frontend hook — connect EventSource, listen events, call refresh callback |

**Modified files:**
| File | Change |
|------|--------|
| `api/_routes/index.ts` | Mount `sseRoutes` at `/events` |
| `api/_controllers/rideRequest/createController.ts` | Add `sseHub.broadcast('ride-created', ...)` after line 14 |
| `api/_controllers/rideRequest/updateController.ts` | Add `sseHub.broadcast('ride-updated', ...)` in `update()`, `delete_()`, `deleteAllActiveByRoom()` |
| `api/_controllers/rideLock/acceptController.ts` | Add `sseHub.broadcast('ride-updated', ...)` after line 24 |
| `api/_controllers/rideLock/assignController.ts` | Add `sseHub.broadcast('ride-updated', ...)` after line 24 |
| `api/_controllers/rideLock/mergeController.ts` | Add `sseHub.broadcast('ride-updated', ...)` after line 108 |
| `api/_controllers/chatMessage/createController.ts` | Add `sseHub.broadcast('chat-message', ...)` after line 55 |
| `components/driver/hooks/useRides.ts` | Export `loadRidesWithRetry`, reduce polling intervals |
| `components/DriverPortal.tsx` | Integrate `useDriverSSE` hook |

---

### Task 1: Create SSE Hub singleton

**Files:**
- Create: `api/_services/sseHub.ts`

- [ ] **Step 1: Create `api/_services/sseHub.ts`**

```typescript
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
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit api/_services/sseHub.ts 2>&1 | head -20`
Expected: No errors related to sseHub.ts

- [ ] **Step 3: Commit**

```bash
git add api/_services/sseHub.ts
git commit -m "feat(sse): add SSE hub singleton for driver real-time events"
```

---

### Task 2: Create SSE route endpoint

**Files:**
- Create: `api/_routes/sseRoutes.ts`
- Modify: `api/_routes/index.ts`

- [ ] **Step 1: Create `api/_routes/sseRoutes.ts`**

**IMPORTANT:** `EventSource` browser API cannot send custom headers. The app's `authMiddleware` reads `x-user-id` / `x-user-role` from headers only. Therefore this route must:
1. Be mounted **before** the auth wall in `index.ts`
2. Handle its own auth by reading query params + verifying in DB

```typescript
// GET /events/driver — SSE endpoint for driver real-time updates
// Mounted BEFORE authMiddleware because EventSource can't send custom headers.
// Auth is handled inline via query params verified against DB.
import { Router, Request, Response } from 'express';
import { sseHub } from '../_services/sseHub.js';
import { userModel } from '../_models/userModel.js';
import { normalizeAuthRole } from '../_middleware/authMiddleware.js';
import logger from '../_utils/logger.js';

const router = Router();

router.get('/driver', async (req: Request, res: Response) => {
  // EventSource can't set custom headers — read auth from query params
  const userIdParam = req.query['x-user-id'];
  const roleParam = req.query['x-user-role'];

  if (!userIdParam || !roleParam) {
    return res.status(401).json({ error: 'Missing authentication params' });
  }

  const userId = parseInt(String(userIdParam), 10);
  if (isNaN(userId) || userId <= 0) {
    return res.status(401).json({ error: 'Invalid user id' });
  }

  // Verify user exists in DB and role matches (same logic as authMiddleware)
  try {
    const user = await userModel.getById(userId);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    const actualRole = normalizeAuthRole(user.role);
    const claimedRole = normalizeAuthRole(String(roleParam));
    if (!actualRole || !claimedRole || actualRole !== claimedRole) {
      return res.status(403).json({ error: 'Role mismatch' });
    }
    if (actualRole !== 'DRIVER') {
      return res.status(403).json({ error: 'Forbidden: drivers only' });
    }
  } catch (err) {
    logger.error({ err }, '[SSE] Auth verification failed');
    return res.status(500).json({ error: 'Auth verification failed' });
  }

  const driverId = String(userId);

  // SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // prevent nginx buffering
  res.flushHeaders();

  // Register client
  sseHub.addClient(driverId, res);

  // Send initial connected event
  res.write(`event: connected\ndata: ${JSON.stringify({ driverId })}\n\n`);

  // Cleanup on disconnect
  req.on('close', () => {
    sseHub.removeClient(driverId, res);
  });
});

export default router;
```

- [ ] **Step 2: Mount route in `api/_routes/index.ts` BEFORE auth wall**

Add import at top (after line 25, near other route imports):
```typescript
import sseRoutes from './sseRoutes.js';
```

Add route mount **before** `router.use(authMiddleware)` (after line 39, with the other public routes):
```typescript
// SSE real-time events — before auth wall because EventSource can't send custom headers
router.use('/events', sseRoutes);
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1 | grep -i "sseRoutes\|sseHub" | head -10`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add api/_routes/sseRoutes.ts api/_routes/index.ts
git commit -m "feat(sse): add GET /events/driver SSE endpoint with auth guard"
```

---

### Task 3: Emit SSE events from ride request controllers

**Files:**
- Modify: `api/_controllers/rideRequest/createController.ts`
- Modify: `api/_controllers/rideRequest/updateController.ts`

- [ ] **Step 1: Add SSE emit to `createController.ts`**

Add import at top (after line 5):
```typescript
import { sseHub } from '../../_services/sseHub.js';
```

Add broadcast after line 14 (`res.status(201).json(ride);`), insert before that line:
```typescript
    sseHub.broadcast('ride-created', { rideId: ride.id });
```

Final result for lines 11-15:
```typescript
    if (ride.status === 'SEARCHING') {
      notifyOnRideCreated(ride); // fire-and-forget; errors logged inside service
    }
    sseHub.broadcast('ride-created', { rideId: ride.id });
    res.status(201).json(ride);
```

- [ ] **Step 2: Add SSE emit to `updateController.ts`**

Add import at top (after line 4):
```typescript
import { sseHub } from '../../_services/sseHub.js';
```

In `update()` — add broadcast after line 57 (`logger.info...`), before `res.json(ride)`:
```typescript
    sseHub.broadcast('ride-updated', { rideId: id });
```

In `delete_()` — add broadcast after line 93 (`logger.info...`), before `res.json(...)`:
```typescript
    sseHub.broadcast('ride-updated', { rideId: id, status: 'CANCELLED' });
```

In `deleteAllActiveByRoom()` — add broadcast after line 104 (`logger.info...`), before `res.json(...)`:
```typescript
    if (count > 0) sseHub.broadcast('ride-updated', { action: 'bulk-cancel', roomNumber });
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1 | grep -i "createController\|updateController" | head -10`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add api/_controllers/rideRequest/createController.ts api/_controllers/rideRequest/updateController.ts
git commit -m "feat(sse): emit ride events from rideRequest create/update/delete controllers"
```

---

### Task 4: Emit SSE events from rideLock controllers

**Files:**
- Modify: `api/_controllers/rideLock/acceptController.ts`
- Modify: `api/_controllers/rideLock/assignController.ts`
- Modify: `api/_controllers/rideLock/mergeController.ts`

- [ ] **Step 1: Add SSE emit to `acceptController.ts`**

Add import at top (after line 4):
```typescript
import { sseHub } from '../../_services/sseHub.js';
```

In `acceptRide()` — add broadcast inside the success branch, after line 23 (`logger.info...`), before `res.json(acceptResult)`:
```typescript
      sseHub.broadcast('ride-updated', { rideId: rId, driverId: dId, status: 'ASSIGNED' });
```

- [ ] **Step 2: Add SSE emit to `assignController.ts`**

Add import at top (after line 5):
```typescript
import { sseHub } from '../../_services/sseHub.js';
```

In `assignRide()` — add broadcast inside the success branch, after line 22 (`logger.info...`), before `const updatedRide = ...`:
```typescript
      sseHub.broadcast('ride-updated', { rideId: parseInt(rideId), driverId: parseInt(driverId) });
```

- [ ] **Step 3: Add SSE emit to `mergeController.ts`**

Add import at top (after line 24):
```typescript
import { sseHub } from '../../_services/sseHub.js';
```

In `mergeAccept()` — add broadcast inside the success branch, after line 107 (`logger.info...`), before `return res.json(outcome)`:
```typescript
      sseHub.broadcast('ride-updated', { rideId: baseId, otherRideId: otherId, action: 'merge' });
```

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1 | grep -i "acceptController\|assignController\|mergeController" | head -10`
Expected: No errors

- [ ] **Step 5: Commit**

```bash
git add api/_controllers/rideLock/acceptController.ts api/_controllers/rideLock/assignController.ts api/_controllers/rideLock/mergeController.ts
git commit -m "feat(sse): emit ride events from accept/assign/merge controllers"
```

---

### Task 5: Emit SSE events from chat message controller

**Files:**
- Modify: `api/_controllers/chatMessage/createController.ts`

- [ ] **Step 1: Add SSE emit to chat `createController.ts`**

Add import at top (after line 5):
```typescript
import { sseHub } from '../../_services/sseHub.js';
```

Add broadcast after line 54 (`chatMessageModel.create(...)` resolves), before `res.status(201).json(message)`:
```typescript
    if (message.service_type === 'BUGGY' && message.role === 'user') {
      sseHub.broadcast('chat-message', { roomNumber: message.room_number, serviceType: message.service_type });
    }
```

Note: Only broadcast when a **guest** (`role === 'user'`) sends a BUGGY chat message. Driver's own messages don't need to trigger a refresh on the driver module.

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1 | grep -i "chatMessage" | head -10`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add api/_controllers/chatMessage/createController.ts
git commit -m "feat(sse): emit chat-message event when guest sends buggy chat"
```

---

### Task 6: Create frontend `useDriverSSE` hook

**Files:**
- Create: `hooks/useDriverSSE.ts`

- [ ] **Step 1: Create `hooks/useDriverSSE.ts`**

```typescript
import { useEffect, useRef, useState } from 'react';
import { getAuthHeaders } from '../services/apiClient';

interface UseDriverSSEOptions {
  driverId: string | null;
  onRideEvent: () => void;
  onChatEvent?: () => void;
  enabled?: boolean;
}

/**
 * Connects to the driver SSE endpoint and triggers callbacks on ride/chat events.
 * EventSource auto-reconnects on disconnect (browser built-in).
 */
export function useDriverSSE({ driverId, onRideEvent, onChatEvent, enabled = true }: UseDriverSSEOptions) {
  const [connected, setConnected] = useState(false);
  const onRideEventRef = useRef(onRideEvent);
  const onChatEventRef = useRef(onChatEvent);

  // Keep refs in sync to avoid stale closures without re-creating EventSource
  useEffect(() => { onRideEventRef.current = onRideEvent; }, [onRideEvent]);
  useEffect(() => { onChatEventRef.current = onChatEvent; }, [onChatEvent]);

  useEffect(() => {
    if (!enabled || !driverId) {
      setConnected(false);
      return;
    }

    // EventSource can't set custom headers — pass auth via query params.
    // getAuthHeaders() reads from localStorage('furama_user') → { x-user-id, x-user-role }
    const auth = getAuthHeaders();
    const params = new URLSearchParams(auth);
    const es = new EventSource(`/api/v1/events/driver?${params}`);

    es.addEventListener('connected', () => {
      setConnected(true);
    });

    es.addEventListener('ride-created', () => {
      onRideEventRef.current();
    });

    es.addEventListener('ride-updated', () => {
      onRideEventRef.current();
    });

    es.addEventListener('chat-message', () => {
      onChatEventRef.current?.();
    });

    es.onerror = () => {
      setConnected(false);
      // EventSource auto-reconnects; no manual retry needed
    };

    es.onopen = () => {
      setConnected(true);
    };

    return () => {
      es.close();
      setConnected(false);
    };
  }, [enabled, driverId]);

  return { connected };
}
```

- [ ] **Step 2: Verify auth flow**

The hook uses `getAuthHeaders()` from `services/apiClient.ts` (line 35) which reads `localStorage('furama_user')` and returns `{ 'x-user-id': '...', 'x-user-role': '...' }`. These are passed as query params to the SSE endpoint. The SSE route (Task 2) reads them from `req.query` and verifies against DB — same logic as `authMiddleware` but for query params.

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1 | grep -i "useDriverSSE\|sseRoutes" | head -10`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add hooks/useDriverSSE.ts api/_routes/sseRoutes.ts
git commit -m "feat(sse): add useDriverSSE hook with EventSource auth via query params"
```

---

### Task 7: Integrate SSE into driver module and adjust polling

**Files:**
- Modify: `components/driver/hooks/useRides.ts`
- Modify: `components/DriverPortal.tsx`

- [ ] **Step 1: Export `loadRidesWithRetry` from `useRides.ts`**

In `components/driver/hooks/useRides.ts`, add `loadRidesWithRetry` to the return object (after line 180, inside the return):

Change from:
```typescript
    return {
        rides,
        setRides,
        myRideId,
        setMyRideId,
        showChat,
        setShowChat,
        hasUnreadChat,
        setHasUnreadChat,
        chatUnreadCount,
        setChatUnreadCount
    };
```

To:
```typescript
    return {
        rides,
        setRides,
        myRideId,
        setMyRideId,
        showChat,
        setShowChat,
        hasUnreadChat,
        setHasUnreadChat,
        chatUnreadCount,
        setChatUnreadCount,
        loadRidesWithRetry,
    };
```

- [ ] **Step 2: Reduce polling intervals in `useRides.ts`**

Change the `useAdaptivePolling` options from:
```typescript
    }, {
        activeInterval: 5000,    // 5 seconds when actively using app
        idleInterval: 5000,      // Keep 5s even when idle — drivers watch screen passively
        backgroundInterval: 30000, // 30 seconds when app is backgrounded
        enabled: !!currentDriverActualId,
    });
```

To:
```typescript
    }, {
        activeInterval: 15000,     // 15s fallback — SSE handles real-time
        idleInterval: 30000,       // 30s when idle
        backgroundInterval: 120000, // 2 min when backgrounded
        enabled: !!currentDriverActualId,
    });
```

- [ ] **Step 3: Integrate `useDriverSSE` in `DriverPortal.tsx`**

Add import at top (after line 24, near other hook imports):
```typescript
import { useDriverSSE } from '../hooks/useDriverSSE';
```

Update the `useRides` destructure on line 63 to include `loadRidesWithRetry`:
```typescript
    const { rides, setRides, myRideId, setMyRideId, showChat, setShowChat, setHasUnreadChat, chatUnreadCount, setChatUnreadCount, loadRidesWithRetry } = useRides(currentDriverActualId);
```

Add the SSE hook call right after the `useRides` line (after line 63):
```typescript
    useDriverSSE({
        driverId: currentDriverActualId,
        onRideEvent: loadRidesWithRetry,
        onChatEvent: loadRidesWithRetry,
        enabled: !!currentDriverActualId,
    });
```

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1 | grep -i "useRides\|DriverPortal\|useDriverSSE" | head -10`
Expected: No errors

- [ ] **Step 5: Commit**

```bash
git add components/driver/hooks/useRides.ts components/DriverPortal.tsx hooks/useDriverSSE.ts
git commit -m "feat(sse): integrate SSE into DriverPortal, reduce polling to fallback"
```

---

### Task 8: Full typecheck and manual test

**Files:** None new — verification only

- [ ] **Step 1: Full TypeScript check**

Run: `npx tsc --noEmit`
Expected: No new errors from SSE-related files

- [ ] **Step 2: Start dev server and verify SSE endpoint**

Run: `npm run dev`
Then in another terminal (SSE route reads auth from **query params**, not headers):
```bash
curl -N "http://localhost:8007/api/v1/events/driver?x-user-id=21&x-user-role=DRIVER"
```
Expected: See `event: connected\ndata: {"driverId":"21"}\n\n` followed by `event: ping` every 30s

- [ ] **Step 3: Test ride creation triggers SSE**

In another terminal (ride-requests uses **headers** via normal authMiddleware):
```bash
curl -X POST http://localhost:8007/api/v1/ride-requests \
  -H "Content-Type: application/json" \
  -H "x-user-id: 1" -H "x-user-role: GUEST" \
  -d '{"guest_name":"Test","room_number":"101","pickup":"Lobby","destination":"Pool","guest_count":1}'
```
Expected: The SSE curl should immediately print `event: ride-created\ndata: {"rideId":...}\n\n`

- [ ] **Step 4: Test auth guard**

```bash
curl -s "http://localhost:8007/api/v1/events/driver?x-user-id=1&x-user-role=GUEST"
```
Expected: `{"error":"Forbidden: drivers only"}` with 403 status

- [ ] **Step 5: Open driver portal in browser, verify real-time updates**

1. Open driver portal in browser
2. Open browser DevTools → Network → filter EventSource
3. Verify SSE connection established
4. Create a ride from another tab/terminal
5. Verify ride appears on driver portal instantly (< 1 second)

- [ ] **Step 6: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix(sse): address issues found during manual testing"
```
