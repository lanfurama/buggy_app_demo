import React, { Suspense, lazy, useState, useEffect } from 'react';
import { LayoutDashboard, Truck, ChevronDown, ChevronUp } from 'lucide-react';
import { User } from '../../types';
import { useTranslation } from '../../contexts/LanguageContext';
import Loading from '../Loading';
import { FleetTab } from '../admin/tabs/Fleet';

const DashboardView = lazy(() => import('./dashboard/DashboardView'));

interface SupervisorShellProps {
    user: User;
    onLogout: () => void;
}

const SupervisorShell: React.FC<SupervisorShellProps> = ({ user, onLogout }) => {
    const { language, setLanguage, t } = useTranslation();
    const [activeTab, setActiveTab] = useState<'dashboard' | 'fleet'>('fleet');
    /** Operations dashboard (KPI, activity, …) — default collapsed to save vertical space */
    const [opsCenterOpen, setOpsCenterOpen] = useState(false);

    useEffect(() => {
        setLanguage('vi');
    }, []);

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col">
            <header className="bg-white px-3 py-1.5 flex justify-between items-center shadow-sm border-b border-gray-200">
                <h1 className="font-bold text-gray-800 text-sm sm:text-base leading-tight">{t('sv_title')}</h1>
                <div className="flex items-center gap-2">
                    <div className="flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
                        <button
                            onClick={() => setLanguage('en')}
                            className={`px-2.5 py-1 text-xs font-bold rounded-md touch-manipulation min-h-[32px] ${language === 'en' ? 'bg-emerald-600 text-white shadow-sm' : 'text-gray-500 hover:text-emerald-600'}`}
                        >
                            EN
                        </button>
                        <button
                            onClick={() => setLanguage('vi')}
                            className={`px-2.5 py-1 text-xs font-bold rounded-md touch-manipulation min-h-[32px] ${language === 'vi' ? 'bg-emerald-600 text-white shadow-sm' : 'text-gray-500 hover:text-emerald-600'}`}
                        >
                            VN
                        </button>
                    </div>
                    <button onClick={onLogout} className="text-xs sm:text-sm font-semibold text-gray-500 px-2.5 py-1 min-h-[36px] sm:min-h-[32px] touch-manipulation rounded-lg hover:bg-gray-100">{t('sv_logout')}</button>
                </div>
            </header>

            {/* Tab switcher for mobile */}
            <div className="flex bg-white border-b border-gray-200 sm:hidden">
                <button
                    onClick={() => setActiveTab('fleet')}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold touch-manipulation transition-colors ${
                        activeTab === 'fleet'
                            ? 'text-emerald-600 border-b-2 border-emerald-600'
                            : 'text-gray-500'
                    }`}
                >
                    <Truck size={16} />
                    {t('rp_fleet_dispatch')}
                </button>
                <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold touch-manipulation transition-colors ${
                        activeTab === 'dashboard'
                            ? 'text-emerald-600 border-b-2 border-emerald-600'
                            : 'text-gray-500'
                    }`}
                >
                    <LayoutDashboard size={16} />
                    {t('sv_dashboard')}
                </button>
            </div>

            {/* Mobile: show active tab only. Desktop: dashboard block can be collapsed (default off). */}
            <div className={`px-1.5 sm:px-2 pt-1.5 sm:block ${activeTab === 'dashboard' ? '' : 'hidden'}`}>
                <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 shadow-sm">
                    <span className="text-sm font-semibold text-gray-800">{t('sv_ops_center')}</span>
                    <button
                        type="button"
                        onClick={() => setOpsCenterOpen((v) => !v)}
                        aria-expanded={opsCenterOpen}
                        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 active:scale-[0.98] touch-manipulation transition-colors min-h-[40px]"
                    >
                        {opsCenterOpen ? (
                            <>
                                <ChevronUp size={16} strokeWidth={2.5} className="shrink-0" />
                                {t('sv_ops_center_collapse')}
                            </>
                        ) : (
                            <>
                                <ChevronDown size={16} strokeWidth={2.5} className="shrink-0" />
                                {t('sv_ops_center_expand')}
                            </>
                        )}
                    </button>
                </div>
                {opsCenterOpen && (
                    <Suspense fallback={<Loading size="md" message="Loading..." />}>
                        <DashboardView />
                    </Suspense>
                )}
            </div>

            <div className={`px-1.5 sm:px-2.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 sm:block ${activeTab === 'fleet' ? '' : 'hidden'}`}>
                <FleetTab user={user} onLogout={onLogout} />
            </div>
        </div>
    );
};

export default SupervisorShell;
