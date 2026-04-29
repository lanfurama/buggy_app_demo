import { RoomType, Room, Location } from '../../../../types';
export type { RoomType };

export interface RoomsTabProps {
    roomTypes: RoomType[];
    rooms: Room[];
    locations: Location[];
    onRefresh: () => Promise<void>;
    setRoomTypes: (types: RoomType[]) => void;
    setRooms: (rooms: Room[]) => void;
    setLocations: (locations: Location[]) => void;
}

export type RoomView = 'TYPES' | 'LIST';

export interface RoomTypeFormState {
    name: string;
    description: string;
    locationId: string;
    isVIP: boolean;
}

export interface RoomFormState {
    number: string;
    typeId: string;
    status: Room['status'];
    managementType: Room['managementType'];
}
