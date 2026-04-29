import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description?: string;
    iconColor?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = React.memo(({
    icon: Icon,
    title,
    description,
    iconColor = 'text-emerald-500'
}) => {
    return (
        <div className="text-center py-14 px-6">
            <div className="w-16 h-16 rounded-full bg-white shadow-[0_4px_16px_rgba(0,0,0,0.06)] border border-black/5 flex items-center justify-center mx-auto mb-5">
                <Icon size={28} className={iconColor} strokeWidth={1.75} />
            </div>
            <p className="font-instrument italic text-[28px] leading-tight tracking-[-0.02em] text-[#0a0a0a] mb-1.5">
                {title}
            </p>
            {description && (
                <p className="font-barlow text-[14px] text-gray-500 max-w-sm mx-auto leading-relaxed tracking-tight">
                    {description}
                </p>
            )}
        </div>
    );
});
