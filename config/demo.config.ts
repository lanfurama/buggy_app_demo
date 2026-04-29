import type { ResortConfig } from './resort.config';

export const demoConfig: ResortConfig = {
  resortName: 'Demo Resort',
  resortFullName: 'Demo Resort Danang',
  location: 'Danang, Vietnam',
  coordinates: {
    lat: 16.0544,
    lng: 108.2022,
  },
  theme: {
    primary: 'emerald',
    secondary: 'amber',
    accent: 'stone',
  },
  logoPath: '/logo.svg',
  faviconPath: '/logo.svg',
  appId: 'com.demo.resort.concierge',
  appName: 'Demo Resort Concierge',
};

export default demoConfig;
