import React from 'react';
import { User, UserRole } from '../../../types';
import { UserCheck, Eye, Bell, LogOut } from 'lucide-react';

interface StaffHeaderProps {
    user: User;
    onLogout: () => void;
    newOrderAlert: boolean;
    onNewOrderClick: () => void;
    isMobile: boolean;
}

export const StaffHeader: React.FC<StaffHeaderProps> = ({ user, onLogout, newOrderAlert, onNewOrderClick, isMobile }) => {
    const isSupervisor = user.role === UserRole.SUPERVISOR;
    const roleLabel = isSupervisor ? 'Supervisor' : (user.department || 'Staff');
    const RoleIcon = isSupervisor ? Eye : UserCheck;

    if (isMobile) {
        return (
            <header className="bg-gradient-to-r from-orange-600 via-orange-500 to-orange-400 px-3 py-2 flex items-center justify-between h-12">
                <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-sm border-[1.5px] border-white/30 shrink-0 ${isSupervisor ? 'bg-amber-600' : 'bg-white/20 backdrop-blur-sm'}`}>
                        <RoleIcon size={16} strokeWidth={2.5} />
                    </div>
                    <span className="text-sm font-bold text-white truncate font-['Barlow']">{roleLabel}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {newOrderAlert && (
                        <button onClick={onNewOrderClick} className="bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center shadow-md animate-pulse">
                            <Bell size={16} />
                        </button>
                    )}
                    <button onClick={onLogout} className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white/90 hover:bg-white/25">
                        <LogOut size={16} />
                    </button>
                </div>
            </header>
        );
    }

    // Tablet header
    return (
        <header className="backdrop-blur-md bg-gradient-to-r from-orange-600 via-orange-500 to-orange-400 px-4 py-2.5 shadow-lg border-b border-white/20 sticky top-0 z-[100]">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md border-[1.5px] border-white/30 ${isSupervisor ? 'bg-amber-600' : 'bg-white/20 backdrop-blur-sm'}`}>
                        <RoleIcon size={18} strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 className="font-bold text-base text-white font-['Barlow']">{isSupervisor ? 'Supervisor' : 'Staff Portal'}</h1>
                        <span className="text-[10px] text-white/70 font-bold uppercase tracking-widest font-['Barlow']">{roleLabel}</span>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {newOrderAlert && (
                        <button onClick={onNewOrderClick} className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-md animate-pulse">
                            <Bell size={14} /> New Orders!
                        </button>
                    )}
                    <span className="text-sm text-white/80 font-medium font-['Barlow']">{user.name || user.username}</span>
                    <button onClick={onLogout} className="text-sm font-semibold text-white/90 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/10 border border-white/20">
                        Logout
                    </button>
                </div>
            </div>
        </header>
    );
};
