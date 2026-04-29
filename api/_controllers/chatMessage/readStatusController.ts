import { Request, Response } from 'express';
import { chatMessageReadModel, type ChatReaderRole } from '../../_models/chatMessageReadModel.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';

const READER_ROLES: ChatReaderRole[] = ['user', 'staff', 'driver'];

function parseReaderRole(raw: unknown): ChatReaderRole | null {
  if (typeof raw !== 'string') return null;
  return READER_ROLES.includes(raw as ChatReaderRole) ? (raw as ChatReaderRole) : null;
}

export async function markAsRead(req: Request, res: Response) {
  try {
    const { roomNumber } = req.params;
    const { service_type, message_id, user_role } = req.body;

    if (!service_type || !message_id || !user_role) {
      return res.status(400).json({ error: 'service_type, message_id, and user_role are required' });
    }

    const role = parseReaderRole(user_role);
    if (!role) {
      return res.status(400).json({ error: 'user_role must be user, staff, or driver' });
    }

    await chatMessageReadModel.markAsRead(roomNumber, service_type, parseInt(message_id), role);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}

export async function getUnreadCount(req: Request, res: Response) {
  try {
    const { roomNumber } = req.params;
    const { service_type, user_role } = req.query;

    if (!service_type || !user_role) {
      return res.status(400).json({ error: 'service_type and user_role are required' });
    }

    const role = parseReaderRole(user_role);
    if (!role) {
      return res.status(400).json({ error: 'user_role must be user, staff, or driver' });
    }

    const count = await chatMessageReadModel.getUnreadCount(
      roomNumber,
      service_type as string,
      role
    );
    res.json({ unreadCount: count });
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}

export async function getBatchUnreadCounts(req: Request, res: Response) {
  try {
    const { keys, user_role } = req.query;

    if (!keys || !user_role) {
      return res.status(400).json({ error: 'keys and user_role are required' });
    }

    const role = parseReaderRole(user_role);
    if (!role) {
      return res.status(400).json({ error: 'user_role must be user, staff, or driver' });
    }

    const parsedKeys = (keys as string).split(',').map(k => {
      const lastUnderscore = k.lastIndexOf('_');
      return {
        roomNumber: k.substring(0, lastUnderscore),
        serviceType: k.substring(lastUnderscore + 1)
      };
    }).filter(k => k.roomNumber && k.serviceType);

    const counts = await chatMessageReadModel.getBatchUnreadCounts(
      parsedKeys,
      role
    );
    res.json({ counts });
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}
