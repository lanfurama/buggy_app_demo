import { useState, useEffect } from 'react';
import { FleetConfig, snapMaxWaitSecondsToAllowed } from '../types';

const DEFAULT_CONFIG: FleetConfig = {
  maxWaitTimeBeforeAutoAssign: snapMaxWaitSecondsToAllowed(300),
  autoAssignEnabled: true,
};

export function useFleetConfig() {
  const [fleetConfig, setFleetConfig] = useState<FleetConfig>(DEFAULT_CONFIG);
  const [showFleetSettings, setShowFleetSettings] = useState(false);

  // Load fleet config from localStorage on mount
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedConfig = localStorage.getItem('fleetConfig');
        if (savedConfig) {
          try {
            const parsed = JSON.parse(savedConfig) as Partial<FleetConfig>;
            setFleetConfig({
              ...DEFAULT_CONFIG,
              ...parsed,
              maxWaitTimeBeforeAutoAssign: snapMaxWaitSecondsToAllowed(
                typeof parsed.maxWaitTimeBeforeAutoAssign === 'number'
                  ? parsed.maxWaitTimeBeforeAutoAssign
                  : DEFAULT_CONFIG.maxWaitTimeBeforeAutoAssign,
              ),
            });
          } catch (error) {
            console.error('Failed to load fleet config:', error);
          }
        }
      }
    } catch (e) {
      console.warn('Failed to access localStorage for fleet config:', e);
    }
  }, []);

  return {
    fleetConfig,
    setFleetConfig,
    showFleetSettings,
    setShowFleetSettings,
  };
}
