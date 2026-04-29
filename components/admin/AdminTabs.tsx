import React, { useRef, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
    MapPin,
    Utensils,
    Calendar,
    Tag,
    Users,
    UserCheck,
    Home,
    History,
    Car,
    Truck,
    Settings,
    Bot
} from 'lucide-react';
import { TabType, TAB_ROUTES } from './constants';
import { UserRole } from '../../types';
import { useTranslation } from '../../contexts/LanguageContext';

interface AdminTabsProps {
    userRole: UserRole;
}

interface TabConfig {
    id: TabType;
    labelKey: string;
    icon: React.ElementType;
    adminOnly?: boolean;
}

const TABS: TabConfig[] = [
    { id: 'LOCATIONS', labelKey: 'admin_tab_locations', icon: MapPin },
    { id: 'MENU', labelKey: 'admin_tab_menu', icon: Utensils },
    { id: 'EVENTS', labelKey: 'admin_tab_events', icon: Calendar },
    { id: 'PROMOS', labelKey: 'admin_tab_promos', icon: Tag },
    { id: 'USERS', labelKey: 'admin_tab_staff', icon: Users, adminOnly: true },
    { id: 'GUESTS', labelKey: 'admin_tab_guests', icon: UserCheck },
    { id: 'ROOMS', labelKey: 'admin_tab_rooms', icon: Home },
    { id: 'HISTORY', labelKey: 'admin_tab_history', icon: History },
    { id: 'FLEET', labelKey: 'admin_tab_fleet', icon: Car },
    { id: 'VEHICLES', labelKey: 'buggy', icon: Truck, adminOnly: true },
    { id: 'RESORT_UI', labelKey: 'admin_tab_resort_ui', icon: Settings, adminOnly: true },
    { id: 'CHATBOT', labelKey: 'admin_tab_chatbot', icon: Bot, adminOnly: true },
];

export const AdminTabs: React.FC<AdminTabsProps> = ({ userRole }) => {
    const { t } = useTranslation();
    const scrollRef = useRef<HTMLDivElement>(null);
    const location = useLocation();
    const visibleTabs = TABS.filter(tab => !tab.adminOnly || userRole === UserRole.ADMIN);

    // Auto-scroll active tab into view on mobile
    useEffect(() => {
        if (!scrollRef.current) return;
        const activeIcon = scrollRef.current.querySelector('[data-active="true"]') as HTMLElement;
        const activeLink = activeIcon?.closest('a') as HTMLElement;
        if (activeLink) {
            activeLink.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' });
        }
    }, [location.pathname]);

    return (
        <div ref={scrollRef} className="bg-white border-b border-emerald-100 admin-tabs-scroll flex-shrink-0 sticky top-[57px] z-40 shadow-sm">
            <nav className="flex px-2 min-w-max">
                {visibleTabs.map((tab) => {
                    const Icon = tab.icon;
                    const to = `/admin/${TAB_ROUTES[tab.id]}`;
                    return (
                        <NavLink
                            key={tab.id}
                            to={to}
                            className={({ isActive }) =>
                                `flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2.5 sm:py-4 text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap group ${
                                    isActive
                                        ? 'text-emerald-700 border-emerald-600 bg-emerald-50/30'
                                        : 'text-gray-400 border-transparent hover:text-gray-600 hover:bg-gray-50'
                                }`
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    <span data-active={isActive}>
                                        <Icon size={16} className={`transition-transform flex-shrink-0 ${isActive ? 'scale-110 text-emerald-600' : 'group-hover:scale-110'}`} />
                                    </span>
                                    <span className="hidden sm:inline">{t(tab.labelKey)}</span>
                                    <span className="sm:hidden text-[9px] leading-tight text-center max-w-[40px] truncate">{t(tab.labelKey)}</span>
                                </>
                            )}
                        </NavLink>
                    );
                })}
            </nav>
        </div>
    );
};
