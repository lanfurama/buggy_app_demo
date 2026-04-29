import { User, UserRole } from '../../../../types';
export type { User };

export interface UsersTabProps {
    users: User[];
    userRole: UserRole;
    onDelete: (id: string) => Promise<void>;
    onRefresh: () => Promise<void>;
    setUsers: (users: User[]) => void;
}

export interface UserFormState {
    lastName: string;
    roomNumber: string;
    role: UserRole;
    department: string;
    vehicleType?: 'VIP' | 'NORMAL';
}

export interface ResetPasswordState {
    userId: string | null;
    newPassword: string;
}
