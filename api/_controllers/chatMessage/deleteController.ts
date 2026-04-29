import { Request, Response } from 'express';
import { chatMessageModel } from '../../_models/chatMessageModel.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';

export async function deleteMessage(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    const deleted = await chatMessageModel.delete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Chat message not found' });
    }
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}

export async function clearByRoom(req: Request, res: Response) {
  try {
    const { roomNumber } = req.params;
    if (!roomNumber) return res.status(400).json({ error: 'roomNumber is required' });
    const count = await chatMessageModel.deleteByRoomNumber(roomNumber);
    res.json({ deleted: count });
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}
