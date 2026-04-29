import { useState, useMemo } from 'react';
import { User, RoomType } from '../../../../../types';
import { useToast } from '../../../../../hooks/useToast';
import { guestService } from '../services/guestService';
import { GuestStatusFilter, GuestFormState, GuestEditFormState } from '../types';

export const getGuestStatus = (guest: User): 'Active' | 'Future' | 'Expired' => {
    const now = new Date();
    const checkIn = guest.checkIn ? new Date(guest.checkIn) : null;
    const checkOut = guest.checkOut ? new Date(guest.checkOut) : null;
    if (!checkIn) return 'Future';
    if (checkOut && checkOut < now) return 'Expired';
    if (checkIn > now) return 'Future';
    return 'Active';
};

export const useGuests = (users: User[], onRefresh: () => Promise<void>, setUsers: (users: User[]) => void) => {
    const toast = useToast();
    const [statusFilter, setStatusFilter] = useState<GuestStatusFilter>('ALL');
    const [searchQuery, setSearchQuery] = useState('');
    const [showGuestForm, setShowGuestForm] = useState(false);
    const [newGuest, setNewGuest] = useState<GuestFormState>({ firstName: '', lastName: '', fullName: '', room: '', type: 'Ocean Suite', checkIn: '', checkOut: '', language: 'English' });
    const [editingGuest, setEditingGuest] = useState<User | null>(null);
    const [showEditForm, setShowEditForm] = useState(false);
    const [editGuest, setEditGuest] = useState<GuestEditFormState>({ firstName: '', lastName: '', fullName: '', roomNumber: '', villaType: '', language: 'English', checkIn: '', checkOut: '' });
    const [csvFile, setCsvFile] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try { await onRefresh(); } finally { setIsRefreshing(false); }
    };

    const filteredGuests = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return users.filter(u => {
            if (u.role !== 'GUEST') return false;
            if (statusFilter !== 'ALL' && getGuestStatus(u) !== statusFilter) return false;
            if (!q) return true;
            const fields = [u.firstName, u.lastName, u.fullName, u.roomNumber, u.villaType, u.language, u.checkInCode, u.email, u.notes].map(v => (v ?? '').toString().toLowerCase());
            return fields.some(f => f.includes(q));
        });
    }, [users, statusFilter, searchQuery]);

    const handleAddGuest = async () => {
        if (!newGuest.lastName || !newGuest.room) {
            toast.error('Please enter both last name and room number.');
            return;
        }
        setIsSaving(true);
        try {
            await guestService.addGuest({
                firstName: newGuest.firstName || undefined,
                lastName: newGuest.lastName,
                fullName: newGuest.fullName || undefined,
                roomNumber: newGuest.room,
                role: 'GUEST',
                department: 'All',
                villaType: newGuest.type,
                checkIn: newGuest.checkIn ? new Date(newGuest.checkIn).toISOString() : undefined,
                checkOut: newGuest.checkOut ? new Date(newGuest.checkOut).toISOString() : undefined,
                language: newGuest.language
            } as any);
            toast.success(`Guest "${newGuest.lastName}" created successfully!`);
            setShowGuestForm(false);
            setNewGuest({ firstName: '', lastName: '', fullName: '', room: '', type: 'Ocean Suite', checkIn: '', checkOut: '', language: 'English' });
            const r = await guestService.getGuests();
            setUsers(r);
            await onRefresh();
        } catch (error: any) {
            toast.error(`Failed to add guest: ${error?.message || 'Unknown error'}`);
        } finally { setIsSaving(false); }
    };

    const handleUpdateGuest = async () => {
        if (!editGuest.lastName || !editGuest.roomNumber || !editingGuest) {
            toast.error('Please enter last name and room number.');
            return;
        }
        setIsSaving(true);
        try {
            const toUpdate = {
                ...editGuest,
                checkIn: editGuest.checkIn ? new Date(editGuest.checkIn).toISOString() : undefined,
                checkOut: editGuest.checkOut ? new Date(editGuest.checkOut).toISOString() : undefined
            };
            await guestService.updateGuest(editingGuest.id, toUpdate as any);
            toast.success(`Guest "${editGuest.lastName}" updated successfully!`);
            setShowEditForm(false);
            setEditingGuest(null);
            await onRefresh();
        } catch (error) {
            toast.error('Failed to save guest.');
        } finally { setIsSaving(false); }
    };

    const processCsvImport = async () => {
        if (!csvFile) return;
        try {
            const text = await csvFile.text();
            await guestService.importFromCSV(text);
            toast.success('Guests imported successfully!');
            setCsvFile(null);
            const r = await guestService.getGuests();
            setUsers(r);
            await onRefresh();
        } catch (error: any) {
            toast.error(`Failed to import guests: ${error?.message || 'Unknown error'}`);
        }
    };

    return {
        statusFilter, setStatusFilter, searchQuery, setSearchQuery,
        showGuestForm, setShowGuestForm, newGuest, setNewGuest,
        editingGuest, setEditingGuest, showEditForm, setShowEditForm, editGuest, setEditGuest,
        csvFile, setCsvFile, isSaving, isRefreshing,
        handleRefresh, filteredGuests, handleAddGuest, handleUpdateGuest, processCsvImport
    };
};
