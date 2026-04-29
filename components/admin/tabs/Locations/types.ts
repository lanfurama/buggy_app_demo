import { Location } from '../../../../types';

export interface LocationsTabProps {
    locations: Location[];
    onRefresh: () => Promise<void>;
}

export type LocationFilterType = 'ALL' | 'VILLA' | 'FACILITY' | 'RESTAURANT';

export interface LocationFormState {
    name: string;
    lat: number;
    lng: number;
    type: 'VILLA' | 'FACILITY' | 'RESTAURANT';
}
