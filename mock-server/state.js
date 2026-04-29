// In-memory state for the mock backend. Reset on restart.

export const state = {
  users: new Map(),          // id -> User
  drivers: new Map(),        // id -> Driver (extends user info)
  rooms: new Map(),          // roomNumber -> Room
  locations: new Map(),      // id -> Location
  rideRequests: new Map(),   // id -> RideRequest
  serviceRequests: new Map(),// id -> ServiceRequest
  menuItems: [],             // array
  events: [],
  promotions: [],
  notifications: new Map(),  // userId -> array
  chatMessages: new Map(),   // rideId -> array
  driverPositions: new Map(),// driverId -> { lat, lng, updatedAt }
};

let _id = 1000;
export const nextId = () => ++_id;
