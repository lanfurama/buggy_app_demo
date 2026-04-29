import React from 'react';
import { List, Clock, Sparkles } from 'lucide-react';
import { MobileTab } from '../types';

interface BottomTabBarProps {
    activeTab: MobileTab;
    onTabChange: (tab: MobileTab) => void;
    pendingCount: number;
}

const tabs: { key: MobileTab; label: string; Icon: typeof List }[] = [
    { key: 'orders', label: 'Orders', Icon: List },
    { key: 'history', label: 'History', Icon: Clock },
    { key: 'ai-chat', label: 'AI Chat', Icon: Sparkles },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onTabChange, pendingCount }) => {
    return (
        <nav className="fixed bottom-0 left-0 right-0 z-[100] bg-white border-t border-gray-100 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
            <div className="flex h-14">
                {tabs.map(({ key, label, Icon }) => {
                    const isActive = activeTab === key;
                    return (
                        <button
                            key={key}
                            onClick={() => onTabChange(key)}
                            className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors relative ${isActive ? 'text-orange-600' : 'text-gray-300'}`}
                        >
                            <div className="relative">
                                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                                {key === 'orders' && pendingCount > 0 && (
                                    <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center px-1">
                                        {pendingCount > 99 ? '99+' : pendingCount}
                                    </span>
                                )}
                            </div>
                            {isActive && <span className="text-[10px] font-bold">{label}</span>}
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};
