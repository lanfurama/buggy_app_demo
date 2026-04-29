import type React from 'react';
import { MessageSquare, Car, Coffee, Scissors, HelpCircle, Utensils, Calendar, Wind, ShoppingBag, UserCheck, Map, Sparkles, PlayCircle, Globe } from 'lucide-react';
import type { ChatMode, Suggestion } from './types';

export const CATEGORIES = [
  { id: 'ALL',     labelKey: 'category_all',     icon: MessageSquare },
  { id: 'BUGGY',   labelKey: 'category_buggy',   icon: Car           },
  { id: 'DINING',  labelKey: 'category_dining',  icon: Coffee        },
  { id: 'SPA',     labelKey: 'category_spa',     icon: Scissors      },
  { id: 'GENERAL', labelKey: 'category_general', icon: HelpCircle    },
];

const GUEST_SUGGESTIONS: Suggestion[] = [
  { id: 'buggy',   labelKey: 'suggest_buggy',   icon: Car,         textKey: 'suggest_buggy_text'   },
  { id: 'dining',  labelKey: 'suggest_dining',  icon: Utensils,    textKey: 'suggest_dining_text'  },
  { id: 'map',     labelKey: 'suggest_map',     icon: Map,         textKey: 'suggest_map_text'     },
  { id: 'video',   labelKey: 'suggest_video',   icon: PlayCircle,  textKey: 'suggest_video_text'   },
  { id: 'info',    labelKey: 'suggest_info',    icon: Globe,       textKey: 'suggest_info_text'    },
  { id: 'spa',     labelKey: 'suggest_spa',     icon: Scissors,    textKey: 'suggest_spa_text'     },
  { id: 'events',  labelKey: 'suggest_events',  icon: Calendar,    textKey: 'suggest_events_text'  },
  { id: 'weather', labelKey: 'suggest_weather', icon: Wind,        textKey: 'suggest_weather_text' },
];

const ADMIN_SUGGESTIONS: Suggestion[] = [
  { id: 'admin_greet',  label: 'Greet as guest', icon: MessageSquare, text: 'Hello, I just checked in to room 301. What services do you offer?' },
  { id: 'admin_dining', label: 'Ask dining',     icon: Utensils,      text: 'What restaurants are available for dinner tonight?' },
  { id: 'admin_buggy',  label: 'Book buggy',     icon: Car,           text: 'I need a buggy from the lobby to the beach' },
  { id: 'admin_spa',    label: 'Ask spa',        icon: Scissors,      text: 'What spa treatments do you recommend?' },
];

const DRIVER_SUGGESTIONS: Suggestion[] = [
  { id: 'driver_locations', label: 'Resort locations', icon: Map,        text: 'What are the main locations in the resort and how do I get there?' },
  { id: 'driver_pickup',    label: 'Pickup guide',     icon: Car,        text: 'What is the standard guest pickup procedure?' },
  { id: 'driver_help',      label: 'Guest help',       icon: HelpCircle, text: 'How should I handle a guest complaint professionally?' },
  { id: 'driver_hours',     label: 'Resort info',      icon: Sparkles,   text: 'What are the operating hours of resort facilities?' },
];

const STAFF_SUGGESTIONS: Suggestion[] = [
  { id: 'staff_menu',     label: 'Menu info',     icon: Utensils,   text: "What are today's dining specials and recommendations?" },
  { id: 'staff_checkout', label: 'Guest FAQ',     icon: HelpCircle, text: 'What time is standard checkout and late checkout policy?' },
  { id: 'staff_promo',    label: 'Promotions',    icon: Sparkles,   text: 'What promotions are currently active for guests?' },
  { id: 'staff_service',  label: 'Service guide', icon: Coffee,     text: 'What is the standard room service procedure?' },
];

export const SUGGESTIONS_MAP: Record<ChatMode, Suggestion[]> = {
  guest: GUEST_SUGGESTIONS, admin: ADMIN_SUGGESTIONS, driver: DRIVER_SUGGESTIONS, staff: STAFF_SUGGESTIONS,
};

export const MODE_CONFIG: Record<ChatMode, {
  title: string; welcomeTitle: string; welcomeDesc: string; placeholder: string; useTitleKey: boolean;
}> = {
  guest:  { title: 'concierge_ai',  welcomeTitle: 'hello_guest',       welcomeDesc: 'start_conversation_desc',                                        placeholder: 'ask_concierge_placeholder', useTitleKey: true  },
  admin:  { title: 'AI Live Test',  welcomeTitle: 'Test Your Chatbot', welcomeDesc: 'Send a message to test the AI with your current configuration', placeholder: 'Type a test message...',     useTitleKey: false },
  driver: { title: 'AI Assistant',  welcomeTitle: 'AI Assistant',      welcomeDesc: 'Ask me anything about the resort, routes, or guest service',    placeholder: 'Ask AI assistant...',        useTitleKey: false },
  staff:  { title: 'AI Assistant',  welcomeTitle: 'AI Assistant',      welcomeDesc: 'Ask me about menu, services, promotions, or guest FAQs',        placeholder: 'Ask AI assistant...',        useTitleKey: false },
};

export const SERVICE_ICON: Record<string, React.ElementType> = {
  DINING: Coffee, BUGGY: Car, SPA: Scissors, POOL: ShoppingBag, BUTLER: UserCheck,
};

export const STATUS_COLOR: Record<string, { bg: string; text: string; border: string }> = {
  COMPLETED:  { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300' },
  CANCELLED:  { bg: 'bg-gray-200',    text: 'text-gray-600',    border: 'border-gray-400'    },
  PENDING:    { bg: 'bg-amber-100',   text: 'text-amber-800',   border: 'border-amber-300'   },
  SEARCHING:  { bg: 'bg-blue-100',    text: 'text-blue-800',    border: 'border-blue-300'    },
  ASSIGNED:   { bg: 'bg-indigo-100',  text: 'text-indigo-800',  border: 'border-indigo-300'  },
  ARRIVING:   { bg: 'bg-purple-100',  text: 'text-purple-800',  border: 'border-purple-300'  },
};
