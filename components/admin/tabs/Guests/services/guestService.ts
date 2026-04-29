import { User } from '../../../../../types';
import { 
    addUser as dbAddUser, 
    updateUser as dbUpdateUser, 
    getUsers as dbGetUsers,
    generateCheckInCode as dbGenerateCheckInCode,
    getGuestCSVContent as dbGetGuestCSVContent,
    importGuestsFromCSV as dbImportGuestsFromCSV
} from '../../../../../services/dataService';

export const guestService = {
    getGuests: dbGetUsers,
    addGuest: dbAddUser,
    updateGuest: dbUpdateUser,
    generateCode: dbGenerateCheckInCode,
    getCSVContent: dbGetGuestCSVContent,
    importFromCSV: dbImportGuestsFromCSV
};
