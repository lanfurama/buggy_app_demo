import React, { useState, useEffect, useMemo } from 'react';
import { Vehicle, DriverVehicleAssignment, VehicleFormState } from '../types';
import { vehicleService } from '../services/vehicleService';
import { useToast } from '../../../../../hooks/useToast';

export const useVehicles = () => {
    const toast = useToast();
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [assignments, setAssignments] = useState<DriverVehicleAssignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [typeFilter, setTypeFilter] = useState<string>('ALL');
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

    const [formData, setFormData] = useState<VehicleFormState>({
        vehicle_number: '',
        model: '',
        vehicle_type: '',
        color: '',
        capacity: 1,
        year_of_manufacture: new Date().getFullYear(),
        status: 'AVAILABLE',
        remark: ''
    });

    const fetchData = async () => {
        try {
            setLoading(true);
            const [v, a] = await Promise.all([
                vehicleService.getAll(),
                vehicleService.getAssignments()
            ]);
            setVehicles(v);
            setAssignments(a);
        } catch (error) {
            console.error('Failed to fetch vehicles:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const assignmentByVehicleId = useMemo(() => {
        const map = new Map<string, DriverVehicleAssignment>();
        assignments.forEach(a => { if (a.vehicle_id) map.set(String(a.vehicle_id), a); });
        return map;
    }, [assignments]);

    const vehiclesWithDerivedStatus = useMemo(() => {
        return vehicles.map(v => {
            const assignment = assignmentByVehicleId.get(String(v.id));
            const isAssigned = !!assignment;
            
            // Core logic: If assigned, it MUST be IN_USE (unless it's in maintenance/out of service)
            // If NOT assigned, it CANNOT be IN_USE (it should be AVAILABLE)
            let derivedStatus = v.status;
            if (isAssigned) {
                if (v.status === 'AVAILABLE' || v.status === 'IN_USE') {
                    derivedStatus = 'IN_USE';
                }
            } else {
                if (v.status === 'IN_USE') {
                    derivedStatus = 'AVAILABLE';
                }
            }
            return { ...v, status: derivedStatus as Vehicle['status'] };
        });
    }, [vehicles, assignmentByVehicleId]);

    const filteredVehicles = useMemo(() => {
        return vehiclesWithDerivedStatus.filter(v => {
            const matchesSearch = v.vehicle_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                v.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
                v.color.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
            const matchesType = typeFilter === 'ALL' || v.vehicle_type === typeFilter;
            return matchesSearch && matchesStatus && matchesType;
        });
    }, [vehiclesWithDerivedStatus, searchTerm, statusFilter, typeFilter]);

    const vehicleTypes = useMemo(() => {
        return [...new Set(vehicles.map(v => v.vehicle_type))].sort();
    }, [vehicles]);

    const statusCounts = useMemo(() => {
        return vehiclesWithDerivedStatus.reduce((acc, v) => {
            acc[v.status] = (acc[v.status] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
    }, [vehiclesWithDerivedStatus]);

    const resetForm = () => {
        setFormData({
            vehicle_number: '', model: '', vehicle_type: '', color: '',
            capacity: 1, year_of_manufacture: new Date().getFullYear(),
            status: 'AVAILABLE', remark: ''
        });
        setEditingVehicle(null);
        setShowAddForm(false);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingVehicle) {
                await vehicleService.update(editingVehicle.id, formData);
            } else {
                await vehicleService.add(formData);
            }
            await fetchData();
            resetForm();
        } catch (error) {
            console.error('Failed to save vehicle:', error);
            toast.error('Failed to save vehicle.');
        }
    };

    const handleEdit = (vehicle: Vehicle) => {
        setFormData({
            vehicle_number: vehicle.vehicle_number,
            model: vehicle.model,
            vehicle_type: vehicle.vehicle_type,
            color: vehicle.color,
            capacity: vehicle.capacity,
            year_of_manufacture: vehicle.year_of_manufacture || new Date().getFullYear(),
            status: vehicle.status,
            remark: vehicle.remark || ''
        });
        setEditingVehicle(vehicle);
        setShowAddForm(true);
    };

    return {
        vehicles, loading, searchTerm, setSearchTerm, statusFilter, setStatusFilter,
        typeFilter, setTypeFilter, showAddForm, setShowAddForm, editingVehicle,
        formData, setFormData, fetchData, filteredVehicles, vehicleTypes,
        statusCounts, assignmentByVehicleId, resetForm, handleSave, handleEdit
    };
};
