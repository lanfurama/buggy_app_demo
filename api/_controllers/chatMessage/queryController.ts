import { Request, Response } from 'express';
import { chatMessageModel } from '../../_models/chatMessageModel.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';

export async function getAll(req: Request, res: Response) {
  try {
    const messages = await chatMessageModel.getAll();
    res.json(messages);
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}

export async function getById(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    const message = await chatMessageModel.getById(id);
    if (!message) {
      return res.status(404).json({ error: 'Chat message not found' });
    }
    res.json(message);
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}

export async function getByUserId(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    const messages = await chatMessageModel.getByUserId(userId);
    res.json(messages);
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}

export async function getByRoomNumber(req: Request, res: Response) {
  try {
    const { roomNumber } = req.params;
    const { service_type } = req.query;

    let messages;
    if (service_type) {
      messages = await chatMessageModel.getByRoomNumberAndService(roomNumber, service_type as string);
    } else {
      messages = await chatMessageModel.getByRoomNumber(roomNumber);
    }
    res.json(messages);
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error) });
  }
}
