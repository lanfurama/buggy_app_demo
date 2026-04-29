import pool from '../api/_config/database.js';

/**
 * Legacy helper for code that expects a connectDB function.
 * Returns the shared PostgreSQL pool from the new TypeScript config.
 */
export async function connectDB() {
  return pool;
}

