import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { SuperAdminAuthModal } from '../components/admin/SuperAdminAuthModal';

interface SuperAdminContextType {
    requireSuperAdmin: (action: () => void | Promise<void>) => void;
}

const SuperAdminContext = createContext<SuperAdminContextType | null>(null);

export const SuperAdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [showModal, setShowModal] = useState(false);
    const pendingAction = useRef<(() => void | Promise<void>) | null>(null);

    const requireSuperAdmin = useCallback((action: () => void | Promise<void>) => {
        pendingAction.current = action;
        setShowModal(true);
    }, []);

    const handleSuccess = useCallback(() => {
        setShowModal(false);
        const action = pendingAction.current;
        pendingAction.current = null;
        if (action) action();
    }, []);

    const handleCancel = useCallback(() => {
        setShowModal(false);
        pendingAction.current = null;
    }, []);

    return (
        <SuperAdminContext.Provider value={{ requireSuperAdmin }}>
            {children}
            {showModal && (
                <SuperAdminAuthModal onSuccess={handleSuccess} onCancel={handleCancel} />
            )}
        </SuperAdminContext.Provider>
    );
};

export const useSuperAdminAuth = (): SuperAdminContextType => {
    const ctx = useContext(SuperAdminContext);
    if (!ctx) throw new Error('useSuperAdminAuth must be used within SuperAdminProvider');
    return ctx;
};
