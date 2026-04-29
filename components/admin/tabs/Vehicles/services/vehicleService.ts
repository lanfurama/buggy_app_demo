import { apiClient } from '../../../../../services/apiClient';
import { Vehicle } from '../types';

export const vehicleService = {
    getAll: async () => {
        const response = await apiClient.get<{ vehicles?: Vehicle[] }>('/vehicles');
        return response.vehicles || [];
    },
    getAssignments: async () => {
        const response = await apiClient.get<{ assignments?: any[] }>('/drivers/vehicle-assignments');
        return response.assignments || [];
    },
    add: async (data: any) => {
        return await apiClient.post('/vehicles', data);
    },
    update: async (id: string, data: any) => {
        return await apiClient.put(`/vehicles/${id}`, data);
    }
};
