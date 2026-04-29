import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { seed } from './seed.js';
import { state } from './state.js';
import { authRouter } from './routes/auth.js';
import { usersRouter } from './routes/users.js';
import { rideRequestsRouter } from './routes/rideRequests.js';
import { driversRouter } from './routes/drivers.js';
import { locationsRouter } from './routes/locations.js';
import { menuItemsRouter } from './routes/menuItems.js';
import { serviceRequestsRouter } from './routes/serviceRequests.js';
import { eventsRouter } from './routes/events.js';
import { promotionsRouter } from './routes/promotions.js';
import { resortUiConfigRouter } from './routes/resortUiConfig.js';
import { chatMessagesRouter } from './routes/chatMessages.js';
import { notificationsRouter } from './routes/notifications.js';
import { chatbotRouter } from './routes/chatbot.js';

const PORT = process.env.MOCK_PORT || 8008;
const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Request logger
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Mount all routes under /api/v1
const v1 = express.Router();
v1.use('/auth', authRouter);
v1.use('/users', usersRouter);
v1.use('/ride-requests', rideRequestsRouter);
v1.use('/drivers', driversRouter);
v1.use('/locations', locationsRouter);
v1.use('/menu-items', menuItemsRouter);
v1.use('/service-requests', serviceRequestsRouter);
v1.use('/resort-events', eventsRouter);
v1.use('/promotions', promotionsRouter);
v1.use('/resort-ui-config', resortUiConfigRouter);
v1.use('/chat-messages', chatMessagesRouter);
v1.use('/notifications', notificationsRouter);
v1.use('/chatbot', chatbotRouter);
app.use('/api/v1', v1);

// Health check
app.get('/health', (_req, res) => res.json({ ok: true }));

// Seed in-memory data
const seeds = seed();

app.listen(PORT, () => {
  console.log(`\nMock backend listening on :${PORT}`);
  console.log(`  Health:  http://localhost:${PORT}/health`);
  console.log(`  API:     http://localhost:${PORT}/api/v1`);
  console.log(`\nDemo credentials:`);
  console.log(`  Guest:   room 101 / Smith  (check-in code: SMITH101)  [id: ${seeds.guestId}]`);
  console.log(`  Guest:   room 205 / Nguyen (check-in code: NGUYEN205) [id: ${seeds.guest2Id}]`);
  console.log(`  Driver:  driver / 123                                  [id: ${seeds.driverId}]`);
  console.log(`  Admin:   admin / 123                                   [id: ${seeds.adminId}]`);
  console.log('');
});

// ─── GPS simulation: nudge driver positions toward assigned ride pickup/dropoff ───
setInterval(() => {
  for (const ride of state.rideRequests.values()) {
    if (!['ASSIGNED', 'ARRIVING', 'ON_TRIP'].includes(ride.status)) continue;
    if (!ride.driver_id && !ride.driverId) continue;

    const driverId = ride.driver_id ?? ride.driverId;
    const target = ride.status === 'ON_TRIP' && (ride.dropoff_lat ?? ride.dropoffLat)
      ? { lat: ride.dropoff_lat ?? ride.dropoffLat, lng: ride.dropoff_lng ?? ride.dropoffLng }
      : { lat: ride.pickup_lat ?? ride.pickupLat, lng: ride.pickup_lng ?? ride.pickupLng };

    if (target.lat == null) continue;

    // Try string, numeric, and String variants of driverId
    const cur = state.driverPositions.get(driverId) || state.driverPositions.get(Number(driverId)) || state.driverPositions.get(String(driverId));
    if (!cur) continue;

    const step = 0.00005;
    const dLat = target.lat - cur.lat;
    const dLng = target.lng - cur.lng;
    const dist = Math.hypot(dLat, dLng);
    if (dist < step) {
      cur.lat = target.lat;
      cur.lng = target.lng;
    } else {
      cur.lat += (dLat / dist) * step;
      cur.lng += (dLng / dist) * step;
    }
    cur.updatedAt = Date.now();

    // Also keep user record in sync
    const driver = state.drivers.get(driverId) || state.drivers.get(Number(driverId)) || state.drivers.get(String(driverId));
    if (driver) {
      driver.currentLat = cur.lat;
      driver.currentLng = cur.lng;
      driver.locationUpdatedAt = cur.updatedAt;
    }
  }
}, 2000);
