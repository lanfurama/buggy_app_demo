// ─── Extracted from root types.ts ────────────────────────────────────────────
// Source: types.ts — ChatMessage
// Used by both BuggyRequest (ride chat) and ServiceRequest (service chats).

// ─── Data Interfaces ──────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'staff';
  text: string;
  translatedText?: string | null;
  targetLanguage?: string | null;
  timestamp?: number;
  groundingUrls?: Array<{ uri: string; title: string; type?: 'WEB' | 'MAP' }>;
  serviceType?: string;
}

// ─── Component Props ──────────────────────────────────────────────────────────

export interface ServiceChatProps {
  serviceType: string;
  roomNumber: string;
  label?: string;
  autoOpen?: boolean;
  userRole?: 'user' | 'staff';
  onClose?: () => void;
  hideFloatingButton?: boolean;
  isOpen?: boolean;
  onToggle?: (isOpen: boolean) => void;
  onNewMessage?: (msg: ChatMessage) => void;
  inline?: boolean;
}
