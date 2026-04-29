import { Location } from '../../../../../types';
import { addLocation as dbAddLocation, updateLocation as dbUpdateLocation } from '../../../../../services/dataService';

export const locationService = {
    add: async (location: Location) => {
        return await dbAddLocation(location);
    },
    update: async (id: string, location: Location) => {
        return await dbUpdateLocation(id, location);
    }
};
