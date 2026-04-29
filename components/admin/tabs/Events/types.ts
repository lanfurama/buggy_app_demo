import { ResortEvent } from '../../../../types';

export interface EventsTabProps {
    events: ResortEvent[];
    onRefresh: () => Promise<void>;
    setEvents: (events: ResortEvent[]) => void;
}

export interface EventFormState {
    title: string;
    date: string;
    time: string;
    location: string;
    description: string;
}
