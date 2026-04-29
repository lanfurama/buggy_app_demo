// ─── Service Request Operations ───────────────────────────────────────────────
// Extracted from services/dataService.ts — guest-facing DINING/SPA/POOL/BUTLER path.
// Functions: addServiceRequest, cancelServiceRequest, updateServiceStatus, getGuestOrders
import { apiClient } from '../../../../services/apiClient';
import type { ServiceRequest } from '../types';

const mapReq = (r: any): ServiceRequest => ({
  id: r.id.toString(),
  type: r.type,
  status: r.status,
  details: r.details ?? '',
  roomNumber: r.room_number ?? r.roomNumber ?? '',
  timestamp: r.timestamp ?? (r.created_at ? new Date(r.created_at).getTime() : Date.now()),
  confirmedAt: r.confirmed_at ? new Date(r.confirmed_at).getTime() : undefined,
  completedAt: r.completed_at ? new Date(r.completed_at).getTime() : undefined,
  rating: r.rating ?? undefined,
  feedback: r.feedback ?? undefined,
});

/** Submit a new service request (DINING / SPA / POOL / BUTLER). */
export const addServiceRequest = async (req: ServiceRequest): Promise<ServiceRequest> => {
  const itemsInfo = req.items?.length
    ? `Items: ${req.items.map((i) => i.name).join(', ')}. `
    : '';
  const qrInfo = req.qrLocation
    ? `Location: ${req.qrLocation.locationName} (${req.qrLocation.locationId}). `
    : '';
  const db = await apiClient.post<any>('/service-requests', {
    type: req.type,
    status: req.status || 'PENDING',
    details: qrInfo + itemsInfo + req.details,
    room_number: req.roomNumber,
    timestamp: req.timestamp || Date.now(),
    qr_location_id: req.qrLocation?.locationId ?? null,
    qr_location_name: req.qrLocation?.locationName ?? null,
    qr_location_area: req.qrLocation?.area ?? null,
  });
  return mapReq(db);
};

/** Cancel a service request by id. */
export const cancelServiceRequest = async (id: string): Promise<void> => {
  await apiClient.delete(`/service-requests/${id}`);
};

/** Update status to CONFIRMED or COMPLETED (called by staff portal). */
export const updateServiceStatus = async (
  id: string,
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED',
): Promise<void> => {
  await apiClient.put(`/service-requests/${id}`, { status });
};

/** Fetch all active (non-completed) orders for a room, including buggy rides. */
export const getActiveGuestOrders = async (roomNumber: string): Promise<ServiceRequest[]> => {
  // Fetch service requests and ride requests in parallel
  const [serviceRows, rideRows] = await Promise.all([
    apiClient.get<any[]>(`/service-requests?room_number=${encodeURIComponent(roomNumber)}&status=active`),
    apiClient.get<any[]>(`/ride-requests/room/${encodeURIComponent(roomNumber)}`).catch(() => [] as any[]),
  ]);

  const services = serviceRows.map(mapReq);

  // Map active buggy rides to ServiceRequest format
  const activeRideStatuses = ['PENDING', 'CONFIRMED', 'ARRIVING', 'ASSIGNED', 'ON_TRIP', 'SEARCHING'];
  const buggyRides: ServiceRequest[] = rideRows
    .filter((r: any) => activeRideStatuses.includes(r.status))
    .map((r: any): ServiceRequest => ({
      id: r.id.toString(),
      type: 'BUGGY',
      status: r.status,
      details: `From ${r.pickup || r.pickup_location} to ${r.destination} (${r.guest_name || r.guestName || ''})`,
      roomNumber: r.room_number || r.roomNumber || '',
      timestamp: r.timestamp ?? (r.created_at ? new Date(r.created_at).getTime() : Date.now()),
      confirmedAt: r.assigned_at ? new Date(r.assigned_at).getTime() : undefined,
      assignedAt: r.assigned_at ? new Date(r.assigned_at).getTime() : undefined,
      completedAt: r.completed_at ? new Date(r.completed_at).getTime() : undefined,
    }));

  return [...services, ...buggyRides].sort((a, b) => b.timestamp - a.timestamp);
};

/** Rate a completed service request. */
export const rateServiceRequest = async (
  id: string,
  rating: number,
  feedback: string,
): Promise<void> => {
  await apiClient.put(`/service-requests/${id}`, { rating, feedback });
};
