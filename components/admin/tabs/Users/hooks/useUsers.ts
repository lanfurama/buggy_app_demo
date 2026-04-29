import { useState, useMemo } from 'react';
import { User, UserRole } from '../../../../../types';
import { useToast } from '../../../../../hooks/useToast';
import { useTranslation } from '../../../../../contexts/LanguageContext';
import { userService } from '../services/userService';
import { UserFormState, ResetPasswordState } from '../types';
import { useScheduleManagement } from '../../../../../hooks/useScheduleManagement';

const generateTempPassword = (): string => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let result = '';
    for (let i = 0; i < 8; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
    return result;
};

export const useUsers = (users: User[], onRefresh: () => Promise<void>, setUsers: (users: User[]) => void) => {
    const toast = useToast();
    const { t } = useTranslation();
    
    const [staffRoleFilter, setStaffRoleFilter] = useState<UserRole | 'ALL'>('ALL');
    const [showUserForm, setShowUserForm] = useState(false);
    const [newUser, setNewUser] = useState<UserFormState>({ lastName: '', roomNumber: '', role: UserRole.STAFF, department: 'Dining' });
    
    const [editingStaff, setEditingStaff] = useState<User | null>(null);
    const [showStaffEditForm, setShowStaffEditForm] = useState(false);
    const [editStaff, setEditStaff] = useState<UserFormState>({ lastName: '', roomNumber: '', role: UserRole.STAFF, department: 'Dining', vehicleType: 'NORMAL' });
    
    const [resetPasswordState, setResetPasswordState] = useState<ResetPasswordState>({ userId: null, newPassword: '' });
    const [isSaving, setIsSaving] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [showScheduleModal, setShowScheduleModal] = useState(false);

    const scheduleManagement = useScheduleManagement('USERS', staffRoleFilter, users);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try { await onRefresh(); } finally { setIsRefreshing(false); }
    };

    const staffUsers = useMemo(() => {
        return users.filter(u => {
            if (u.role === UserRole.GUEST) return false;
            return staffRoleFilter === 'ALL' || u.role === staffRoleFilter;
        });
    }, [users, staffRoleFilter]);

    const handleAddUser = async () => {
        if (!newUser.lastName || !newUser.roomNumber) {
            toast.error('Please enter both name and username.');
            return;
        }
        setIsSaving(true);
        try {
            const tempPassword = generateTempPassword();
            await userService.addUser({
                lastName: newUser.lastName,
                roomNumber: newUser.roomNumber,
                role: newUser.role,
                department: newUser.department,
                villaType: 'Staff',
                password: tempPassword
            } as any);
            toast.success(`Staff "${newUser.lastName}" created! Temporary password: ${tempPassword}`);
            setShowUserForm(false);
            setNewUser({ lastName: '', roomNumber: '', role: UserRole.STAFF, department: 'Dining' });
            const r = await userService.getUsers();
            setUsers(r);
            await onRefresh();
        } catch (error: any) {
            toast.error(`Failed to add user: ${error?.message || 'Unknown error'}`);
        } finally { setIsSaving(false); }
    };

    const handleUpdateStaff = async () => {
        if (!editStaff.lastName || !editStaff.roomNumber || !editingStaff) {
            toast.error('Please enter last name and ID.');
            return;
        }
        setIsSaving(true);
        try {
            await userService.updateUser(editingStaff.id, editStaff as any);
            toast.success(`Staff "${editStaff.lastName}" updated successfully!`);
            setShowStaffEditForm(false);
            setEditingStaff(null);
            const r = await userService.getUsers();
            setUsers(r);
            await onRefresh();
        } catch (error) {
            toast.error('Failed to update staff.');
        } finally { setIsSaving(false); }
    };

    const handleResetPassword = async () => {
        if (!resetPasswordState.userId || !resetPasswordState.newPassword) {
            toast.error('Please enter a new password.');
            return;
        }
        if (resetPasswordState.newPassword.length < 6) {
            toast.error('Password must be at least 6 characters.');
            return;
        }
        try {
            await userService.resetPassword(resetPasswordState.userId, resetPasswordState.newPassword);
            toast.success('Password reset successfully!');
            setResetPasswordState({ userId: null, newPassword: '' });
        } catch (error: any) {
            toast.error(`Failed to reset password: ${error?.message || 'Unknown error'}`);
        }
    };

    const openEditForm = (u: User) => {
        setEditingStaff(u);
        setEditStaff({
            lastName: u.lastName || '',
            roomNumber: u.roomNumber || '',
            department: u.department || 'Dining',
            role: u.role || UserRole.STAFF,
            vehicleType: u.vehicleType || 'NORMAL'
        });
        setShowStaffEditForm(true);
    };

    return {
        staffRoleFilter, setStaffRoleFilter,
        showUserForm, setShowUserForm, newUser, setNewUser,
        editingStaff, showStaffEditForm, setShowStaffEditForm, editStaff, setEditStaff,
        resetPasswordState, setResetPasswordState, isSaving, isRefreshing, showScheduleModal, setShowScheduleModal,
        scheduleManagement, handleRefresh, staffUsers, handleAddUser, handleUpdateStaff, handleResetPassword, openEditForm
    };
};
