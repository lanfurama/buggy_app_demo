import React, { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';
import { useGuests } from './hooks/useGuests';
import { GuestFilters } from './components/GuestFilters';
import { GuestTable } from './components/GuestTable';
import { GuestForm } from './components/GuestForm';
import { guestService } from './services/guestService';
import { useToast } from '../../../../hooks/useToast';
import { useSuperAdminAuth } from '../../../../contexts/SuperAdminContext';
import { User } from '../../../../types';

export const GuestsTab: React.FC = () => {
    const { data, refreshData, setData, guardedDelete } = useOutletContext<AdminOutletContext>();
    const users = data.users;
    const roomTypes = data.roomTypes;
    const onRefresh = () => refreshData('users');
    const setUsers = useCallback((u: User[]) => setData(p => ({ ...p, users: u })), [setData]);
    const onDelete = (id: string) => guardedDelete(id, 'USER', () => refreshData('users'));
    const toast = useToast();
    const { requireSuperAdmin } = useSuperAdminAuth();
    const {
        statusFilter, setStatusFilter, searchQuery, setSearchQuery,
        showGuestForm, setShowGuestForm, newGuest, setNewGuest,
        editingGuest, setEditingGuest, showEditForm, setShowEditForm, editGuest, setEditGuest,
        csvFile, setCsvFile, isSaving, isRefreshing,
        handleRefresh, filteredGuests, handleAddGuest, handleUpdateGuest, processCsvImport
    } = useGuests(users, onRefresh, setUsers);

    const handleExport = async () => {
        try {
            const content = await guestService.getCSVContent();
            const blob = new Blob([content], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `guests_${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) { toast.error('Export failed.'); }
    };

    return (
        <>
            <GuestFilters
                searchQuery={searchQuery} onSearchChange={setSearchQuery}
                statusFilter={statusFilter} onStatusChange={setStatusFilter}
                onRefresh={handleRefresh} isRefreshing={isRefreshing}
                onExport={handleExport} onAddClick={() => setShowGuestForm(!showGuestForm)}
                showAddForm={showGuestForm}
            />

            {showGuestForm && (
                <GuestForm
                    formData={newGuest} roomTypes={roomTypes} onChange={setNewGuest}
                    onSave={() => requireSuperAdmin(handleAddGuest)} onCancel={() => setShowGuestForm(false)}
                    onCsvFileChange={setCsvFile} csvFile={csvFile} onCsvImport={processCsvImport}
                    isSaving={isSaving} isEdit={false}
                />
            )}

            <GuestTable guests={filteredGuests} onEdit={u => { setEditingGuest(u); setEditGuest({ firstName: u.firstName || '', lastName: u.lastName, fullName: u.fullName || '', roomNumber: u.roomNumber, villaType: u.villaType || '', language: u.language || 'English', checkIn: u.checkIn ? u.checkIn.slice(0, 16) : '', checkOut: u.checkOut ? u.checkOut.slice(0, 16) : '' }); setShowEditForm(true); }} onDelete={onDelete} onRefresh={handleRefresh} />

            {showEditForm && (
                <GuestForm
                    formData={editGuest} roomTypes={roomTypes} onChange={setEditGuest}
                    onSave={() => requireSuperAdmin(handleUpdateGuest)} onCancel={() => setShowEditForm(false)}
                    isSaving={isSaving} isEdit={true}
                />
            )}
        </>
    );
};
