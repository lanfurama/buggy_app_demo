// TODO: new hook — extracted from components/ServiceChat.tsx (unread count + mark-read)
// Responsibility: polls unread count via adaptive polling; exposes markRead action.
// Target: ≤50 lines
export const useChatUnread = (
  _roomNumber: string,
  _serviceType: string,
  _userRole: 'user' | 'staff',
) => {
  // TODO: extract getServiceUnreadCount + markServiceMessagesAsRead calls
  //       from components/ServiceChat.tsx
  // Import from ../chatService
  return {
    unreadCount: 0,
    markRead: async (_messageId: number) => {},
  };
};
