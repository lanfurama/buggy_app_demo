import { Request, Response } from 'express';
import { chatMessageModel } from '../../_models/chatMessageModel.js';
import { userModel } from '../../_models/userModel.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import { translateWithActiveProvider } from '../../_services/aiProviderService.js';
import { sseHub } from '../../_services/sseHub.js';

export async function create(req: Request, res: Response) {
  try {
    let { role, text, user_id, room_number, service_type, translated_text, target_language, response_blocks } = req.body;

    if (text && room_number && !room_number.includes('+') && !translated_text) {
      try {
        if (role === 'user') {
          target_language = 'Vietnamese';
        } else if (role === 'staff' || role === 'model') {
          const guest = await userModel.getByRoomNumber(room_number);
          if (guest && guest.language) {
            const langMap: Record<string, string> = {
              'en': 'English',
              'vi': 'Vietnamese',
              'ko': 'Korean',
              'ja': 'Japanese',
              'zh': 'Chinese',
              'fr': 'French',
              'ru': 'Russian',
            };
            target_language = langMap[guest.language.toLowerCase()] || guest.language;
          } else {
            target_language = 'English';
          }
        }

        if (target_language && target_language !== 'Original') {
          translated_text = await translateWithActiveProvider(text, target_language);
          if (translated_text === text) {
            translated_text = null;
            target_language = null;
          }
        }
      } catch (transError) {
        console.error('[chatMessageController] Translation failed:', transError);
      }
    }

    const message = await chatMessageModel.create({
      role,
      text,
      translated_text,
      target_language,
      user_id,
      room_number,
      service_type,
      response_blocks,
    });
    res.status(201).json(message);
    if (message.service_type === 'BUGGY' && message.role === 'user') {
      sseHub.broadcast('chat-message', { roomNumber: message.room_number, serviceType: message.service_type });
    }
  } catch (error: any) {
    res.status(400).json({ error: getUserFriendlyError(error) });
  }
}
