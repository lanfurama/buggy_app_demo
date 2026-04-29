import { ResortUiConfigRow } from '../../../../types';

export interface UiAsset {
    iconName?: string;
    imageUrl?: string;
    imageAlt?: string;
}

export interface BrandingDraft {
    resort_name: string;
    resort_full_name: string;
    location_name: string;
    logo_url: string;
    favicon_url: string;
    app_id: string;
    app_name: string;
    coordinates: { lat: number; lng: number };
}

export interface ThemeDraft {
    primary: string;
    secondary: string;
    accent: string;
}

export interface HeroDraft {
    primaryImageUrl: string;
    overlayImageUrl: string;
    overlayScrimClass: string;
    fallbackImageUrls: string[];
}

export interface OtherUiDraft {
    headerLogout: UiAsset;
    buggycar: UiAsset;
    buggyNav: UiAsset;
    notifBell: UiAsset;
}
