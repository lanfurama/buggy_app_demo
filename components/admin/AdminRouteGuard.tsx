import React from 'react';
import { Navigate, useLocation, useOutletContext } from 'react-router-dom';
import { UserRole } from '../../types';
import { ADMIN_ONLY_TABS, ROUTE_TO_TAB, DEFAULT_ADMIN_ROUTE, AdminOutletContext } from './constants';

interface AdminRouteGuardProps {
    children: React.ReactNode;
}

export const AdminRouteGuard: React.FC<AdminRouteGuardProps> = ({ children }) => {
    const { user } = useOutletContext<AdminOutletContext>();
    const location = useLocation();
    const routeSegment = location.pathname.split('/').pop() || '';
    const tabType = ROUTE_TO_TAB[routeSegment];

    if (tabType && ADMIN_ONLY_TABS.includes(tabType) && user.role !== UserRole.ADMIN) {
        return <Navigate to={`/admin/${DEFAULT_ADMIN_ROUTE}`} replace />;
    }

    return <>{children}</>;
};
