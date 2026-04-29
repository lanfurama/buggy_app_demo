import React, { useState, useMemo, useCallback, useEffect, useRef, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { User } from '../../types';
import { DataLoader } from '../DataLoader';
import Loading from '../Loading';
import { useAdminData } from '../../hooks/useAdminData';
import { useAdminCRUD } from '../../hooks/useAdminCRUD';
import { AdminHeader } from './AdminHeader';
import { AdminTabs } from './AdminTabs';
import { POLL_INTERVAL_MS, ROUTE_TO_TAB, AdminOutletContext, DeleteType } from './constants';
import { SuperAdminProvider, useSuperAdminAuth } from '../../contexts/SuperAdminContext';

interface AdminShellProps {
    onLogout: () => void;
    user: User;
}

const AdminShellInner: React.FC<AdminShellProps> = ({ onLogout, user }) => {
    const { data, isLoading, refreshData, setData } = useAdminData();
    const { handleDelete } = useAdminCRUD();
    const { requireSuperAdmin } = useSuperAdminAuth();
    const location = useLocation();

    const guardedDelete = useCallback((id: string, type: DeleteType, afterRefresh?: () => void) =>
        requireSuperAdmin(async () => {
            await handleDelete(id, type as Parameters<typeof handleDelete>[1]);
            if (afterRefresh) afterRefresh();
        }), [requireSuperAdmin, handleDelete]);

    const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('admin_sound_enabled') !== 'false');

    // Derive current tab from URL for polling
    const routeSegment = location.pathname.split('/').pop() || '';
    const currentTab = ROUTE_TO_TAB[routeSegment];

    const refreshDataRef = useRef(refreshData);
    refreshDataRef.current = refreshData;
    useEffect(() => {
        if (currentTab !== 'HISTORY' && currentTab !== 'FLEET') return;
        const id = setInterval(() => {
            if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
                if (currentTab === 'HISTORY') refreshDataRef.current('serviceHistory');
                if (currentTab === 'FLEET') refreshDataRef.current('rides');
            }
        }, POLL_INTERVAL_MS);
        return () => clearInterval(id);
    }, [currentTab]);

    const isChatbot = currentTab === 'CHATBOT';

    const outletContext: AdminOutletContext = useMemo(() => ({
        user,
        data,
        refreshData,
        setData,
        guardedDelete,
        onLogout,
    }), [user, data, refreshData, setData, guardedDelete, onLogout]);

    return (
        <DataLoader isLoading={isLoading} fullScreen message="Loading...">
            <div className="min-h-screen bg-gradient-to-br from-gray-50 via-emerald-50/30 to-teal-50/30 flex flex-col font-sans">
                <AdminHeader user={user} onLogout={onLogout} rides={data.rides} users={data.users} soundEnabled={soundEnabled} onSoundToggle={setSoundEnabled} />
                <AdminTabs userRole={user.role} />
                <div className={`flex-1 overflow-auto transition-all duration-300 ${isChatbot ? 'p-2 md:p-4' : 'p-4 md:p-6 lg:p-8'}`}>
                    <Suspense fallback={<Loading size="md" message="Loading..." />}>
                        <Outlet context={outletContext} />
                    </Suspense>
                </div>
            </div>
        </DataLoader>
    );
};

export const AdminShell: React.FC<AdminShellProps> = (props) => (
    <SuperAdminProvider>
        <AdminShellInner {...props} />
    </SuperAdminProvider>
);
