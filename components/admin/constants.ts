export type TabType = 'LOCATIONS' | 'MENU' | 'EVENTS' | 'PROMOS' | 'USERS' | 'GUESTS' | 'ROOMS' | 'HISTORY' | 'FLEET' | 'VEHICLES' | 'RESORT_UI' | 'CHATBOT';

export const POLL_INTERVAL_MS = 30000;

export const TAB_ROUTES: Record<TabType, string> = {
    LOCATIONS: 'locations',
    MENU: 'menu',
    EVENTS: 'events',
    PROMOS: 'promos',
    USERS: 'users',
    GUESTS: 'guests',
    ROOMS: 'rooms',
    HISTORY: 'history',
    FLEET: 'fleet',
    VEHICLES: 'vehicles',
    RESORT_UI: 'resort-ui',
    CHATBOT: 'chatbot',
};

export const ROUTE_TO_TAB: Record<string, TabType> = Object.fromEntries(
    Object.entries(TAB_ROUTES).map(([tab, route]) => [route, tab as TabType])
) as Record<string, TabType>;

export const ADMIN_ONLY_TABS: TabType[] = ['USERS', 'VEHICLES', 'RESORT_UI', 'CHATBOT'];

export const DEFAULT_ADMIN_ROUTE = 'locations';

// Re-export AdminData for context typing
import type { AdminData } from '../../hooks/useAdminData';
import type { User } from '../../types';
import type React from 'react';

export type DeleteType = 'LOCATION' | 'MENU_ITEM' | 'EVENT' | 'PROMOTION' | 'KNOWLEDGE_ITEM' | 'USER' | 'ROOM' | 'ROOM_TYPE';

export interface AdminOutletContext {
    user: User;
    data: AdminData;
    refreshData: (type?: keyof AdminData) => Promise<void>;
    setData: React.Dispatch<React.SetStateAction<AdminData>>;
    guardedDelete: (id: string, type: DeleteType, afterRefresh?: () => void) => void;
    onLogout: () => void;
}
