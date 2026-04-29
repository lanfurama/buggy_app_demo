import React, { useState, useEffect } from 'react';
import { ArrowLeft, Calendar, MapPin, Clock, AlertCircle } from 'lucide-react';
import { getEvents } from '../services/dataService';
import { ResortEvent } from '../types';
import { useTranslation } from '../contexts/LanguageContext';
import { getLocalizedValue } from '../utils/i18nUtils';

interface EventsListProps {
    onBack: () => void;
}

const EventsList: React.FC<EventsListProps> = ({ onBack }) => {
    const { t, language } = useTranslation();
    const [events, setEvents] = useState<ResortEvent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    const fetchEvents = () => {
        setIsLoading(true);
        setLoadError(null);
        getEvents()
            .then(setEvents)
            .catch(err => {
                console.error(err);
                setLoadError('Could not load events. Please try again.');
            })
            .finally(() => setIsLoading(false));
    };

    useEffect(() => {
        fetchEvents();
    }, []);

    // Fix: treat date string as local time, not UTC, to avoid timezone off-by-one
    const formatDate = (dateString: string) => {
        const parts = dateString.split('-');
        if (parts.length === 3) {
            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const day = parseInt(parts[2], 10);
            const date = new Date(year, month, day);
            return {
                month: date.toLocaleString('default', { month: 'short' }).toUpperCase(),
                day: date.getDate(),
                valid: true,
            };
        }
        return { month: '—', day: '—', valid: false };
    };

    // Fix: parse local date correctly to avoid UTC midnight timezone bug
    const isEventExpired = (event: ResortEvent): boolean => {
        try {
            const parts = event.date.split('-');
            if (parts.length !== 3) return false;

            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const day = parseInt(parts[2], 10);
            const eventDate = new Date(year, month, day);

            const timeParts = event.time.split(':');
            if (timeParts.length >= 2) {
                eventDate.setHours(parseInt(timeParts[0], 10), parseInt(timeParts[1], 10), 0, 0);
            }

            return eventDate.getTime() < Date.now();
        } catch {
            return false;
        }
    };

    const upcoming = events.filter(e => !isEventExpired(e));
    const past = events.filter(e => isEventExpired(e));

    const renderCard = (event: ResortEvent, expired: boolean) => {
        const dateObj = formatDate(event.date);
        const title = getLocalizedValue(event, 'title', language);
        const description = getLocalizedValue(event, 'description', language);
        const location = getLocalizedValue(event, 'location', language);
        // Fix: use 'Vietnamese' not 'vi'
        const expiredLabel = language === 'vi' || language === 'Vietnamese' ? 'Đã qua' : 'Past';

        return (
            <div
                key={event.id}
                className="relative overflow-hidden rounded-2xl"
                style={{
                    background: expired
                        ? 'linear-gradient(145deg, #f8f8f8 0%, #f0f0f0 100%)'
                        : 'linear-gradient(145deg, #ffffff 0%, #fdfaf4 100%)',
                    border: expired ? '1px solid rgba(0,0,0,0.07)' : '1px solid rgba(225,29,72,0.2)',
                    boxShadow: expired
                        ? '0 1px 8px -2px rgba(0,0,0,0.06)'
                        : '0 2px 20px -4px rgba(190,24,93,0.1), inset 0 1px 0 rgba(255,255,255,0.9)',
                    opacity: expired ? 0.65 : 1,
                }}
            >
                {/* Gold shimmer line at top — active events only */}
                {!expired && (
                    <div
                        className="absolute top-0 left-0 right-0 h-px pointer-events-none"
                        style={{ background: 'linear-gradient(to right, transparent, rgba(225,29,72,0.5), transparent)' }}
                    />
                )}

                <div className="flex">
                    {/* Date column */}
                    <div
                        className="flex flex-col items-center justify-center min-w-[4.5rem] py-4 px-2"
                        style={{
                            background: expired
                                ? 'rgba(0,0,0,0.04)'
                                : 'linear-gradient(160deg, rgba(225,29,72,0.1) 0%, rgba(225,29,72,0.04) 100%)',
                            borderRight: expired ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(225,29,72,0.15)',
                        }}
                    >
                        <span
                            className="text-[10px] font-bold tracking-widest uppercase"
                            style={{ color: expired ? '#aaa' : '#e11d48' }}
                        >
                            {dateObj.month}
                        </span>
                        <span
                            className="text-3xl font-light mt-0.5 leading-none"
                            style={{ color: expired ? '#bbb' : '#1f2937', fontFamily: 'Georgia, serif' }}
                        >
                            {dateObj.day}
                        </span>
                    </div>

                    {/* Content column */}
                    <div className="flex-1 px-4 py-3 relative">
                        {expired && (
                            <span
                                className="absolute top-2.5 right-3 text-[9px] font-semibold px-2 py-0.5 rounded-full"
                                style={{ background: 'rgba(0,0,0,0.06)', color: '#999', border: '1px solid rgba(0,0,0,0.08)' }}
                            >
                                {expiredLabel}
                            </span>
                        )}

                        <h3
                            className="font-semibold text-base leading-snug mb-1 pr-12"
                            style={{
                                color: expired ? '#aaa' : '#1f2937',
                                fontFamily: 'Georgia, "Times New Roman", serif',
                                textDecoration: expired ? 'line-through' : 'none',
                            }}
                        >
                            {title}
                        </h3>

                        <div className="flex items-center gap-1 text-xs font-medium mb-2" style={{ color: expired ? '#bbb' : '#e11d48' }}>
                            <Clock size={12} />
                            <span>{event.time}</span>
                        </div>

                        <p className="text-xs leading-relaxed line-clamp-2 mb-2.5" style={{ color: expired ? '#bbb' : '#5a5a5a' }}>
                            {description}
                        </p>

                        <div
                            className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full"
                            style={{
                                background: expired ? 'rgba(0,0,0,0.04)' : 'rgba(225,29,72,0.05)',
                                color: expired ? '#bbb' : '#1f2937',
                            }}
                        >
                            <MapPin size={11} style={{ color: expired ? '#ccc' : '#e11d48', flexShrink: 0 }} />
                            <span>{location}</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div
            className="flex flex-col h-full"
            style={{ background: 'linear-gradient(160deg, #f8f5ee 0%, #f0eee8 100%)' }}
        >
            {/* Header */}
            <div
                className="px-4 py-3 text-white flex items-center gap-3 z-10 shadow-lg relative overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #9d174d 0%, #be123c 55%, #b91c1c 100%)' }}
            >
                {/* Rose shimmer */}
                <div
                    className="absolute top-0 left-0 right-0 h-px pointer-events-none"
                    style={{ background: 'linear-gradient(to right, transparent, rgba(251,207,232,0.5), transparent)' }}
                />
                <div
                    className="absolute bottom-0 left-0 right-0 h-px pointer-events-none"
                    style={{ background: 'linear-gradient(to right, transparent, rgba(255,255,255,0.08), transparent)' }}
                />
                <button onClick={onBack} className="p-1.5 rounded-full hover:bg-white/10 flex-shrink-0">
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                    <h2
                        className="text-xl font-semibold tracking-wide leading-tight"
                        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                    >
                        {t('events')}
                    </h2>
                    <p className="text-[10px] tracking-[0.25em] uppercase mt-0.5" style={{ color: 'rgba(253,164,175,0.95)' }}>
                        Furama Resort · Programme
                    </p>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-4 py-5 pb-24 space-y-3">
                {isLoading ? (
                    // Loading skeletons
                    Array.from({ length: 3 }).map((_, i) => (
                        <div
                            key={i}
                            className="rounded-2xl overflow-hidden animate-pulse"
                            style={{ border: '1px solid rgba(180,140,60,0.1)', background: 'rgba(255,255,255,0.7)' }}
                        >
                            <div className="flex">
                                <div className="w-[4.5rem] py-4 px-2 flex flex-col items-center gap-2" style={{ background: 'rgba(180,140,60,0.06)' }}>
                                    <div className="w-8 h-2.5 rounded bg-stone-200" />
                                    <div className="w-8 h-8 rounded bg-stone-200" />
                                </div>
                                <div className="flex-1 px-4 py-3 space-y-2">
                                    <div className="h-4 rounded bg-stone-200 w-3/4" />
                                    <div className="h-3 rounded bg-stone-100 w-1/4" />
                                    <div className="h-3 rounded bg-stone-100 w-full" />
                                    <div className="h-3 rounded bg-stone-100 w-2/3" />
                                </div>
                            </div>
                        </div>
                    ))
                ) : loadError ? (
                    <div className="text-center py-20 flex flex-col items-center gap-3">
                        <AlertCircle className="w-10 h-10 text-stone-300" />
                        <p className="text-stone-400 text-sm">{loadError}</p>
                        <button
                            onClick={fetchEvents}
                            className="px-4 py-2 rounded-xl text-sm font-medium text-stone-600 bg-white border border-stone-200 shadow-sm"
                        >
                            Try again
                        </button>
                    </div>
                ) : events.length === 0 ? (
                    <div className="text-center py-20 flex flex-col items-center gap-3">
                        <div
                            className="w-16 h-16 rounded-2xl flex items-center justify-center"
                            style={{ background: 'rgba(225,29,72,0.07)', border: '1px solid rgba(225,29,72,0.15)' }}
                        >
                            <Calendar className="w-8 h-8" style={{ color: 'rgba(225,29,72,0.45)' }} />
                        </div>
                        <p className="text-stone-400 text-sm">No upcoming events scheduled.</p>
                    </div>
                ) : (
                    <>
                        {upcoming.length > 0 && (
                            <>
                                <p className="text-[10px] font-bold uppercase tracking-[0.25em] px-1 mb-1" style={{ color: '#e11d48' }}>
                                    Upcoming
                                </p>
                                {upcoming.map(e => renderCard(e, false))}
                            </>
                        )}

                        {past.length > 0 && (
                            <>
                                <p className="text-[10px] font-bold uppercase tracking-[0.25em] px-1 mt-4 mb-1 text-stone-400">
                                    Past events
                                </p>
                                {past.map(e => renderCard(e, true))}
                            </>
                        )}
                    </>
                )}

                <p className="text-center text-[10px] text-stone-400 mt-6 tracking-wide">
                    Programme subject to change without prior notice.
                </p>
            </div>
        </div>
    );
};

export default EventsList;
