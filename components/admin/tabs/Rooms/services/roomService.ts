import { RoomType, Room } from '../../../../../types';
import { 
    addRoomType as dbAddRoomType, 
    updateRoomType as dbUpdateRoomType, 
    getRoomTypes as dbGetRoomTypes,
    getLocations as dbGetLocations,
    addRoom as dbAddRoom,
    updateRoom as dbUpdateRoom,
    getRooms as dbGetRooms,
    importRoomsFromCSV as dbImportRoomsFromCSV
} from '../../../../../services/dataService';

export const roomService = {
    getRoomTypes: dbGetRoomTypes,
    getLocations: dbGetLocations,
    getRooms: dbGetRooms,
    addRoomType: dbAddRoomType,
    updateRoomType: dbUpdateRoomType,
    addRoom: dbAddRoom,
    updateRoom: dbUpdateRoom,
    importFromCSV: dbImportRoomsFromCSV
};
