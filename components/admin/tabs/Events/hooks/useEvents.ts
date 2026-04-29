import { useState } from 'react';
import { ResortEvent } from '../../../../../types';
import { useToast } from '../../../../../hooks/useToast';
import { eventService } from '../services/eventService';
import { EventFormState } from '../types';

export const useEvents = (onRefresh: () => Promise<void>, setEvents: (events: ResortEvent[]) => void) => {
    const toast = useToast();
    const [editingEvent, setEditingEvent] = useState<ResortEvent | null>(null);
    const [showEventForm, setShowEventForm] = useState(false);
    const [newEvent, setNewEvent] = useState<EventFormState>({ title: '', date: '', time: '', location: '', description: '' });
    const [isSaving, setIsSaving] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleSave = async () => {
        if (!newEvent.title || !newEvent.date || !newEvent.time || !newEvent.location) {
            toast.error('Please fill in all required fields (Title, Date, Time, Location).');
            return;
        }
        setIsSaving(true);
        try {
            if (editingEvent) {
                const updated = await eventService.update(editingEvent.id, newEvent);
                toast.success(`Event "${updated.title}" updated successfully!`);
            } else {
                await eventService.add(newEvent);
                toast.success(`Event "${newEvent.title}" created successfully!`);
            }
            
            closeForm();
            
            try {
                const refreshedEvents = await eventService.getAll();
                setEvents(refreshedEvents);
            } catch (error) {
                console.error('Failed to refresh events cache:', error);
            }
            
            await onRefresh();
        } catch (error: any) {
            console.error('Failed to save event:', error);
            toast.error(`Failed to save event: ${error?.message || 'Unknown error'}`);
        } finally {
            setIsSaving(false);
        }
    };

    const openForm = (event?: ResortEvent) => {
        if (event) {
            setEditingEvent(event);
            setNewEvent({
                title: event.title,
                date: event.date,
                time: event.time,
                location: event.location,
                description: event.description || ''
            });
        } else {
            setEditingEvent(null);
            setNewEvent({ title: '', date: '', time: '', location: '', description: '' });
        }
        setShowEventForm(true);
    };

    const closeForm = () => {
        setShowEventForm(false);
        setEditingEvent(null);
        setNewEvent({ title: '', date: '', time: '', location: '', description: '' });
    };

    return {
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
    };
};
