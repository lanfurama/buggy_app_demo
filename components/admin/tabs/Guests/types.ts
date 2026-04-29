import { User, RoomType } from '../../../../types';

export interface GuestsTabProps {
    users: User[];
    roomTypes: RoomType[];
    onDelete: (id: string) => Promise<void>;
    onRefresh: () => Promise<void>;
    setUsers: (users: User[]) => void;
}

export type GuestStatusFilter = 'ALL' | 'Active' | 'Future' | 'Expired';

export interface GuestFormState {
    firstName: string;
    lastName: string;
    fullName: string;
    room: string;
    type: string;
    checkIn: string;
    checkOut: string;
    language: string;
}

export interface GuestEditFormState {
    firstName: string;
    lastName: string;
    fullName: string;
    roomNumber: string;
    villaType: string;
    language: string;
    checkIn: string;
    checkOut: string;
}
