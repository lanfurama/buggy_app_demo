// Pure helper: determines whether a buggy status transition should trigger audio/vibration feedback
import { BuggyStatus } from '../types';

export function shouldPlayFeedback(prev: BuggyStatus | null, next: BuggyStatus | null): boolean {
  if (prev === next) return false;
  if (prev === BuggyStatus.SEARCHING && next === BuggyStatus.ASSIGNED) return true;
  if (prev === BuggyStatus.ASSIGNED && next === BuggyStatus.ARRIVING) return true;
  if (prev === BuggyStatus.ARRIVING && next === BuggyStatus.ON_TRIP) return true;
  if (prev === BuggyStatus.ON_TRIP && next === null) return true;
  if (prev === BuggyStatus.ON_TRIP && next === BuggyStatus.COMPLETED) return true;
  return false;
}
