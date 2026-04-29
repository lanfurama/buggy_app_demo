// Backward-compatibility shim: this module's logic moved to
// `services/locationService.ts` so it can be shared across modules
// (driver/guest/reception) without cross-module imports.
//
// Prefer importing directly from `services/locationService` in new code.
export {
  resolveLocationCoordinates,
  calculateDistance,
  getMapPosition,
} from '../../../services/locationService';
