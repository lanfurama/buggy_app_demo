import { User } from '../../../../../types';
import { 
    addUser as dbAddUser, 
    updateUser as dbUpdateUser, 
    getUsers as dbGetUsers,
    resetUserPassword as dbResetUserPassword
} from '../../../../../services/dataService';

export const userService = {
    getUsers: dbGetUsers,
    addUser: dbAddUser,
    updateUser: dbUpdateUser,
    resetPassword: dbResetUserPassword
};
