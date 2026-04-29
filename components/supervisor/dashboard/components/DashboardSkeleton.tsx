import React from 'react';

const DashboardSkeleton: React.FC = () => (
    <div className="space-y-2 animate-pulse">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
                <div className="h-5 w-40 bg-gray-200 rounded" />
                <div className="h-8 w-56 bg-gray-200 rounded-md" />
            </div>
            <div className="h-4 w-36 bg-gray-200 rounded shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-lg border border-gray-200 px-3 py-2 shadow-sm">
                    <div className="h-3 w-16 bg-gray-200 rounded mb-1.5" />
                    <div className="h-6 w-10 bg-gray-200 rounded" />
                </div>
            ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="bg-white rounded-md border border-gray-200 px-2 py-1.5 h-12" />
            ))}
        </div>

        <div className="bg-white rounded-lg border border-gray-200 px-3 py-2 shadow-sm">
            <div className="h-3 w-20 bg-gray-200 rounded mb-2" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-8 bg-gray-100 rounded border border-gray-200/80" />
                ))}
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
            <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200 p-2.5 h-44 shadow-sm" />
            <div className="bg-white rounded-lg border border-gray-200 p-2.5 h-44 shadow-sm" />
        </div>
    </div>
);

export default DashboardSkeleton;
