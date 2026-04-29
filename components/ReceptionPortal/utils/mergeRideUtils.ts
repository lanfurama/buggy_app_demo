// Backward-compatibility shim: this module's logic moved to
// `services/mergeRideService.ts` so it can be shared across modules
// (driver/reception) without cross-module imports.
//
// Prefer importing directly from `services/mergeRideService` in new code.
export {
  canCombineRides,
  calculateOptimalMergeRoute,
} from '../../../services/mergeRideService';
