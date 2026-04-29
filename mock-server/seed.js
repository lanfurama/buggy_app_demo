import { state, nextId } from './state.js';

export function seed() {
  // Demo guest: room 101 / Smith (matches existing mock data convention)
  const guestId = nextId();
  state.users.set(guestId, {
    id: String(guestId),
    role: 'GUEST',
    lastName: 'Smith',
    fullName: 'John Smith',
    roomNumber: '101',
    villaType: 'Ocean Suite',
    language: 'en',
    checkIn: new Date(Date.now() - 86400000).toISOString(),
    checkOut: new Date(Date.now() + 7 * 86400000).toISOString(),
    notes: 'Allergic to peanuts.',
    checkInCode: 'SMITH101',
  });

  // Demo guest 2: room 205 / Nguyen
  const guest2Id = nextId();
  state.users.set(guest2Id, {
    id: String(guest2Id),
    role: 'GUEST',
    lastName: 'Nguyen',
    fullName: 'Nguyen Van A',
    roomNumber: '205',
    villaType: 'Garden Villa',
    language: 'vi',
    checkIn: new Date(Date.now() - 86400000).toISOString(),
    checkOut: new Date(Date.now() + 7 * 86400000).toISOString(),
    checkInCode: 'NGUYEN205',
  });

  // Demo driver: username = roomNumber = "driver", password = "123"
  // Frontend staff login sends { username, password } where username = roomNumber field
  const driverId = nextId();
  const driver = {
    id: String(driverId),
    role: 'DRIVER',
    roomNumber: 'driver',    // acts as username for staff auth
    password: '123',
    lastName: 'Driver',
    fullName: 'Mike Driver',
    department: 'Buggy',
    phone: '0900000001',
    status: 'OFFLINE',
    vehicleType: 'NORMAL',
    currentLat: 16.0544,
    currentLng: 108.2022,
    locationUpdatedAt: Date.now(),
  };
  state.users.set(driverId, driver);
  state.drivers.set(driverId, driver);
  state.driverPositions.set(driverId, { lat: 16.0544, lng: 108.2022, updatedAt: Date.now() });

  // Admin
  const adminId = nextId();
  state.users.set(adminId, {
    id: String(adminId),
    role: 'ADMIN',
    roomNumber: 'admin',
    password: '123',
    lastName: 'Admin',
    department: 'All',
  });

  // Supervisor
  const supId = nextId();
  state.users.set(supId, {
    id: String(supId),
    role: 'SUPERVISOR',
    roomNumber: 'supervisor',
    password: '123',
    lastName: 'Supervisor',
    department: 'All',
  });

  // Staff – Dining
  const staffDiningId = nextId();
  state.users.set(staffDiningId, {
    id: String(staffDiningId),
    role: 'STAFF',
    roomNumber: 'dining',
    password: '123',
    lastName: 'Chef',
    department: 'Dining',
  });

  // Locations
  const locs = [
    { name: 'Lobby', lat: 16.0540, lng: 108.2020, type: 'lobby' },
    { name: 'Pool', lat: 16.0548, lng: 108.2025, type: 'amenity' },
    { name: 'Beach', lat: 16.0552, lng: 108.2030, type: 'amenity' },
    { name: 'Restaurant', lat: 16.0545, lng: 108.2018, type: 'dining' },
    { name: 'Spa', lat: 16.0550, lng: 108.2022, type: 'amenity' },
  ];
  for (const l of locs) {
    const id = nextId();
    state.locations.set(id, { id, ...l });
  }

  // Sample menu items
  state.menuItems = [
    { id: String(nextId()), name: 'Pho Bo', type: 'DINING', category: 'Dining', price: 12, imageUrl: '', description: 'Traditional Vietnamese beef noodle soup' },
    { id: String(nextId()), name: 'Banh Mi', type: 'DINING', category: 'Dining', price: 6, imageUrl: '', description: 'Vietnamese baguette sandwich' },
    { id: String(nextId()), name: 'Spa Massage 60min', type: 'SPA', category: 'Spa', price: 80, imageUrl: '', description: 'Relaxing 60-minute massage' },
    { id: String(nextId()), name: 'Pool Cocktail', type: 'POOL', category: 'Pool', price: 9, imageUrl: '', description: 'Refreshing poolside cocktail' },
  ];

  // Events
  state.events = [
    { id: String(nextId()), title: 'Beach BBQ Night', date: new Date(Date.now() + 86400000).toISOString(), location: 'Beach' },
    { id: String(nextId()), title: 'Yoga Sunrise', date: new Date(Date.now() + 2 * 86400000).toISOString(), location: 'Pool' },
  ];

  // Promotions
  state.promotions = [
    { id: String(nextId()), title: 'Welcome Offer 20% Spa', description: 'Save 20% on your first spa treatment', discount: '20%', imageUrl: '' },
  ];

  return { guestId, guest2Id, driverId, adminId };
}
