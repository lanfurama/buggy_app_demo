import { useState } from 'react';
import { RoomType, Room, Location } from '../../../../../types';
import { useToast } from '../../../../../hooks/useToast';
import { roomService } from '../services/roomService';
import { RoomView, RoomTypeFormState, RoomFormState } from '../types';

export const useRooms = (onRefresh: () => Promise<void>, setRoomTypes: (types: RoomType[]) => void, setRooms: (rooms: Room[]) => void, setLocations: (locations: Location[]) => void) => {
    const toast = useToast();
    const [roomView, setRoomView] = useState<RoomView>('TYPES');
    
    // Room Type State
    const [showRoomTypeForm, setShowRoomTypeForm] = useState(false);
    const [editingRoomType, setEditingRoomType] = useState<RoomType | null>(null);
    const [newRoomType, setNewRoomType] = useState<RoomTypeFormState>({ name: '', description: '', locationId: '', isVIP: false });
    
    // Room State
    const [showRoomForm, setShowRoomForm] = useState(false);
    const [editingRoom, setEditingRoom] = useState<Room | null>(null);
    const [newRoom, setNewRoom] = useState<RoomFormState>({ number: '', typeId: '', status: 'Available', managementType: 'FURAMA_MANAGED' });
    const [roomCsvFile, setRoomCsvFile] = useState<File | null>(null);
    
    const [isSaving, setIsSaving] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try { await onRefresh(); } finally { setIsRefreshing(false); }
    };

    const handleSaveRoomType = async () => {
        if (!newRoomType.name) {
            toast.error('Please enter a room type name.');
            return;
        }
        setIsSaving(true);
        try {
            if (editingRoomType) {
                await roomService.updateRoomType(editingRoomType.id, newRoomType as any);
                toast.success(`Room type "${newRoomType.name}" updated successfully!`);
            } else {
                await roomService.addRoomType({ ...newRoomType, id: '' } as any);
                toast.success(`Room type "${newRoomType.name}" created successfully!`);
            }
            setShowRoomTypeForm(false);
            setEditingRoomType(null);
            setNewRoomType({ name: '', description: '', locationId: '', isVIP: false });
            
            const rt = await roomService.getRoomTypes();
            const l = await roomService.getLocations();
            setRoomTypes(rt);
            setLocations(l);
            await onRefresh();
        } catch (error: any) {
            toast.error(`Failed to save room type: ${error?.message || 'Unknown error'}`);
        } finally { setIsSaving(false); }
    };

    const handleSaveRoom = async () => {
        if (!newRoom.number || !newRoom.typeId) {
            toast.error('Please enter room number and select a type.');
            return;
        }
        setIsSaving(true);
        try {
            if (editingRoom) {
                await roomService.updateRoom(editingRoom.id, newRoom as any);
                toast.success(`Room ${newRoom.number} updated successfully!`);
            } else {
                await roomService.addRoom(newRoom as any);
                toast.success(`Room ${newRoom.number} added successfully!`);
            }
            setShowRoomForm(false);
            setEditingRoom(null);
            const r = await roomService.getRooms();
            setRooms(r);
            await onRefresh();
        } catch (error) {
            toast.error('Failed to save room.');
        } finally { setIsSaving(false); }
    };

    const processCsvImport = async () => {
        if (!roomCsvFile) return;
        try {
            const text = await roomCsvFile.text();
            await roomService.importFromCSV(text);
            toast.success('Rooms imported successfully!');
            setRoomCsvFile(null);
            const r = await roomService.getRooms();
            setRooms(r);
            await onRefresh();
        } catch (error: any) {
            toast.error(`Failed to import rooms: ${error?.message || 'Unknown error'}`);
        }
    };

    return {
        roomView, setRoomView,
        showRoomTypeForm, setShowRoomTypeForm, editingRoomType, setEditingRoomType, newRoomType, setNewRoomType,
        showRoomForm, setShowRoomForm, editingRoom, setEditingRoom, newRoom, setNewRoom,
        roomCsvFile, setRoomCsvFile, isSaving, isRefreshing,
        handleRefresh, handleSaveRoomType, handleSaveRoom, processCsvImport
    };
};
