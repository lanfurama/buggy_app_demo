/**
 * Furama Resort Danang Configuration
 *
 * Resort Information:
 * - Address: 105 Vo Nguyen Giap, Khue My Ward, Ngu Hanh Son District, Danang, Vietnam
 * - Coordinates: 16.0396°N, 108.2483°E
 * - Located on My Khe Beach, Non Nuoc Beach area
 */

import { ResortConfig } from './resort.config';

export const RESORT_CONFIG: ResortConfig = {
  resortName: 'Furama',
  resortFullName: 'Furama Resort Danang',
  location: 'Danang',
  coordinates: {
    lat: 16.0396,
    lng: 108.2483,
  },
  theme: {
    primary: 'emerald',
    secondary: 'amber',
    accent: 'stone',
  },
  logoPath: '/furama-logo.png',
  faviconPath: '/furama-favicon.png',
  appId: 'com.furama.resort.concierge',
  appName: 'Furama Digital Concierge',

  /** Hero: không phủ ảnh InterCon, scrim xanh emerald (khác InterContinental) */
  guestUi: {
    home: {
      hero: {
        overlayImageUrl: null,
        overlayScrimClass: 'bg-emerald-950/35',
      },
    },
  },
};
