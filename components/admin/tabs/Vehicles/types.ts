export interface Vehicle {
    id: string;
    vehicle_number: string;
    model: string;
    vehicle_type: string;
    color: string;
    capacity: number;
    year_of_manufacture?: number;
    status: 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE' | 'OUT_OF_SERVICE';
    remark?: string;
    created_at: string;
    updated_at: string;
}

export interface DriverVehicleAssignment {
    driver_id: string;
    driver_name: string;
    vehicle_id?: string;
}

export interface VehicleFormState {
    vehicle_number: string;
    model: string;
    vehicle_type: string;
    color: string;
    capacity: number;
    year_of_manufacture: number;
    status: Vehicle['status'];
    remark: string;
}
