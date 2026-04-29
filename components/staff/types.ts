import { ServiceRequest, User } from '../../types';

export interface Toast {
    id: string;
    message: string;
    type: 'success' | 'error';
}

export type ViewMode = 'ACTIVE' | 'HISTORY';
export type ServiceTypeFilter = 'ALL' | 'DINING' | 'SPA' | 'POOL' | 'BUTLER' | 'HOUSEKEEPING';
export type MobileTab = 'orders' | 'history' | 'ai-chat';

export interface StaffPortalProps {
    onLogout: () => void;
    user: User;
}
