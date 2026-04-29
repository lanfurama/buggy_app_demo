# Driver Module SSE Real-Time Updates

**Date:** 2026-04-21
**Status:** Approved
**Goal:** Thay thế polling-only bằng SSE (Server-Sent Events) để driver nhận ride events gần như instant (< 100ms), giữ polling làm fallback.

---

## Problem

Driver module hiện dùng polling 5s để fetch rides. Khi user idle 60s, interval giảm xuống 30s. Kết quả: ride request mới có thể mất 5-30 giây mới hiển thị — không đủ nhanh cho dispatch real-time.

## Solution: SSE + Polling Fallback

SSE (Server-Sent Events) cho phép server push events tới browser qua HTTP long-lived connection. Browser tự auto-reconnect khi mất kết nối. Không cần library mới — Express + native `EventSource` API là đủ.

**Flow:**
1. Driver mở app → connect SSE endpoint
2. Bất kỳ mutation nào xảy ra (ride tạo mới, status change, merge, chat) → backend emit event qua SSE
3. Driver browser nhận event → trigger `loadRidesWithRetry()` ngay lập tức
4. Polling 15s chạy ngầm làm safety net

---

## Backend Design

### 1. SSE Hub — `api/_services/sseHub.ts`

Singleton module quản lý tất cả SSE connections.

```typescript
interface SSEClient {
  driverId: string;
  res: Response;
}

// Core API:
addClient(driverId: string, res: Response): void
removeClient(driverId: string, res: Response): void
broadcast(event: string, data: object): void          // Gửi tất cả drivers
sendToDriver(driverId: string, event: string, data: object): void  // Gửi 1 driver
getClientCount(): number                               // Monitoring
```

**Implementation details:**
- Dùng `Map<string, Set<Response>>` — 1 driver có thể mở nhiều tab
- Heartbeat ping mỗi 30s (`event: ping\ndata: {}\n\n`) giữ connection sống, tránh proxy/LB timeout
- Khi `res.write()` fail (client disconnect) → tự remove khỏi map
- Cleanup on process exit

### 2. SSE Route — `api/_routes/sseRoutes.ts`

```
GET /api/v1/events/driver
```

**Headers response:**
```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
X-Accel-Buffering: no    // Tránh nginx buffer
```

**Auth:** Dùng `authMiddleware` hiện có (header `x-user-id`, `x-user-role`). Chỉ role `DRIVER` được connect.

**Flow:**
1. Validate auth headers
2. Set SSE headers
3. `sseHub.addClient(driverId, res)`
4. Send initial `event: connected\ndata: {"driverId": "..."}\n\n`
5. `req.on('close', () => sseHub.removeClient(driverId, res))`

### 3. Emit Points — Thêm `sseHub.broadcast()` / `sseHub.sendToDriver()` sau DB write

| File | Endpoint | Event | Data |
|------|----------|-------|------|
| `createController.ts` | `POST /ride-requests` | `ride-created` | `{ rideId }` |
| `updateController.ts` | `PUT /ride-requests/:id` | `ride-updated` | `{ rideId, status }` |
| `updateController.ts` | `DELETE /ride-requests/:id` | `ride-updated` | `{ rideId, status: 'CANCELLED' }` |
| `updateController.ts` | `DELETE /ride-requests/room/:room/all-active` | `ride-updated` | `{ action: 'bulk-cancel', roomNumber }` |
| `acceptController.ts` | `POST /rides/accept` | `ride-updated` | `{ rideId, driverId, status: 'ASSIGNED' }` |
| `assignController.ts` | `POST /rides/assign` | `ride-updated` | `{ rideId, driverId }` |
| `mergeController.ts` | `POST /rides/merge-accept` | `ride-updated` | `{ rideId, baseRideId, action: 'merge' }` |
| `chatMessageRoutes.ts` | `POST /chat-messages` | `chat-message` | `{ roomNumber, sender }` |

**Event payload giữ nhẹ** — chỉ signal, không gửi full ride data:
```
event: ride-updated
data: {"rideId":"123","status":"ASSIGNED"}
```
Driver nhận event → gọi `GET /ride-requests` lấy data đầy đủ. Lý do:
- Tránh stale data (SSE payload có thể arrive out-of-order)
- Tránh duplicate state sync logic
- Reuse 100% `loadRidesWithRetry()` hiện có

---

## Frontend Design

### 1. Hook — `hooks/useDriverSSE.ts`

```typescript
useDriverSSE(options: {
  driverId: string | null;
  onRideEvent: () => void;     // Callback khi có ride event
  onChatEvent?: (data: any) => void;  // Callback khi có chat event
  enabled?: boolean;
}): { connected: boolean }
```

**Implementation details:**
- Tạo `EventSource('/api/v1/events/driver')` khi `enabled && driverId`
- Lắng nghe events: `ride-created`, `ride-updated`, `chat-message`
- Khi nhận event → gọi `onRideEvent()` (= `loadRidesWithRetry`)
- EventSource tự auto-reconnect khi disconnect (built-in browser behavior)
- Cleanup: `eventSource.close()` khi unmount hoặc `enabled = false`
- Track connection state qua `onopen` / `onerror` events

### 2. Thay đổi `useRides.ts`

- Export `loadRidesWithRetry` để SSE hook gọi được
- Giảm polling intervals: `activeInterval: 15000`, `idleInterval: 30000`, `backgroundInterval: 120000`
- Polling giờ chỉ là fallback — SSE là primary

### 3. Integration trong `DriverPortal.tsx`

```typescript
const { rides, loadRidesWithRetry, ... } = useRides(currentDriverActualId);

useDriverSSE({
  driverId: currentDriverActualId,
  onRideEvent: loadRidesWithRetry,
  enabled: !!currentDriverActualId,
});
```

---

## Thay đổi polling sau khi có SSE

| Setting | Trước | Sau | Lý do |
|---------|-------|-----|-------|
| `activeInterval` | 5000ms | 15000ms | SSE handle real-time, polling chỉ fallback |
| `idleInterval` | 5000ms (vừa fix) | 30000ms | SSE vẫn push khi idle |
| `backgroundInterval` | 30000ms | 120000ms | Background không cần poll thường xuyên |

---

## Error Handling

1. **SSE disconnect:** EventSource auto-reconnect (browser built-in, retry ~3s). Polling fallback vẫn chạy.
2. **Server restart:** Tất cả connections drop → EventSource auto-reconnect → polling cover gap.
3. **Network flaky:** SSE reconnect + polling = double safety net.
4. **`res.write()` fail:** sseHub tự remove dead client, không throw error lên caller.
5. **Rate limit:** SSE endpoint dùng chung `apiLimiter` hiện có. Long-lived connection chỉ count 1 request.

---

## Scope & Constraints

- **Không thay đổi DB schema** — không cần migration
- **Không thay đổi data flow** — SSE chỉ trigger refresh, không thay thế `GET /ride-requests`
- **Không thay đổi auth** — dùng `x-user-id` + `x-user-role` headers hiện có
- **Backward compatible** — nếu SSE fail, polling vẫn hoạt động bình thường
- **Single-server only** — không cần Redis pub/sub vì app chạy 1 instance

---

## Files Changed

**New files (3):**
- `api/_services/sseHub.ts` — SSE connection manager
- `api/_routes/sseRoutes.ts` — SSE endpoint
- `hooks/useDriverSSE.ts` — Frontend SSE hook

**Modified files (~10):**
- `api/_routes/index.ts` — mount sseRoutes
- `api/_controllers/rideRequest/createController.ts` — emit `ride-created`
- `api/_controllers/rideRequest/updateController.ts` — emit `ride-updated`
- `api/_controllers/rideLock/acceptController.ts` — emit `ride-updated`
- `api/_controllers/rideLock/assignController.ts` — emit `ride-updated`
- `api/_controllers/rideLock/mergeController.ts` — emit `ride-updated`
- `api/_routes/chatMessageRoutes.ts` — emit `chat-message`
- `components/driver/hooks/useRides.ts` — export refresh, adjust polling intervals
- `components/DriverPortal.tsx` — integrate useDriverSSE
