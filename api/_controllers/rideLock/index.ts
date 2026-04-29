// Barrel: assembles rideLockController from split handler files
export { acceptRide } from './acceptController.js';
export { acquireLock, releaseLock } from './lockController.js';
export { assignRide } from './assignController.js';
export { getLocks, cleanupLocks } from './adminController.js';
