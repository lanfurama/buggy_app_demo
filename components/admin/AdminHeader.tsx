import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LogOut, User as UserIcon, Volume2, VolumeX, Shield, Car, Menu, X } from 'lucide-react';
import { User, UserRole } from '../../types';
import { ROUTE_TO_TAB } from './constants';
import { useTranslation } from '../../contexts/LanguageContext';

interface AdminHeaderProps {
    user: User;
    onLogout: () => void;
    rides: any[];
    users: User[];
    soundEnabled: boolean;
    onSoundToggle: (enabled: boolean) => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
    user,
    onLogout,
    rides,
    users,
    soundEnabled,
    onSoundToggle,
}) => {
    const { language, setLanguage, t } = useTranslation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();

    const routeSegment = location.pathname.split('/').pop() || '';
    const currentTab = ROUTE_TO_TAB[routeSegment];
    const tabLabel = currentTab ? currentTab.replaceAll('_', ' ') : '';

    const activeRidesCount = rides?.filter(r => ['PENDING', 'ASSIGNED', 'ARRIVING', 'ON_TRIP'].includes(r.status)).length || 0;

    return (
        <>
            <header className="bg-white/80 backdrop-blur-md border-b border-emerald-100 px-4 py-3 flex items-center justify-between sticky top-0 z-50 shadow-sm">
                {/* Left: Logo + Title */}
                <div className="flex items-center gap-3 min-w-0">
                    <div className="bg-gradient-to-br from-emerald-600 to-teal-700 p-2 rounded-xl shadow-lg shadow-emerald-200/50 cursor-pointer group transition-all hover:scale-105 active:scale-95 flex-shrink-0" onClick={() => navigate('/admin/fleet')}>
                        <Shield className="text-white w-5 h-5 group-hover:rotate-12 transition-transform" />
                    </div>
                    <div className="min-w-0">
                        <h1 className="font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-800 to-teal-700 text-base leading-tight tracking-tight uppercase">{t('admin_portal')}</h1>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-emerald-100 whitespace-nowrap">{tabLabel}</span>
                            {activeRidesCount > 0 && (
                                <span className="flex items-center gap-1 text-[10px] font-bold text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-orange-100 whitespace-nowrap">
                                    <Car size={10} /> {activeRidesCount} Active
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Desktop: full controls */}
                <div className="hidden md:flex items-center gap-2 sm:gap-4">
                    {/* Language Switcher */}
                    <div className="flex rounded-lg border border-gray-100 bg-gray-50/50 p-1 mr-2" role="group" aria-label="Language selection">
                        <button
                            type="button"
                            onClick={() => setLanguage('en')}
                            className={`px-3 py-1.5 text-xs font-black rounded-md transition-all ${language === 'en' ? 'bg-emerald-600 text-white shadow-md' : 'text-gray-500 hover:text-emerald-600 hover:bg-white'}`}
                        >
                            EN
                        </button>
                        <button
                            type="button"
                            onClick={() => setLanguage('vi')}
                            className={`px-3 py-1.5 text-xs font-black rounded-md transition-all ${language === 'vi' ? 'bg-emerald-600 text-white shadow-md' : 'text-gray-500 hover:text-emerald-600 hover:bg-white'}`}
                        >
                            VN
                        </button>
                    </div>

                    <div className="flex items-center gap-4 mr-4 border-r border-gray-100 pr-4">
                        <div className="text-right">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('logged_in_as')}</p>
                            <p className="text-sm font-bold text-gray-800 truncate max-w-[150px]">{user.fullName || user.username}</p>
                        </div>
                        <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center border border-emerald-100 shadow-inner">
                            <UserIcon className="text-emerald-600 w-5 h-5" />
                        </div>
                    </div>

                    <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-lg border border-gray-100">
                        <button
                            onClick={() => onSoundToggle(!soundEnabled)}
                            className={`p-2 rounded-md transition-all ${soundEnabled ? 'text-emerald-600 hover:bg-emerald-100' : 'text-gray-400 hover:bg-gray-200'}`}
                            title={soundEnabled ? "Disable notification sounds" : "Enable notification sounds"}
                        >
                            {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
                        </button>
                        <button
                            onClick={onLogout}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-all group"
                            title="Sign Out"
                        >
                            <LogOut size={20} className="group-hover:translate-x-0.5 transition-transform" />
                        </button>
                    </div>
                </div>

                {/* Mobile: compact controls */}
                <div className="flex md:hidden items-center gap-1">
                    {/* Language Switcher (compact) */}
                    <div className="flex rounded-lg border border-gray-100 bg-gray-50/50 p-0.5" role="group">
                        <button
                            type="button"
                            onClick={() => setLanguage('en')}
                            className={`px-2 py-1 text-[11px] font-black rounded-md transition-all ${language === 'en' ? 'bg-emerald-600 text-white' : 'text-gray-500'}`}
                        >
                            EN
                        </button>
                        <button
                            type="button"
                            onClick={() => setLanguage('vi')}
                            className={`px-2 py-1 text-[11px] font-black rounded-md transition-all ${language === 'vi' ? 'bg-emerald-600 text-white' : 'text-gray-500'}`}
                        >
                            VN
                        </button>
                    </div>

                    {/* Hamburger menu button */}
                    <button
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                        aria-label="Open menu"
                    >
                        {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                </div>
            </header>

            {/* Mobile dropdown menu */}
            {isMobileMenuOpen && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm md:hidden"
                        onClick={() => setIsMobileMenuOpen(false)}
                    />
                    {/* Dropdown panel */}
                    <div className="fixed top-[57px] right-0 left-0 z-50 bg-white border-b border-emerald-100 shadow-xl md:hidden">
                        {/* User info */}
                        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 bg-emerald-50/50">
                            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center border border-emerald-200">
                                <UserIcon className="text-emerald-600 w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('logged_in_as')}</p>
                                <p className="text-sm font-bold text-gray-800">{user.fullName || user.username}</p>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="p-3 flex flex-col gap-2">
                            {/* Sound toggle */}
                            <button
                                onClick={() => { onSoundToggle(!soundEnabled); setIsMobileMenuOpen(false); }}
                                className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-semibold transition-all ${soundEnabled ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100' : 'text-gray-600 bg-gray-50 hover:bg-gray-100'}`}
                            >
                                {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                                {soundEnabled ? 'Tắt âm thanh thông báo' : 'Bật âm thanh thông báo'}
                            </button>

                            {/* Logout */}
                            <button
                                onClick={() => { setIsMobileMenuOpen(false); onLogout(); }}
                                className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 transition-all"
                            >
                                <LogOut size={18} />
                                {t('logout') || 'Đăng xuất'}
                            </button>
                        </div>
                    </div>
                </>
            )}
        </>
    );
};
