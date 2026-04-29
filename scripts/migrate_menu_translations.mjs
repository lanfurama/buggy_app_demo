import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '..', '.env') });

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function migrate() {
  const client = await pool.connect();
  try {
    // Check if column already exists
    const check = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'menu_items' AND column_name = 'translations'
    `);

    if (check.rows.length > 0) {
      console.log('✅ Column "translations" already exists in menu_items. Nothing to do.');
      return;
    }

    // Add translations column
    await client.query(`
      ALTER TABLE menu_items
      ADD COLUMN translations JSONB DEFAULT NULL;
    `);

    console.log('✅ Successfully added "translations" JSONB column to menu_items table.');

    // Verify
    const verify = await client.query(`
      SELECT column_name, data_type FROM information_schema.columns
      WHERE table_name = 'menu_items'
      ORDER BY ordinal_position
    `);
    console.log('\n📋 Current menu_items columns:');
    verify.rows.forEach(r => console.log(`   - ${r.column_name} (${r.data_type})`));

  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
