import dotenv from 'dotenv';
import pg from 'pg';
import XLSX from 'xlsx';

dotenv.config();

const { Pool } = pg;

async function main() {
  const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true'
      ? { rejectUnauthorized: false }
      : process.env.DB_SSL === 'false'
      ? false
      : undefined,
  });

  try {
    const client = await pool.connect();
    try {
      // Map:
      // username   -> room_number
      // last_name  -> last_name
      // bộ phận    -> role
      // password   -> password
      const result = await client.query(
        `SELECT room_number, last_name, role, password FROM users ORDER BY room_number ASC`
      );

      const rows = result.rows || [];

      // Group by role to create one sheet per department/role
      const byRole = new Map();
      for (const row of rows) {
        const role = row.role || 'UNKNOWN';
        if (!byRole.has(role)) {
          byRole.set(role, []);
        }
        byRole.get(role).push({
          username: row.room_number,
          last_name: row.last_name,
          'bộ phận': row.role,
          password: row.password,
        });
      }

      const workbook = XLSX.utils.book_new();

      if (byRole.size === 0) {
        // Still create an empty sheet with the right headers
        const ws = XLSX.utils.json_to_sheet([], {
          header: ['username', 'last_name', 'bộ phận', 'password'],
        });
        XLSX.utils.book_append_sheet(workbook, ws, 'Accounts');
      } else {
        for (const [role, data] of byRole.entries()) {
          const safeSheetName = String(role).slice(0, 31) || 'UNKNOWN';
          const ws = XLSX.utils.json_to_sheet(data, {
            header: ['username', 'last_name', 'bộ phận', 'password'],
          });
          XLSX.utils.book_append_sheet(workbook, ws, safeSheetName);
        }
      }

      const outputPath = 'accounts.xlsx';
      XLSX.writeFile(workbook, outputPath);
      console.log(`✅ Đã tạo/ghi đè file ${outputPath} từ bảng users.`);
      console.log('  - Mỗi sheet là một bộ phận (role)');
      console.log('  - Các cột: username (room_number), last_name, bộ phận (role), password');
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('❌ Lỗi khi xuất dữ liệu users ra Excel:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();

