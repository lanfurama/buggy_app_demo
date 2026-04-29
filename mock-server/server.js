import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { seed } from './seed.js';
import { authRouter } from './routes/auth.js';
import { usersRouter } from './routes/users.js';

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
