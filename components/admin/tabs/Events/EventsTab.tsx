import React, { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';
import { useEvents } from './hooks/useEvents';
import { EventFilters } from './components/EventFilters';
import { EventTable } from './components/EventTable';
import { EventForm } from './components/EventForm';
import { useSuperAdminAuth } from '../../../../contexts/SuperAdminContext';
import { ResortEvent } from '../../../../types';

export const EventsTab: React.FC = () => {
    const { data, refreshData, setData } = useOutletContext<AdminOutletContext>();
    const events = data.events;
    const onRefresh = () => refreshData('events');
    const setEvents = useCallback((e: ResortEvent[]) => setData(prev => ({ ...prev, events: e })), [setData]);

    const { requireSuperAdmin } = useSuperAdminAuth();
    const {
        editingEvent,
        showEventForm,
        newEvent,
        setNewEvent,
        isSaving,
        isRefreshing,
        handleRefresh,
        handleSave,
        openForm,
        closeForm
    } = useEvents(onRefresh, setEvents);

    return (
        <>
            <EventFilters
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                onAddClick={() => showEventForm && !editingEvent ? closeForm() : openForm()}
                showForm={showEventForm}
                isEdit={!!editingEvent}
            />

            {showEventForm && (
                <EventForm
                    formData={newEvent}
                    onChange={setNewEvent}
                    onSave={() => requireSuperAdmin(handleSave)}
                    onCancel={closeForm}
                    isSaving={isSaving}
                    isEdit={!!editingEvent}
                />
            )}

            <EventTable
                events={events}
                onEdit={openForm}
            />
        </>
    );
};
