import { getAll, getById, getByUserId, getByRoomNumber } from './queryController.js';
import { create } from './createController.js';
import { deleteMessage as delete_, clearByRoom } from './deleteController.js';
import { markAsRead, getUnreadCount, getBatchUnreadCounts } from './readStatusController.js';

export const chatMessageController = {
  getAll,
  getById,
  getByUserId,
  getByRoomNumber,
  create,
  delete: delete_,
  clearByRoom,
  markAsRead,
  getUnreadCount,
  getBatchUnreadCounts,
};
