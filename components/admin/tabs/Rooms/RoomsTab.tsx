import React, { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';
import { useRooms } from './hooks/useRooms';
import { RoomFilters } from './components/RoomFilters';
import { RoomTypeTable } from './components/RoomTypeTable';
import { RoomTable } from './components/RoomTable';
import { RoomTypeForm } from './components/RoomTypeForm';
import { RoomForm } from './components/RoomForm';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { useSuperAdminAuth } from '../../../../contexts/SuperAdminContext';
import { RoomType, Room, Location } from '../../../../types';

export const RoomsTab: React.FC = () => {
    const { data, refreshData, setData } = useOutletContext<AdminOutletContext>();
    const roomTypes = data.roomTypes;
    const rooms = data.rooms;
    const locations = data.locations;
    const onRefresh = async () => { await refreshData('roomTypes'); await refreshData('rooms'); };
    const setRoomTypes = useCallback((rt: RoomType[]) => setData(p => ({ ...p, roomTypes: rt })), [setData]);
    const setRooms = useCallback((r: Room[]) => setData(p => ({ ...p, rooms: r })), [setData]);
    const setLocations = useCallback((l: Location[]) => setData(p => ({ ...p, locations: l })), [setData]);

    const { resortConfig } = useTranslation();
    const { requireSuperAdmin } = useSuperAdminAuth();
    const {
        roomView, setRoomView, showRoomTypeForm, setShowRoomTypeForm, editingRoomType, setEditingRoomType, newRoomType, setNewRoomType,
        showRoomForm, setShowRoomForm, editingRoom, setEditingRoom, newRoom, setNewRoom,
        roomCsvFile, setRoomCsvFile, isSaving, isRefreshing,
        handleRefresh, handleSaveRoomType, handleSaveRoom, processCsvImport
    } = useRooms(onRefresh, setRoomTypes, setRooms, setLocations);

    return (
        <>
            <RoomFilters
                view={roomView} onViewChange={setRoomView} onRefresh={handleRefresh} isRefreshing={isRefreshing}
                showForm={roomView === 'TYPES' ? showRoomTypeForm : showRoomForm}
                onAddClick={() => roomView === 'TYPES' ? setShowRoomTypeForm(!showRoomTypeForm) : setShowRoomForm(!showRoomForm)}
            />

            {showRoomTypeForm && roomView === 'TYPES' && (
                <RoomTypeForm
                    formData={newRoomType} locations={locations} onChange={setNewRoomType}
                    onSave={() => requireSuperAdmin(handleSaveRoomType)} onCancel={() => setShowRoomTypeForm(false)}
                    isSaving={isSaving} isEdit={!!editingRoomType}
                />
            )}

            {showRoomForm && roomView === 'LIST' && (
                <RoomForm
                    formData={newRoom} roomTypes={roomTypes} resortName={resortConfig.resortName}
                    onChange={setNewRoom} onSave={() => requireSuperAdmin(handleSaveRoom)} onCsvFileChange={setRoomCsvFile}
                    csvFile={roomCsvFile} onCsvImport={processCsvImport} isSaving={isSaving} isEdit={!!editingRoom}
                />
            )}

            {roomView === 'TYPES' ? (
                <RoomTypeTable
                    roomTypes={roomTypes} locations={locations}
                    onEdit={rt => { setEditingRoomType(rt); setNewRoomType(rt); setShowRoomTypeForm(true); }}
                />
            ) : (
                <RoomTable
                    rooms={rooms} roomTypes={roomTypes} resortName={resortConfig.resortName}
                    onEdit={r => { setEditingRoom(r); setNewRoom(r); setShowRoomForm(true); }}
                />
            )}
        </>
    );
};
