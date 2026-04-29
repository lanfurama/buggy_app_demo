import type React from 'react';

export type ChatMode = 'guest' | 'admin' | 'driver' | 'staff';
export type AiStatus = 'initializing' | 'online' | 'limited' | 'config_error' | 'error';

export interface ConciergeChatProps {
  onClose: () => void;
  mode?: ChatMode;
}

export interface Suggestion {
  id: string;
  icon: React.ElementType;
  label?: string;
  text?: string;
  labelKey?: string;
  textKey?: string;
}

export interface AiStatusConfig {
  dotClass: string;
  textClass: string;
  label: string;
  dotShadow: string;
}
