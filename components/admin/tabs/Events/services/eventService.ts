import { ResortEvent } from '../../../../../types';
import { addEvent as dbAddEvent, updateEvent as dbUpdateEvent, getEvents as dbGetEvents } from '../../../../../services/dataService';

export const eventService = {
    getAll: async () => {
        return await dbGetEvents();
    },
    add: async (event: Partial<ResortEvent>) => {
        return await dbAddEvent(event as ResortEvent);
    },
    update: async (id: string, event: Partial<ResortEvent>) => {
        return await dbUpdateEvent(id, event as ResortEvent);
    }
};
