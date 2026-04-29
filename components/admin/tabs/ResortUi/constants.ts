export const ICON_NAMES = [
  'AlertCircle','ArrowLeft','Bath','Bell','Calendar','Camera','Car','Check',
  'Clock','Coffee','ConciergeBell','Droplets','ExternalLink','Flower2','Gift',
  'Heart','Home','Leaf','LogOut','Mail','MapPin','MessageCircle','MessageSquare',
  'MessageSquarePlus','Mic','Music','Navigation','Phone','Send','ShoppingBag',
  'ShoppingCart','Sparkles','Star','Sun','Tag','User','Utensils','UtensilsCrossed',
  'Volume2','Waves','Wine','X',
];

export const THEME_COLORS = [
  'emerald','teal','blue','indigo','purple','pink','rose','orange','amber','yellow','lime','slate','gray',
];

export const SCRIM_OPTIONS = [
  { label: 'Không có', value: '' },
  { label: 'Đen nhẹ (35%)', value: 'bg-black/35' },
  { label: 'Đen vừa (50%)', value: 'bg-black/50' },
  { label: 'Đen đậm (70%)', value: 'bg-black/70' },
  { label: 'Slate đậm (40%)', value: 'bg-slate-950/40' },
  { label: 'Emerald đậm (35%)', value: 'bg-emerald-950/35' },
  { label: 'Blue đậm (40%)', value: 'bg-blue-950/40' },
];

export const NAV_KEYS = ['home', 'buggy', 'chat', 'orders', 'account'] as const;
export const NAV_LABELS: Record<string, string> = {
  home: 'Home', buggy: 'Buggy', chat: 'Chat', orders: 'Orders', account: 'Account',
};

export const SERVICE_KEYS = ['DINING', 'SPA', 'POOL', 'BUTLER', 'EVENTS', 'BUGGY'] as const;
export const SERVICE_LABELS: Record<string, string> = {
  DINING: 'Dining', SPA: 'Spa', POOL: 'Pool', BUTLER: 'Butler', EVENTS: 'Events', BUGGY: 'Buggy',
};

export const ORDER_KEYS = ['DINING', 'SPA', 'POOL', 'BUTLER', 'BUGGY', 'HOUSEKEEPING', 'default'] as const;
