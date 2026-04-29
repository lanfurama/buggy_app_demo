import pool from '../_config/database.js';
import logger from '../_utils/logger.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ResortUiConfig {
  id: number;
  resort_id: string;
  resort_name: string;
  resort_full_name: string;
  location_name: string;
  coordinates: { lat: number; lng: number };
  theme: { primary: string; secondary: string; accent: string };
  logo_url: string | null;
  favicon_url: string | null;
  app_id: string | null;
  app_name: string | null;
  /** Full GuestUiConfig object (nav, home, header, activeOrders, buggy, notification) */
  guest_ui: Record<string, any>;
  /** ServiceMenuConfig object (items per service) */
  service_menu: Record<string, any>;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export type ResortUiConfigCreate = Omit<ResortUiConfig, 'id' | 'created_at' | 'updated_at'>;
export type ResortUiConfigUpdate = Partial<ResortUiConfigCreate>;

// ─── Model ────────────────────────────────────────────────────────────────────

export const resortUiConfigModel = {

  async getAll(): Promise<ResortUiConfig[]> {
    const result = await pool.query(
      'SELECT * FROM resort_ui_config ORDER BY resort_name ASC'
    );
    return result.rows;
  },

  async getByResortId(resortId: string): Promise<ResortUiConfig | null> {
    const result = await pool.query(
      'SELECT * FROM resort_ui_config WHERE resort_id = $1',
      [resortId]
    );
    return result.rows[0] ?? null;
  },

  async getActive(): Promise<ResortUiConfig | null> {
    const result = await pool.query(
      'SELECT * FROM resort_ui_config WHERE is_active = true ORDER BY updated_at DESC LIMIT 1'
    );
    return result.rows[0] ?? null;
  },

  async create(data: ResortUiConfigCreate): Promise<ResortUiConfig> {
    const result = await pool.query(
      `INSERT INTO resort_ui_config
         (resort_id, resort_name, resort_full_name, location_name, coordinates,
          theme, logo_url, favicon_url, app_id, app_name,
          guest_ui, service_menu, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        data.resort_id,
        data.resort_name,
        data.resort_full_name,
        data.location_name ?? '',
        JSON.stringify(data.coordinates ?? { lat: 0, lng: 0 }),
        JSON.stringify(data.theme ?? { primary: 'emerald', secondary: 'amber', accent: 'stone' }),
        data.logo_url ?? null,
        data.favicon_url ?? null,
        data.app_id ?? null,
        data.app_name ?? null,
        JSON.stringify(data.guest_ui ?? {}),
        JSON.stringify(data.service_menu ?? {}),
        data.is_active ?? true,
      ]
    );
    logger.info({ resort_id: data.resort_id }, 'resort_ui_config created');
    return result.rows[0];
  },

  /** Full replace của tất cả field (PUT) */
  async update(resortId: string, data: ResortUiConfigUpdate): Promise<ResortUiConfig | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let i = 1;

    const push = (col: string, val: any) => {
      fields.push(`${col} = $${i++}`);
      values.push(val);
    };

    if (data.resort_name        !== undefined) push('resort_name',        data.resort_name);
    if (data.resort_full_name   !== undefined) push('resort_full_name',   data.resort_full_name);
    if (data.location_name      !== undefined) push('location_name',      data.location_name);
    if (data.coordinates        !== undefined) push('coordinates',        JSON.stringify(data.coordinates));
    if (data.theme              !== undefined) push('theme',              JSON.stringify(data.theme));
    if (data.logo_url           !== undefined) push('logo_url',           data.logo_url);
    if (data.favicon_url        !== undefined) push('favicon_url',        data.favicon_url);
    if (data.app_id             !== undefined) push('app_id',             data.app_id);
    if (data.app_name           !== undefined) push('app_name',           data.app_name);
    if (data.guest_ui           !== undefined) push('guest_ui',           JSON.stringify(data.guest_ui));
    if (data.service_menu       !== undefined) push('service_menu',       JSON.stringify(data.service_menu));
    if (data.is_active          !== undefined) push('is_active',          data.is_active);

    if (fields.length === 0) return this.getByResortId(resortId);

    values.push(resortId);
    const result = await pool.query(
      `UPDATE resort_ui_config SET ${fields.join(', ')} WHERE resort_id = $${i} RETURNING *`,
      values
    );
    return result.rows[0] ?? null;
  },

  /**
   * Deep-merge một section cụ thể của guest_ui bằng jsonb_strip_nulls + ||.
   * Chỉ ghi đè đúng keys được truyền vào, giữ nguyên phần còn lại.
   */
  async patchGuestUi(resortId: string, patch: Record<string, any>): Promise<ResortUiConfig | null> {
    const result = await pool.query(
      `UPDATE resort_ui_config
         SET guest_ui = guest_ui || $1::jsonb
       WHERE resort_id = $2
       RETURNING *`,
      [JSON.stringify(patch), resortId]
    );
    return result.rows[0] ?? null;
  },

  /** Deep-merge service_menu.items */
  async patchServiceMenu(resortId: string, patch: Record<string, any>): Promise<ResortUiConfig | null> {
    const result = await pool.query(
      `UPDATE resort_ui_config
         SET service_menu = service_menu || $1::jsonb
       WHERE resort_id = $2
       RETURNING *`,
      [JSON.stringify(patch), resortId]
    );
    return result.rows[0] ?? null;
  },

  /**
   * Activate một resort: set is_active = true cho resort đó,
   * đồng thời set is_active = false cho TẤT CẢ resort còn lại.
   * Đảm bảo chỉ có đúng 1 resort active tại mọi thời điểm.
   */
  async activate(resortId: string): Promise<ResortUiConfig | null> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Deactivate tất cả
      await client.query(
        'UPDATE resort_ui_config SET is_active = false WHERE resort_id != $1',
        [resortId]
      );
      // Activate resort được chọn
      const result = await client.query(
        'UPDATE resort_ui_config SET is_active = true WHERE resort_id = $1 RETURNING *',
        [resortId]
      );
      await client.query('COMMIT');
      logger.info({ resort_id: resortId }, 'resort_ui_config activated (others deactivated)');
      return result.rows[0] ?? null;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async delete(resortId: string): Promise<boolean> {
    const result = await pool.query(
      'DELETE FROM resort_ui_config WHERE resort_id = $1',
      [resortId]
    );
    return (result.rowCount ?? 0) > 0;
  },
};
