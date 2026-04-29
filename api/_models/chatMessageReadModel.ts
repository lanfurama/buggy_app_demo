import pool from '../_config/database.js';

/** Who is viewing: guest, hotel staff, or buggy driver (DRIVER app role — separate read state from reception). */
export type ChatReaderRole = 'user' | 'staff' | 'driver';

function readStateIdentifier(
  roomNumber: string,
  serviceType: string,
  userRole: ChatReaderRole
): string {
  if (userRole === 'user') return roomNumber;
  if (userRole === 'driver') return `driver_${serviceType}_${roomNumber}`;
  return `staff_${serviceType}_${roomNumber}`;
}

/** DB stores chat_messages.role as 'user' | 'model' (staff sends as model). Unread for staff/driver = guest lines only. */
function unreadWhereClause(userRole: ChatReaderRole): { sql: string; params: unknown[] } {
  if (userRole === 'user') {
    return { sql: `AND role <> 'user'`, params: [] };
  }
  return { sql: `AND role = 'user'`, params: [] };
}

export const chatMessageReadModel = {
  async getLastReadMessageId(
    roomNumber: string,
    serviceType: string,
    userRole: ChatReaderRole
  ): Promise<number | null> {
    const identifier = readStateIdentifier(roomNumber, serviceType, userRole);
    const result = await pool.query(
      `SELECT last_read_message_id FROM user_read_messages
       WHERE identifier = $1 AND service_type = $2`,
      [identifier, serviceType]
    );
    return result.rows[0]?.last_read_message_id || null;
  },

  async markAsRead(
    roomNumber: string,
    serviceType: string,
    messageId: number,
    userRole: ChatReaderRole
  ): Promise<void> {
    const identifier = readStateIdentifier(roomNumber, serviceType, userRole);
    await pool.query(
      `INSERT INTO user_read_messages (identifier, service_type, last_read_message_id, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (identifier, service_type)
       DO UPDATE SET last_read_message_id = $3, updated_at = CURRENT_TIMESTAMP`,
      [identifier, serviceType, messageId]
    );
  },

  async getUnreadCount(
    roomNumber: string,
    serviceType: string,
    userRole: ChatReaderRole
  ): Promise<number> {
    const { sql: roleFilter, params: roleParams } = unreadWhereClause(userRole);
    const lastReadId = await this.getLastReadMessageId(roomNumber, serviceType, userRole);
    if (lastReadId === null) {
      const result = await pool.query(
        `SELECT COUNT(*) as count FROM chat_messages
         WHERE (room_number = $1 OR room_number LIKE $1 || '+%' OR room_number LIKE '%+' || $1)
         AND service_type = $2 ${roleFilter}`,
        [roomNumber, serviceType, ...roleParams]
      );
      return parseInt(result.rows[0].count) || 0;
    } else {
      const result = await pool.query(
        `SELECT COUNT(*) as count FROM chat_messages
         WHERE (room_number = $1 OR room_number LIKE $1 || '+%' OR room_number LIKE '%+' || $1)
         AND service_type = $2 ${roleFilter} AND id > $3`,
        [roomNumber, serviceType, lastReadId, ...roleParams]
      );
      return parseInt(result.rows[0].count) || 0;
    }
  },

  async getBatchUnreadCounts(
    keys: Array<{ roomNumber: string; serviceType: string }>,
    userRole: ChatReaderRole
  ): Promise<Record<string, number>> {
    if (keys.length === 0) return {};

    const results = await Promise.all(
      keys.map(async (k) => {
        const count = await this.getUnreadCount(k.roomNumber, k.serviceType, userRole);
        return { key: `${k.roomNumber}_${k.serviceType}`, count };
      })
    );

    const counts: Record<string, number> = {};
    for (const r of results) {
      if (r.count > 0) counts[r.key] = r.count;
    }
    return counts;
  },
};
