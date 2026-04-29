import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import ReceptionPortal from '../../../ReceptionPortal';
import { FleetReport } from './FleetReport';
import { AdminOutletContext } from '../../constants';

type SubTab = 'create' | 'monitor' | 'reports';

export const FleetTab: React.FC<Partial<AdminOutletContext>> = (props) => {
    const outlet = useOutletContext<AdminOutletContext | null>();
    const user = props.user ?? outlet?.user;
    const onLogout = props.onLogout ?? outlet?.onLogout;
    const [subTab, setSubTab] = useState<SubTab>('monitor');

    const btnBase =
        'min-h-[44px] sm:min-h-[40px] px-2 py-2 sm:py-2 text-sm sm:text-base font-semibold border-b-2 transition-colors touch-manipulation text-center leading-snug';
    const active = 'border-emerald-600 text-emerald-700 bg-emerald-50/50';
    const inactive =
        'border-transparent text-gray-500 active:bg-gray-100 sm:hover:text-gray-700 sm:hover:border-gray-300';

    return (
        <div className="space-y-0 -mx-1 sm:mx-0">
            <div className="grid grid-cols-3 sm:flex border-b border-gray-200 mb-2 sm:mb-3 rounded-t-lg sm:rounded-none overflow-hidden sm:overflow-visible bg-white sm:bg-transparent">
                <button
                    type="button"
                    onClick={() => setSubTab('create')}
                    className={`${btnBase} flex-1 ${subTab === 'create' ? active : inactive}`}
                >
                    Tạo chuyến
                </button>
                <button
                    type="button"
                    onClick={() => setSubTab('monitor')}
                    className={`${btnBase} flex-1 ${subTab === 'monitor' ? active : inactive}`}
                >
                    Giám sát
                </button>
                <button
                    type="button"
                    onClick={() => setSubTab('reports')}
                    className={`${btnBase} flex-1 ${subTab === 'reports' ? active : inactive}`}
                >
                    <span className="sm:hidden">Báo cáo</span>
                    <span className="hidden sm:inline">Báo cáo & biểu đồ</span>
                </button>
            </div>

            {subTab === 'create' && (
                <ReceptionPortal
                    user={user}
                    onLogout={onLogout}
                    embedded
                    embeddedFleetTab="create"
                    onRideCreated={() => setSubTab('monitor')}
                />
            )}
            {subTab === 'monitor' && (
                <ReceptionPortal
                    user={user}
                    onLogout={onLogout}
                    embedded
                    embeddedFleetTab="monitor"
                />
            )}
            {subTab === 'reports' && <FleetReport />}
        </div>
    );
};
