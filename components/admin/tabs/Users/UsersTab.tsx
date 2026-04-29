import React, { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';
import { useUsers } from './hooks/useUsers';
import { UserFilters } from './components/UserFilters';
import { UserTable } from './components/UserTable';
import { UserForm } from './components/UserForm';
import { PasswordResetModal } from './components/PasswordResetModal';
import { DriverScheduleModal } from './components/DriverScheduleModal';
import { UserRole, User } from '../../../../types';
import { useSuperAdminAuth } from '../../../../contexts/SuperAdminContext';

export const UsersTab: React.FC = () => {
    const { data, refreshData, setData, guardedDelete, user: currentUser } = useOutletContext<AdminOutletContext>();
    const users = data.users;
    const userRole = currentUser.role;
    const onRefresh = () => refreshData('users');
    const setUsers = useCallback((u: User[]) => setData(p => ({ ...p, users: u })), [setData]);
    const onDelete = (id: string) => guardedDelete(id, 'USER', () => refreshData('users'));
    const { requireSuperAdmin } = useSuperAdminAuth();
    const {
        staffRoleFilter, setStaffRoleFilter, showUserForm, setShowUserForm, newUser, setNewUser,
        showStaffEditForm, setShowStaffEditForm, editStaff, setEditStaff,
        resetPasswordState, setResetPasswordState, isSaving, isRefreshing, showScheduleModal, setShowScheduleModal,
        scheduleManagement, handleRefresh, staffUsers, handleAddUser, handleUpdateStaff, handleResetPassword, openEditForm
    } = useUsers(users, onRefresh, setUsers);

    return (
        <>
            <UserFilters
                roleFilter={staffRoleFilter} onRoleFilterChange={setStaffRoleFilter}
                onRefresh={handleRefresh} isRefreshing={isRefreshing}
                onAddClick={() => setShowUserForm(!showUserForm)} showAddForm={showUserForm}
                onScheduleClick={() => setShowScheduleModal(true)} isAdmin={userRole === UserRole.ADMIN}
            />

            {showUserForm && userRole === UserRole.ADMIN && (
                <UserForm
                    formData={newUser} onChange={setNewUser}
                    onSave={() => requireSuperAdmin(handleAddUser)} onCancel={() => setShowUserForm(false)}
                    isSaving={isSaving} isEdit={false} title="Create New Staff Account"
                />
            )}

            <UserTable
                users={staffUsers} roleFilter={staffRoleFilter}
                onEdit={openEditForm}
                onResetPassword={id => setResetPasswordState(prev => ({ ...prev, userId: id }))}
                onDelete={onDelete}
            />

            {showStaffEditForm && (
                <UserForm
                    formData={editStaff} onChange={setEditStaff}
                    onSave={() => requireSuperAdmin(handleUpdateStaff)} onCancel={() => setShowStaffEditForm(false)}
                    isSaving={isSaving} isEdit={true} title="Edit Staff"
                />
            )}

            <PasswordResetModal
                state={resetPasswordState}
                onChange={val => setResetPasswordState(prev => ({ ...prev, newPassword: val }))}
                onSave={handleResetPassword}
                onCancel={() => setResetPasswordState({ userId: null, newPassword: '' })}
            />

            {showScheduleModal && userRole === UserRole.ADMIN && (
                <DriverScheduleModal
                    onClose={() => setShowScheduleModal(false)}
                    users={users}
                    scheduleManagement={scheduleManagement}
                />
            )}
        </>
    );
};
