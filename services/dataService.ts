import {
  Location,
  MenuItem,
  RideRequest,
  ServiceRequest,
  BuggyStatus,
  UserRole,
  ResortEvent,
  Promotion,
  KnowledgeItem,
  User,
  Department,
  RoomType,
  Room,
  HotelReview,
  AppNotification,
  ChatMessage,
} from "../types";
import {
  MOCK_LOCATIONS,
  MOCK_PROMOTIONS,
  MOCK_KNOWLEDGE,
  MOCK_USERS,
  MOCK_ROOM_TYPES,
  MOCK_ROOMS,
} from "../constants";
import { apiClient } from "./apiClient";
import logger from "../utils/logger.js";
import { getDefaultResortConfig } from "../config/resort.config";

const resortConfig = getDefaultResortConfig();

/** Map tên ngôn ngữ đầy đủ + country code variants → mã ISO quốc tế */
const LANGUAGE_NAME_TO_CODE: Record<string, string> = {
  // Full names
  english: 'en',
  vietnamese: 'vi',
  korean: 'ko',
  japanese: 'ja',
  chinese: 'zh',
  french: 'fr',
  russian: 'ru',
  // Country code variants (DB may store these instead of ISO language codes)
  vn: 'vi',
  kr: 'ko',
  jp: 'ja',
  cn: 'zh',
  tw: 'zh',  // Taiwan → Chinese
  gb: 'en',  // Great Britain → English
  us: 'en',  // United States → English
  au: 'en',  // Australia → English
  ph: 'en',  // Philippines → English
  za: 'en',  // South Africa → English
};

/** Chuẩn hoá giá trị language về mã ISO (en/vi/ko/ja/zh/fr/ru).
 *  Hỗ trợ tên đầy đủ ("Korean"), mã ISO ("ko"), và country code ("KR"/"VN").
 */
export const normalizeLanguageCode = (lang?: string | null): string => {
  if (!lang) return 'en';
  const lower = lang.toLowerCase().trim();
  if (LANGUAGE_NAME_TO_CODE[lower]) return LANGUAGE_NAME_TO_CODE[lower];
  // Already a valid ISO language code
  const validCodes = ['en', 'vi', 'ko', 'ja', 'zh', 'fr', 'ru'];
  if (validCodes.includes(lower)) return lower;
  return 'en';
};

/** Lấy language hiện tại của user từ DB (realtime) */
export const fetchUserLanguage = async (roomNumber: string): Promise<string | null> => {
  try {
    const user = await apiClient.get<any>(`/users/room/${roomNumber}`);
    if (user && user.language) return normalizeLanguageCode(user.language);
    return null;
  } catch {
    return null;
  }
};

// Initial Mock Data
let locations: Location[] = [...MOCK_LOCATIONS];
let roomTypes: RoomType[] = [...MOCK_ROOM_TYPES];
let rooms: Room[] = [...MOCK_ROOMS];

// Helper to get today/tomorrow dates for mock users ensuring they can login
const today = new Date();
const yesterday = new Date(today);
yesterday.setDate(today.getDate() - 1);
const nextWeek = new Date(today);
nextWeek.setDate(today.getDate() + 7);

// Combine guest users with some mock staff users
// Note: roomNumber acts as 'Username' for staff, and we added a simple password '123'
let users: User[] = [
  // Mock Guests with valid dates
  {
    lastName: "Smith",
    roomNumber: "101",
    villaType: "Ocean Suite",
    role: UserRole.GUEST,
    checkIn: yesterday.toISOString(),
    checkOut: nextWeek.toISOString(),
    notes: "Allergic to peanuts.",
    language: "en",
  },
  {
    lastName: "Nguyen",
    roomNumber: "205",
    villaType: "Garden Villa",
    role: UserRole.GUEST,
    checkIn: yesterday.toISOString(),
    checkOut: nextWeek.toISOString(),
    language: "vi",
  },
  {
    lastName: "Doe",
    roomNumber: "888",
    villaType: "Presidential Suite",
    role: UserRole.GUEST,
    checkIn: yesterday.toISOString(),
    checkOut: nextWeek.toISOString(),
    language: "en",
  },

  // Staff
  {
    id: 1,
    lastName: "Admin",
    roomNumber: "admin",
    password: "123",
    role: UserRole.ADMIN,
    department: "All",
  },
  {
    id: 2,
    lastName: "Supervisor",
    roomNumber: "supervisor",
    password: "123",
    role: UserRole.SUPERVISOR,
    department: "All",
  }, // Mock Supervisor
  {
    id: 8,
    lastName: "Driver",
    roomNumber: "driver",
    password: "123",
    role: UserRole.DRIVER,
    department: "Buggy",
  },
  {
    id: 3,
    lastName: "Chef",
    roomNumber: "dining",
    password: "123",
    role: UserRole.STAFF,
    department: "Dining",
  },
  {
    id: 4,
    lastName: "Therapist",
    roomNumber: "spa",
    password: "123",
    role: UserRole.STAFF,
    department: "Spa",
  },
  {
    id: 5,
    lastName: "PoolBoy",
    roomNumber: "pool",
    password: "123",
    role: UserRole.STAFF,
    department: "Pool",
  },
  {
    id: 6,
    lastName: "Butler",
    roomNumber: "butler",
    password: "123",
    role: UserRole.STAFF,
    department: "Butler",
  },
];

let menuItems: MenuItem[] = [
  // Dining
  {
    id: "1",
    name: "Wagyu Burger",
    price: 25,
    category: "Dining",
    description: "Premium beef with truffle fries",
    translations: {
      Vietnamese: {
        name: "Burger Bò Wagyu",
        description: "Thịt bò cao cấp kèm khoai tây chiên nấm truffle",
      },
      Korean: {
        name: "와규 버거",
        description: "트러플 감자튀김을 곁들인 프리미엄 소고기",
      },
      Japanese: {
        name: "和牛バーガー",
        description: "トリュフフライ付きのプレミアムビーフ",
      },
      Chinese: { name: "和牛汉堡", description: "优质牛肉配松露薯条" },
      Russian: {
        name: "Вагю Бургер",
        description: "Мраморная говядина с картофелем фри с трюфелем",
      },
    },
  },
  {
    id: "2",
    name: "Vietnamese Pho",
    price: 15,
    category: "Dining",
    description: "Traditional beef noodle soup",
    translations: {
      Vietnamese: { name: "Phở Bò", description: "Món súp mì bò truyền thống" },
      Korean: { name: "베트남 쌀국수", description: "전통 소고기 쌀국수" },
      Japanese: {
        name: "ベトナムのフォー",
        description: "伝統的な牛肉麺スープ",
      },
      Chinese: { name: "越南河粉", description: "传统牛肉粉" },
      Russian: {
        name: "Вьетнамский Фо",
        description: "Традиционный суп с лапшой и говядиной",
      },
    },
  },
  {
    id: "3",
    name: "Club Sandwich",
    price: 18,
    category: "Dining",
    description: "Classic triple-decker with chicken and bacon",
    translations: {
      Vietnamese: {
        name: "Bánh Mì Club",
        description: "Bánh mì kẹp 3 tầng cổ điển với gà và thịt xông khói",
      },
      Korean: {
        name: "클럽 샌드위치",
        description: "치킨과 베이컨이 들어간 클래식 3단 샌드위치",
      },
      Japanese: {
        name: "クラブサンドイッチ",
        description: "チキンとベーコンのクラシックな3段重ね",
      },
      Chinese: { name: "公司三明治", description: "经典三层鸡肉培根三明治" },
      Russian: {
        name: "Клубный Сэндвич",
        description: "Классический трехслойный сэндвич с курицей и беконом",
      },
    },
  },
  // Spa
  {
    id: "4",
    name: "Aromatherapy Massage",
    price: 80,
    category: "Spa",
    description: "60 mins relaxing massage",
    translations: {
      Vietnamese: { name: "Massage Tinh Dầu", description: "60 phút thư giãn" },
      Korean: {
        name: "아로마테라피 마사지",
        description: "60분 릴렉싱 마사지",
      },
      Japanese: {
        name: "アロマテラピーマッサージ",
        description: "60分間のリラックスマッサージ",
      },
      Chinese: { name: "香薰按摩", description: "60分钟放松按摩" },
      Russian: {
        name: "Ароматерапевтический Массаж",
        description: "60 минут расслабляющего массажа",
      },
    },
  },
  {
    id: "5",
    name: "Hot Stone Therapy",
    price: 95,
    category: "Spa",
    description: "75 mins deep tissue relief",
  },
  {
    id: "6",
    name: "Facial Rejuvenation",
    price: 60,
    category: "Spa",
    description: "45 mins organic facial",
  },
  // Pool
  {
    id: "7",
    name: "Fresh Coconut",
    price: 5,
    category: "Pool",
    description: "Chilled fresh coconut",
  },
  {
    id: "8",
    name: "Sunscreen SPF 50",
    price: 15,
    category: "Pool",
    description: "Water resistant sun protection",
  },
  {
    id: "9",
    name: "Pool Towel Request",
    price: 0,
    category: "Pool",
    description: "Extra large resort towel",
  },
  // Butler
  {
    id: "10",
    name: "Ice Bucket",
    price: 0,
    category: "Butler",
    description: "Bucket of ice cubes",
  },
  {
    id: "11",
    name: "Shoe Shine Service",
    price: 0,
    category: "Butler",
    description: "Complimentary shoe polishing",
  },
  {
    id: "12",
    name: "Unpacking Service",
    price: 0,
    category: "Butler",
    description: "Assistance with unpacking luggage",
  },
];

let events: ResortEvent[] = [
  {
    id: "1",
    title: "Sunrise Yoga",
    date: "2023-11-20",
    time: "06:00",
    location: "Ocean Beach",
    description: "Start your day with a relaxing yoga session by the sea.",
  },
  {
    id: "2",
    title: "Seafood Buffet",
    date: "2023-11-20",
    time: "18:30",
    location: "Cafe Indochine",
    description: "All-you-can-eat fresh local seafood.",
  },
];

let promotions: Promotion[] = [...MOCK_PROMOTIONS];
let knowledgeBase: KnowledgeItem[] = [...MOCK_KNOWLEDGE];

let rides: RideRequest[] = [
  // Mock History Ride
  {
    id: "r1",
    guestName: "Doe",
    roomNumber: "888",
    pickup: "Villa 888",
    destination: "Main Lobby",
    status: BuggyStatus.COMPLETED,
    timestamp: Date.now() - 7200000,
    rating: 5,
    feedback: "Driver was very polite!",
    pickedUpAt: Date.now() - 7100000,
    completedAt: Date.now() - 7000000,
  },
];

// Populate some initial history for demo purposes
let serviceRequests: ServiceRequest[] = [
  {
    id: "h1",
    type: "DINING",
    status: "COMPLETED",
    details: "Order for: Wagyu Burger, Club Sandwich",
    roomNumber: "101",
    timestamp: Date.now() - 86400000,
    confirmedAt: Date.now() - 85000000,
    completedAt: Date.now() - 83000000,
  },
  {
    id: "h2",
    type: "SPA",
    status: "COMPLETED",
    details: "Order for: Aromatherapy Massage",
    roomNumber: "205",
    timestamp: Date.now() - 172800000,
    confirmedAt: Date.now() - 171800000,
    completedAt: Date.now() - 169000000,
  },
  {
    id: "h3",
    type: "BUTLER",
    status: "COMPLETED",
    details: "Order for: Ice Bucket",
    roomNumber: "101",
    timestamp: Date.now() - 3600000,
    confirmedAt: Date.now() - 3500000,
    completedAt: Date.now() - 3400000,
  },
  {
    id: "h4",
    type: "POOL",
    status: "PENDING",
    details: "Order for: Fresh Coconut",
    roomNumber: "888",
    timestamp: Date.now() - 900000,
  },
];

let hotelReviews: HotelReview[] = [];

let notifications: AppNotification[] = [
  {
    id: "n1",
    recipientId: "101",
    title: "Welcome",
    message: `Welcome to ${resortConfig.resortFullName}!`,
    type: "INFO",
    timestamp: Date.now() - 100000,
    isRead: false,
  },
];

// Service Chats Store: Key is `${roomNumber}_${serviceType}`
let serviceChats: Record<string, ChatMessage[]> = {};

// --- NOTIFICATIONS ---
export const getNotifications = async (
  recipientId: string,
): Promise<AppNotification[]> => {
  try {
    const dbNotifications = await apiClient.get<any[]>(
      `/notifications/recipient/${recipientId}`,
    );
    // Map database notifications to frontend format
    return dbNotifications.map((n) => ({
      id: n.id.toString(),
      recipientId: n.recipient_id,
      title: n.title,
      message: n.message,
      type: n.type,
      timestamp: new Date(n.created_at).getTime(),
      isRead: n.is_read,
    }));
  } catch (error) {
    logger.error("Failed to fetch notifications from API", { error });
    // Fallback to local mock data
    return notifications
      .filter((n) => n.recipientId === recipientId)
      .sort((a, b) => b.timestamp - a.timestamp);
  }
};

export const markNotificationRead = async (id: string): Promise<void> => {
  try {
    await apiClient.put(`/notifications/${id}/read`);
    // Update local state
    notifications = notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n,
    );
  } catch (error) {
    logger.error("Failed to mark notification as read", { error });
    // Fallback to local state
    notifications = notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n,
    );
  }
};

export const sendNotification = async (
  recipientId: string,
  title: string,
  message: string,
  type: "INFO" | "SUCCESS" | "WARNING" = "INFO",
): Promise<void> => {
  try {
    const dbNotification = await apiClient.post<any>("/notifications", {
      recipient_id: recipientId,
      title,
      message,
      type,
      is_read: false,
    });

    // Update local state
    const notif: AppNotification = {
      id: dbNotification.id.toString(),
      recipientId: dbNotification.recipient_id,
      title: dbNotification.title,
      message: dbNotification.message,
      type: dbNotification.type,
      timestamp: new Date(dbNotification.created_at).getTime(),
      isRead: dbNotification.is_read,
    };
    notifications = [notif, ...notifications];
  } catch (error) {
    logger.error("Failed to send notification via API", { error });
    // Fallback to local state
    const notif: AppNotification = {
      id: Date.now().toString() + Math.random(),
      recipientId,
      title,
      message,
      type,
      timestamp: Date.now(),
      isRead: false,
    };
    notifications = [notif, ...notifications];
  }
};

const notifyStaffByDepartment = async (
  department: string,
  title: string,
  message: string,
) => {
  const staff = users.filter(
    (u) =>
      u.role === UserRole.STAFF &&
      (u.department === department || u.department === "All"),
  );
  for (const s of staff) {
    await sendNotification(s.roomNumber, title, message, "INFO");
  }
};

// --- USERS ---
export const getUsers = async (): Promise<User[]> => {
  try {
    const dbUsers = await apiClient.get<any[]>("/users");

    const mapped = dbUsers.map((user) => ({
      id: user.id.toString(),
      firstName: user.first_name || undefined,
      lastName: user.last_name,
      fullName: user.full_name || undefined,
      roomNumber: user.room_number,
      password: user.password || undefined,
      villaType: user.villa_type || undefined,
      role: user.role as UserRole,
      department: "All" as Department, // Default, database doesn't have department field
      checkIn: user.check_in
        ? typeof user.check_in === "string"
          ? user.check_in
          : new Date(user.check_in).toISOString()
        : undefined,
      checkOut: user.check_out
        ? typeof user.check_out === "string"
          ? user.check_out
          : new Date(user.check_out).toISOString()
        : undefined,
      checkInCode: user.check_in_code || undefined,
      language: user.language ? normalizeLanguageCode(user.language) : undefined,
      notes: user.notes || undefined,
      updatedAt: user.updated_at
        ? new Date(user.updated_at).getTime()
        : undefined,
      currentLat: user.current_lat ? parseFloat(user.current_lat) : undefined,
      currentLng: user.current_lng ? parseFloat(user.current_lng) : undefined,
      locationUpdatedAt: user.location_updated_at
        ? new Date(user.location_updated_at).getTime()
        : undefined,
    }));

    // Update local cache
    users = mapped;
    return mapped;
  } catch (error) {
    logger.error("Failed to fetch users from API", { error });
    console.warn(
      "Falling back to mock users. This means users are NOT loaded from database!",
    );
    return users; // Fallback to mock data
  }
};

// Sync version for backward compatibility
export const getUsersSync = () => users;

export const updateUser = async (
  id: string,
  u: Partial<User>,
): Promise<User> => {
  try {
    const requestBody: any = {};

    if (u.firstName !== undefined) requestBody.first_name = u.firstName || null;
    if (u.lastName !== undefined) requestBody.last_name = u.lastName;
    if (u.fullName !== undefined) requestBody.full_name = u.fullName || null;
    if (u.password !== undefined) requestBody.password = u.password;
    if (u.roomNumber !== undefined) requestBody.room_number = u.roomNumber;
    if (u.villaType !== undefined) requestBody.villa_type = u.villaType || null;
    if (u.language !== undefined) requestBody.language = u.language || "en";
    if (u.notes !== undefined) requestBody.notes = u.notes || null;
    if (u.checkIn !== undefined) requestBody.check_in = u.checkIn || null;
    if (u.checkOut !== undefined) requestBody.check_out = u.checkOut || null;
    if (u.department !== undefined) requestBody.department = u.department; // Add department
    if (u.vehicleType !== undefined) requestBody.vehicle_type = u.vehicleType; // Add vehicle_type

    console.log("Updating user via API - ID:", id);
    console.log("Updating user via API - Request Body:", requestBody);

    const dbUser = await apiClient.put<any>(`/users/${id}`, requestBody);

    // If response is null but request was successful, use request body to construct user
    if (!dbUser) {
      console.warn(
        "API returned null response, constructing user from request body and existing data",
      );
      const existingUser = users.find((user) => user.id === id);
      const updatedUser: User = {
        id: id,
        firstName: u.firstName !== undefined ? u.firstName : existingUser?.firstName,
        lastName:
          u.lastName !== undefined
            ? u.lastName
            : existingUser?.lastName || "",
        fullName: u.fullName !== undefined ? u.fullName : existingUser?.fullName,
        roomNumber:
          u.roomNumber !== undefined
            ? u.roomNumber
            : existingUser?.roomNumber || "",
        password: existingUser?.password || undefined,
        villaType:
          u.villaType !== undefined
            ? u.villaType
            : existingUser?.villaType,
        role: existingUser?.role || ("GUEST" as UserRole),
        department: u.department !== undefined ? u.department : existingUser?.department || "All", // Update department
        checkIn:
          u.checkIn !== undefined ? u.checkIn : existingUser?.checkIn,
        checkOut:
          u.checkOut !== undefined ? u.checkOut : existingUser?.checkOut,
        language:
          u.language !== undefined ? u.language : existingUser?.language,
        notes: u.notes !== undefined ? u.notes : existingUser?.notes,
        vehicleType: u.vehicleType !== undefined ? u.vehicleType : existingUser?.vehicleType, // Update vehicle_type
      };

      const existingIndex = users.findIndex((user) => user.id === id);
      if (existingIndex >= 0) {
        users[existingIndex] = updatedUser;
      } else {
        users = [updatedUser, ...users];
      }

      console.log(
        "User updated in local cache (from request body):",
        updatedUser,
      );
      return updatedUser;
    }

    // Update local cache
    const updatedUser: User = {
      id: dbUser.id ? dbUser.id.toString() : id,
      firstName: dbUser.first_name !== undefined ? (dbUser.first_name || undefined) : u.firstName,
      lastName:
        dbUser.last_name !== undefined
          ? dbUser.last_name
          : u.lastName !== undefined
            ? u.lastName
            : "",
      fullName: dbUser.full_name !== undefined ? (dbUser.full_name || undefined) : u.fullName,
      roomNumber:
        dbUser.room_number !== undefined
          ? dbUser.room_number
          : u.roomNumber !== undefined
            ? u.roomNumber
            : "",
      password: dbUser.password || undefined,
      villaType:
        dbUser.villa_type !== undefined
          ? dbUser.villa_type
          : u.villaType !== undefined
            ? u.villaType
            : undefined,
      role: dbUser.role
        ? (dbUser.role as UserRole)
        : users.find((user) => user.id === id)?.role || ("GUEST" as UserRole),
      department: dbUser.department
        ? (dbUser.department as Department)
        : u.department !== undefined
          ? u.department
          : "All", // Map department
      checkIn: dbUser.check_in
        ? typeof dbUser.check_in === "string"
          ? dbUser.check_in
          : new Date(dbUser.check_in).toISOString()
        : u.checkIn !== undefined
          ? u.checkIn
          : undefined,
      checkOut: dbUser.check_out
        ? typeof dbUser.check_out === "string"
          ? dbUser.check_out
          : new Date(dbUser.check_out).toISOString()
        : u.checkOut !== undefined
          ? u.checkOut
          : undefined,
      language:
        dbUser.language !== undefined
          ? dbUser.language
          : u.language !== undefined
            ? u.language
            : undefined,
      notes:
        dbUser.notes !== undefined
          ? dbUser.notes
          : u.notes !== undefined
            ? u.notes
            : undefined,
      vehicleType:
        dbUser.vehicle_type !== undefined // Map vehicle_type
          ? dbUser.vehicle_type
          : u.vehicleType !== undefined
            ? u.vehicleType
            : undefined,
    };

    const existingIndex = users.findIndex((user) => user.id === id);
    if (existingIndex >= 0) {
      users[existingIndex] = updatedUser;
    } else {
      users = [updatedUser, ...users];
    }

    return updatedUser;
  } catch (error: any) {
    logger.error("Failed to update user via API", {
      error,
      details: {
        message: error?.message,
        response: error?.response,
        status: error?.response?.status,
        body: error?.response?.body,
      }
    });
    throw error;
  }
};

// Update driver heartbeat (last seen timestamp)
export const updateDriverHeartbeat = async (userId: string): Promise<void> => {
  try {
    await apiClient.put(`/users/${userId}`, {});
  } catch (error) {
    // Silently fail - heartbeat is not critical
  }
};

// Mark driver as offline when they logout
export const markDriverOffline = async (userId: string): Promise<void> => {
  try {
    await apiClient.post(`/users/${userId}/offline`, {});
  } catch (error) {
    logger.error("[Logout] Failed to mark driver offline", { error, userId });
  }
};

// Set driver online status to 10 hours from now (for first login)
export const setDriverOnlineFor10Hours = async (
  userId: string,
): Promise<void> => {
  try {
    await apiClient.post(`/users/${userId}/online-10hours`, {});
  } catch (error: any) {
    logger.error("[First Login] Failed to set driver online for 10 hours", { error, userId });
    // Silently fail - should still proceed even if this fails
  }
};

// Update driver location (GPS coordinates)
export const updateDriverLocation = async (
  userId: string,
  lat: number,
  lng: number,
): Promise<void> => {
  try {
    await apiClient.put(`/users/${userId}/location`, { lat, lng });
  } catch (error) {
    // Silently fail - location update is not critical for app functionality
  }
};

// Get all drivers with their current locations
export const getDriversWithLocations = async (): Promise<User[]> => {
  try {
    const dbDrivers = await apiClient.get<any[]>("/users/drivers/locations");
    return dbDrivers.map((user) => ({
      id: user.id.toString(),
      firstName: user.first_name || undefined,
      lastName: user.last_name,
      fullName: user.full_name || undefined,
      roomNumber: user.room_number,
      password: user.password || undefined,
      villaType: user.villa_type || undefined,
      role: user.role as UserRole,
      department: "All" as Department,
      language: user.language ? normalizeLanguageCode(user.language) : undefined,
      notes: user.notes || undefined,
      updatedAt: user.updated_at
        ? new Date(user.updated_at).getTime()
        : undefined,
      currentLat: user.current_lat ? parseFloat(user.current_lat) : undefined,
      currentLng: user.current_lng ? parseFloat(user.current_lng) : undefined,
      locationUpdatedAt: user.location_updated_at
        ? new Date(user.location_updated_at).getTime()
        : undefined,
      vehicleType: user.vehicle_type || undefined,
    }));
  } catch (error) {
    logger.error("Failed to fetch drivers with locations", { error });
    // Fallback to regular getUsers and filter
    const allUsers = await getUsers();
    return allUsers.filter((u) => u.role === UserRole.DRIVER);
  }
};

export const updateUserLanguage = async (
  roomNumber: string,
  language: string,
): Promise<void> => {
  console.log("=== updateUserLanguage START ===");
  console.log("Parameters:", { roomNumber, language });

  try {
    // Get user by room number first
    console.log("Step 1: Fetching user by room number...");
    const user = await apiClient.get<any>(`/users/room/${roomNumber}`);
    console.log("Step 1: User found:", user);

    if (!user || !user.id) {
      const error = new Error("User not found or missing ID");
      console.error("Step 1: FAILED -", error.message, user);
      throw error;
    }

    console.log("Step 2: Updating user language via API...");
    console.log("Step 2: Request URL:", `/users/${user.id}`);
    console.log("Step 2: Request body:", { language });

    // Update user language in database
    const updatedUser = await apiClient.put(`/users/${user.id}`, { language });
    console.log("Step 2: SUCCESS - User updated:", updatedUser);
    console.log("Step 2: Updated language value:", updatedUser.language);

    // Verify the update
    if (updatedUser.language !== language) {
      console.warn(
        "WARNING: Language mismatch! Expected:",
        language,
        "Got:",
        updatedUser.language,
      );
    }

    // Update localStorage
    console.log("Step 3: Updating localStorage...");
    const savedUser = localStorage.getItem("furama_user");
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      parsedUser.language = language;
      localStorage.setItem("furama_user", JSON.stringify(parsedUser));
      console.log("Step 3: localStorage updated");
    }

    console.log("=== updateUserLanguage SUCCESS ===");
  } catch (error: any) {
    console.error("=== updateUserLanguage ERROR ===");
    console.error("Error type:", error.constructor.name);
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);

    // Try to get more details from fetch error
    if (error.response) {
      console.error("Response status:", error.response.status);
      console.error("Response body:", error.response.body);
    }

    // Fallback to localStorage
    console.log("Fallback: Updating localStorage only...");
    const savedUser = localStorage.getItem("furama_user");
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      parsedUser.language = language;
      localStorage.setItem("furama_user", JSON.stringify(parsedUser));
      console.log("Fallback: localStorage updated");
    }

    // Re-throw error so component can handle it
    throw error;
  }
};

// Guest Login Validation
export const loginGuest = (
  lastName: string,
  roomNumber: string,
): { success: boolean; user?: User; message?: string } => {
  const user = users.find(
    (u) =>
      u.lastName.toLowerCase() === lastName.toLowerCase() &&
      u.roomNumber.toLowerCase() === roomNumber.toLowerCase() &&
      u.role === UserRole.GUEST,
  );

  if (!user) {
    return {
      success: false,
      message: "Guest not found. Please check Room # and Last Name.",
    };
  }

  if (user.checkIn && user.checkOut) {
    const now = new Date();
    const checkIn = new Date(user.checkIn);
    const checkOut = new Date(user.checkOut);

    if (now < checkIn) {
      return {
        success: false,
        message: `Check-in time starts at ${checkIn.toLocaleString()}.`,
      };
    }
    if (now > checkOut) {
      return {
        success: false,
        message: "Your stay has expired. Please contact reception.",
      };
    }
  }

  return { success: true, user };
};

export const findUserByCredentials = (
  lastName: string,
  roomNumber: string,
): User | undefined => {
  // Legacy support
  return users.find(
    (u) =>
      u.lastName.toLowerCase() === lastName.toLowerCase() &&
      u.roomNumber.toLowerCase() === roomNumber.toLowerCase(),
  );
};

// --- LOCATIONS ---
export const getLocations = async (): Promise<Location[]> => {
  try {
    // console.log("Fetching locations from API...");
    const dbLocations = await apiClient.get<any[]>("/locations");
    // console.log("Locations API response:", dbLocations);

    const mappedLocations = dbLocations.map((loc) => ({
      id: loc.id.toString(),
      lat: parseFloat(loc.lat),
      lng: parseFloat(loc.lng),
      name: loc.name,
      type: loc.type as "VILLA" | "FACILITY" | "RESTAURANT",
    }));

    // console.log("Mapped locations:", mappedLocations);
    return mappedLocations;
  } catch (error) {
    logger.error("Failed to fetch locations from API", { error });
    console.warn(
      "Falling back to mock locations. This may cause location ID mismatches with room types from database!",
    );
    return locations; // Fallback to mock data
  }
};

// Sync version for backward compatibility (used by AdminPortal)
export const getLocationsSync = () => locations;

// --- ROOM TYPES ---
export const getRoomTypes = async (): Promise<RoomType[]> => {
  try {
    console.log("Fetching room types from API...");
    const dbRoomTypes = await apiClient.get<any[]>("/room-types");
    console.log("Room types API response:", dbRoomTypes);

    const mapped = dbRoomTypes.map((rt) => ({
      id: rt.id.toString(),
      name: rt.name,
      description: rt.description || undefined,
      locationId: rt.location_id ? rt.location_id.toString() : undefined,
      isVIP: rt.is_vip || false, // Map is_vip
    }));

    console.log("Mapped room types:", mapped);
    return mapped;
  } catch (error) {
    logger.error("Failed to fetch room types from API", { error });
    console.warn(
      "Falling back to mock room types. This means room types are NOT loaded from database!",
    );
    return roomTypes; // Fallback to mock data
  }
};

// --- ROOMS (Inventory) ---
export const getRooms = async (): Promise<Room[]> => {
  try {
    const dbRooms = await apiClient.get<any[]>("/rooms");
    return dbRooms.map((r) => ({
      id: r.id.toString(),
      number: r.number,
      typeId: r.type_id.toString(),
      status: r.status as "Available" | "Occupied" | "Maintenance",
    }));
  } catch (error) {
    logger.error("Failed to fetch rooms", { error });
    return rooms; // Fallback to mock data
  }
};

// Helper function to get current user language
const getCurrentLanguage = (): string => {
  try {
    const savedUser = localStorage.getItem("furama_user");
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      return normalizeLanguageCode(parsedUser.language) || "en";
    }
  } catch (error) {
    logger.error("Failed to get user language from localStorage", { error });
  }
  return "en";
};

// --- MENU ---
export const getMenu = async (
  categoryFilter?: "Dining" | "Spa" | "Pool" | "Butler",
): Promise<MenuItem[]> => {
  try {
    const language = getCurrentLanguage();
    console.log("Fetching menu items from API...", {
      language,
      categoryFilter,
    });
    const queryParams = new URLSearchParams();
    if (language) queryParams.append("language", language);
    if (categoryFilter) queryParams.append("category", categoryFilter);
    const queryString = queryParams.toString();
    const endpoint = `/menu-items${queryString ? `?${queryString}` : ""}`;
    const dbMenuItems = await apiClient.get<any[]>(endpoint);
    console.log("Menu items API response:", dbMenuItems);

    let filtered = dbMenuItems.map((item) => ({
      id: item.id.toString(),
      name: item.name,
      price: parseFloat(item.price),
      category: item.category as "Dining" | "Spa" | "Pool" | "Butler",
      description: item.description || undefined,
      translations: item.translations || undefined,
    }));

    if (categoryFilter) {
      filtered = filtered.filter((item) => item.category === categoryFilter);
    }

    console.log("Mapped menu items:", filtered);
    return filtered;
  } catch (error) {
    console.error("Failed to fetch menu items from API:", error);
    console.warn(
      "Falling back to mock menu data. This means menu items are NOT saved to database!",
    );
    // Fallback to mock data
    if (categoryFilter) {
      return menuItems.filter((item) => item.category === categoryFilter);
    }
    return menuItems;
  }
};

// Sync version for backward compatibility (used by AdminPortal)
export const getMenuSync = (
  categoryFilter?: "Dining" | "Spa" | "Pool" | "Butler",
) => {
  if (categoryFilter) {
    return menuItems.filter((item) => item.category === categoryFilter);
  }
  return menuItems;
};
// --- EVENTS ---
export const getEvents = async (): Promise<ResortEvent[]> => {
  try {
    const language = getCurrentLanguage();
    console.log("Fetching events from API...", { language });
    const queryParams = new URLSearchParams();
    if (language) queryParams.append("language", language);
    const queryString = queryParams.toString();
    const endpoint = `/resort-events${queryString ? `?${queryString}` : ""}`;
    const dbEvents = await apiClient.get<any[]>(endpoint);
    console.log("Events API response:", dbEvents);

    const mapped = dbEvents.map((event) => ({
      id: event.id.toString(),
      title: event.title,
      date: event.date,
      time: event.time,
      location: event.location,
      description: event.description || undefined,
    }));

    console.log("Mapped events:", mapped);
    return mapped;
  } catch (error) {
    console.error("Failed to fetch events from API:", error);
    console.warn(
      "Falling back to mock events. This means events are NOT loaded from database!",
    );
    return events; // Fallback to mock data
  }
};

// Sync version for backward compatibility (used by AdminPortal)
export const getEventsSync = () => events;

// --- PROMOTIONS ---
export const getPromotions = async (): Promise<Promotion[]> => {
  try {
    const language = getCurrentLanguage();
    console.log("Fetching promotions from API...", { language });
    const queryParams = new URLSearchParams();
    if (language) queryParams.append("language", language);
    const queryString = queryParams.toString();
    const endpoint = `/promotions${queryString ? `?${queryString}` : ""}`;
    const dbPromotions = await apiClient.get<any[]>(endpoint);
    // console.log("Promotions API response:", dbPromotions);

    const mapped = dbPromotions.map((promo) => ({
      id: promo.id.toString(),
      title: promo.title,
      description: promo.description || undefined,
      discount: promo.discount || undefined,
      validUntil: promo.valid_until || undefined,
      imageColor: promo.image_color || "bg-emerald-500",
      imageUrl: promo.image_url || undefined,
    }));

    // console.log("Mapped promotions:", mapped);
    return mapped;
  } catch (error) {
    console.error("Failed to fetch promotions from API:", error);
    console.warn(
      "Falling back to mock promotions. This means promotions are NOT loaded from database!",
    );
    return promotions; // Fallback to mock data
  }
};

// Sync version for backward compatibility (used by AdminPortal)
export const getPromotionsSync = () => promotions;

// --- KNOWLEDGE BASE (AI Training) ---
export const getKnowledgeBase = async (): Promise<KnowledgeItem[]> => {
  try {
    console.log("Fetching knowledge items from API...");
    const dbKnowledgeItems = await apiClient.get<any[]>("/knowledge-items");
    console.log("Knowledge items API response:", dbKnowledgeItems);

    const mapped = dbKnowledgeItems.map((item) => ({
      id: item.id.toString(),
      question: item.question,
      answer: item.answer,
    }));

    console.log("Mapped knowledge items:", mapped);
    // Update local cache
    knowledgeBase = mapped;
    return mapped;
  } catch (error) {
    console.error("Failed to fetch knowledge items from API:", error);
    console.warn(
      "Falling back to mock knowledge. This means knowledge items are NOT loaded from database!",
    );
    return knowledgeBase; // Fallback to mock data
  }
};

// Sync version for backward compatibility
export const getKnowledgeBaseSync = () => knowledgeBase;

// --- RIDE REQUESTS ---
/** Helper to match room numbers, even if they are merged like "101+205" */
const isRoomMatch = (requestRoom: string, targetRoom: string): boolean => {
  if (!requestRoom || !targetRoom) return false;
  if (requestRoom === targetRoom) return true;
  if (requestRoom.includes("+")) {
    return requestRoom.split("+").map(p => p.trim()).includes(targetRoom);
  }
  return false;
};

export const getRides = async (): Promise<RideRequest[]> => {
  try {
    // console.log("Fetching rides from API...");
    const dbRides = await apiClient.get<any[]>("/ride-requests");
    // console.log("Rides API response:", dbRides);

    const mapped = dbRides.map((r) => {
      // Handle timestamp: prefer timestamp (bigint), fallback to created_at, then Date.now()
      let reqTimestamp: number;
      if (r.timestamp && typeof r.timestamp === "number" && r.timestamp > 0) {
        reqTimestamp = r.timestamp;
      } else if (r.created_at) {
        const createdDate = new Date(r.created_at);
        reqTimestamp = isNaN(createdDate.getTime())
          ? Date.now()
          : createdDate.getTime();
      } else {
        // Fallback: use Date.now() if both are missing
        console.warn(
          `[getRides] Missing timestamp for ride ${r.id}, using Date.now()`,
          { timestamp: r.timestamp, created_at: r.created_at },
        );
        reqTimestamp = Date.now();
      }

      return {
        id: r.id.toString(),
        guestName: r.guest_name || r.guestName || "Guest",
        roomNumber: r.room_number || r.roomNumber,
        pickup: r.pickup,
        destination: r.destination,
        status: r.status as BuggyStatus,
        timestamp: reqTimestamp,
        driverId: r.driver_id ? r.driver_id.toString() : undefined,
        eta: r.eta || undefined,
        pickedUpAt: r.pick_timestamp
          ? new Date(r.pick_timestamp).getTime()
          : r.picked_up_at
            ? new Date(r.picked_up_at).getTime()
            : undefined,
        completedAt: r.drop_timestamp
          ? new Date(r.drop_timestamp).getTime()
          : r.completed_at
            ? new Date(r.completed_at).getTime()
            : undefined,
        confirmedAt: r.assigned_timestamp
          ? new Date(r.assigned_timestamp).getTime()
          : r.assigned_at
            ? new Date(r.assigned_at).getTime()
            : undefined,
        rating: r.rating || undefined,
        feedback: r.feedback || undefined,
        guestCount: r.guest_count ?? 1,
        notes: r.notes || undefined,
        isMerged: r.is_merged,
        segments: r.segments
          ? typeof r.segments === "string"
            ? JSON.parse(r.segments)
            : r.segments
          : undefined,
        mergedProgress: r.merged_progress ?? (r as any).mergedProgress ?? 0,
        mergedIntoId: r.merged_into_id ? r.merged_into_id.toString() : undefined,
      };
    });

    // console.log("Mapped rides:", mapped);
    // Update local cache
    rides = mapped;
    return mapped;
  } catch (error) {
    console.error("Failed to fetch rides from API:", error);
    console.warn(
      "Falling back to mock rides. This means rides are NOT loaded from database!",
    );
    // Return a NEW reference so setRides() never short-circuits React's
    // re-render via Object.is equality — otherwise the UI freezes silently
    // on transient API errors until F5.
    return [...rides];
  }
};

// Sync version for backward compatibility
export const getRidesSync = () => rides;

export const requestRide = async (
  guestName: string,
  roomNumber: string | null,
  pickup: string,
  destination: string,
  guestCount: number = 1,
  notes?: string,
  allowSplit?: boolean,
): Promise<RideRequest> => {
  try {
    const dbRide = await apiClient.post<any>("/ride-requests", {
      guest_name: guestName,
      room_number: roomNumber,
      pickup,
      destination,
      status: "SEARCHING",
      timestamp: Date.now(),
      guest_count: guestCount || 1,
      notes: notes || null,
      allow_split: allowSplit || false,
    });

    // Map database format to frontend format
    const ride: RideRequest = {
      id: dbRide.id.toString(),
      guestName: dbRide.guest_name,
      roomNumber: dbRide.room_number,
      pickup: dbRide.pickup,
      destination: dbRide.destination,
      status: dbRide.status as BuggyStatus,
      timestamp: dbRide.timestamp,
      driverId: dbRide.driver_id ? dbRide.driver_id.toString() : undefined,
      eta: dbRide.eta,
      guestCount: dbRide.guest_count ?? 1,
      notes: dbRide.notes || undefined,
    };

    // Update local cache immediately
    rides = [...rides, ride];

    return ride;
  } catch (error: any) {
    // Re-throw server-side business rule rejections — do not create a local fallback ride
    if (error?.response?.body?.errorCode === 'ROOM_RIDE_LIMIT_REACHED') {
      throw error;
    }
    console.error("Failed to request ride:", error);
    // Fallback to local for network/server errors only
    const newRide: RideRequest = {
      id: Date.now().toString(),
      guestName,
      roomNumber: roomNumber ?? '',
      pickup,
      destination: destination || 'TBD',
      status: BuggyStatus.SEARCHING,
      timestamp: Date.now(),
      guestCount: guestCount || 1,
      notes: notes || undefined,
    };
    rides = [...rides, newRide];
    return newRide;
  }
};

// Driver creates ride manually (e.g. walk-in guest)
export const createManualRide = async (
  driverId: string,
  roomNumber: string,
  pickup: string,
  destination: string,
  guestCount: number = 1,
): Promise<RideRequest> => {
  try {
    // Try to find guest name if room number exists
    const allUsers = await getUsers().catch(() => getUsersSync());
    const guest = allUsers.find(
      (u) => u.roomNumber === roomNumber && u.role === UserRole.GUEST,
    );
    const guestName = guest
      ? guest.lastName
      : roomNumber
        ? `Guest ${roomNumber}`
        : "Walk-in Guest";

    const requestBody = {
      guest_name: guestName,
      room_number: roomNumber || null,
      pickup,
      destination,
      status: "ASSIGNED", // Directly assigned to the driver
      driver_id: parseInt(driverId) || null,
      timestamp: Date.now(),
      eta: 0, // Assume driver is there
      guest_count: guestCount || 1,
    };

    const dbRide = await apiClient.post<any>("/ride-requests", requestBody);

    const mappedRide: RideRequest = {
      id: dbRide.id.toString(),
      guestName: dbRide.guest_name,
      roomNumber: dbRide.room_number,
      pickup: dbRide.pickup,
      destination: dbRide.destination,
      status: dbRide.status as BuggyStatus,
      timestamp:
        dbRide.timestamp ||
        (dbRide.created_at
          ? new Date(dbRide.created_at).getTime()
          : Date.now()),
      driverId: dbRide.driver_id ? dbRide.driver_id.toString() : driverId,
      eta: dbRide.eta || 0,
      guestCount: dbRide.guest_count || 1,
      notes: dbRide.notes || undefined,
    };

    // Update local cache
    rides = [mappedRide, ...rides];
    return mappedRide;
  } catch (error: any) {
    logger.error("Failed to create manual ride via API", {
      message: error?.message,
      status: error?.response?.status,
    });
    // Fallback to local state
    const allUsers = getUsersSync();
    const guest = allUsers.find(
      (u) => u.roomNumber === roomNumber && u.role === UserRole.GUEST,
    );
    const guestName = guest
      ? guest.lastName
      : roomNumber
        ? `Guest ${roomNumber}`
        : "Walk-in Guest";

    const newRide: RideRequest = {
      id: Date.now().toString(),
      guestName: guestName,
      roomNumber: roomNumber || "Walk-in",
      pickup,
      destination,
      status: BuggyStatus.ASSIGNED,
      driverId: driverId,
      timestamp: Date.now(),
      eta: 0,
      guestCount: guestCount || 1,
    };

    rides = [...rides, newRide];
    throw error; // Re-throw để component có thể handle error
  }
};

export const getRideById = async (
  rideId: string,
): Promise<RideRequest | null> => {
  try {
    const dbRide = await apiClient.get<any>(`/ride-requests/${rideId}`);

    // Map database format to frontend format
    let reqTimestamp: number;
    if (
      dbRide.timestamp &&
      typeof dbRide.timestamp === "number" &&
      dbRide.timestamp > 0
    ) {
      reqTimestamp = dbRide.timestamp;
    } else if (dbRide.created_at) {
      const createdDate = new Date(dbRide.created_at);
      reqTimestamp = isNaN(createdDate.getTime())
        ? Date.now()
        : createdDate.getTime();
    } else {
      reqTimestamp = Date.now();
    }

    return {
      id: dbRide.id.toString(),
      guestName: dbRide.guest_name || dbRide.guestName || "Guest",
      roomNumber: dbRide.room_number || dbRide.roomNumber,
      pickup: dbRide.pickup,
      destination: dbRide.destination,
      status: dbRide.status as BuggyStatus,
      timestamp: reqTimestamp,
      driverId: dbRide.driver_id ? dbRide.driver_id.toString() : undefined,
      eta: dbRide.eta || undefined,
      pickedUpAt: dbRide.pick_timestamp
        ? new Date(dbRide.pick_timestamp).getTime()
        : dbRide.picked_up_at
          ? new Date(dbRide.picked_up_at).getTime()
          : undefined,
      completedAt: dbRide.drop_timestamp
        ? new Date(dbRide.drop_timestamp).getTime()
        : dbRide.completed_at
          ? new Date(dbRide.completed_at).getTime()
          : undefined,
      confirmedAt: dbRide.assigned_timestamp
        ? new Date(dbRide.assigned_timestamp).getTime()
        : dbRide.assigned_at
          ? new Date(dbRide.assigned_at).getTime()
          : undefined,
      rating: dbRide.rating || undefined,
      feedback: dbRide.feedback || undefined,
      guestCount: dbRide.guest_count ?? 1,
      notes: dbRide.notes || undefined,
      vehicleNumber: dbRide.vehicle_number || undefined,
      isMerged: dbRide.is_merged,
      segments: dbRide.segments
        ? typeof dbRide.segments === "string"
          ? JSON.parse(dbRide.segments)
          : dbRide.segments
        : undefined,
      mergedProgress: dbRide.merged_progress ?? 0,
      mergedIntoId: dbRide.merged_into_id ? dbRide.merged_into_id.toString() : undefined,
    };
  } catch (error) {
    console.error("Failed to get ride by id:", error);
    return null;
  }
};

export const updateRideNotes = async (
  rideId: string,
  notes: string,
): Promise<void> => {
  try {
    const updateData: any = {
      notes: notes || null,
    };

    console.log("Updating ride notes via API - Ride ID:", rideId);
    console.log("Updating ride notes via API - Update Data:", updateData);

    await apiClient.put<any>(`/ride-requests/${rideId}`, updateData);

    console.log("Ride notes updated successfully");
  } catch (error) {
    console.error("Failed to update ride notes:", error);
    throw error;
  }
};

export const updateRideStatus = async (
  rideId: string,
  status: BuggyStatus,
  driverId?: string,
  eta?: number,
): Promise<void> => {
  try {
    const ride = rides.find((r) => r.id === rideId);
    if (!ride) {
      console.warn(
        `Ride ${rideId} not found in local cache, but will attempt API update anyway`,
      );
    }

    const updateData: any = {
      status: status,
    };

    if (driverId !== undefined) {
      updateData.driver_id = parseInt(driverId) || null;
    }
    if (eta !== undefined) {
      updateData.eta = eta;
    }

    const dbRide = await apiClient.put<any>(
      `/ride-requests/${rideId}`,
      updateData,
    );

    // Guard against null/204 response
    if (!dbRide) {
      // API returned empty — update local cache from known values only
      const existingIndex = rides.findIndex((r) => r.id === rideId);
      if (existingIndex >= 0) {
        rides = rides.map((r) => r.id === rideId ? { ...r, status, ...(driverId !== undefined && { driverId }), ...(eta !== undefined && { eta }) } : r);
      }
      return;
    }

    // Map database response to frontend format
    // Handle timestamp: prefer timestamp (bigint), fallback to created_at, then existing ride timestamp, then Date.now()
    let reqTimestamp: number;
    if (
      dbRide.timestamp &&
      typeof dbRide.timestamp === "number" &&
      dbRide.timestamp > 0
    ) {
      reqTimestamp = dbRide.timestamp;
    } else if (dbRide.created_at) {
      const createdDate = new Date(dbRide.created_at);
      reqTimestamp = isNaN(createdDate.getTime())
        ? ride?.timestamp || Date.now()
        : createdDate.getTime();
    } else {
      reqTimestamp = ride?.timestamp || Date.now();
    }

    const updatedRide: RideRequest = {
      id: dbRide.id.toString(),
      guestName: dbRide.guest_name || ride?.guestName || "Guest",
      roomNumber: dbRide.room_number || ride?.roomNumber || "",
      pickup: dbRide.pickup || ride?.pickup || "",
      destination: dbRide.destination || ride?.destination || "",
      status: dbRide.status as BuggyStatus,
      timestamp: reqTimestamp,
      driverId: dbRide.driver_id
        ? dbRide.driver_id.toString()
        : driverId || ride?.driverId,
      eta:
        dbRide.eta !== undefined
          ? dbRide.eta
          : eta !== undefined
            ? eta
            : ride?.eta,
      pickedUpAt: dbRide.pick_timestamp
        ? new Date(dbRide.pick_timestamp).getTime()
        : dbRide.picked_up_at
          ? new Date(dbRide.picked_up_at).getTime()
          : status === BuggyStatus.ON_TRIP && !ride?.pickedUpAt
            ? Date.now()
            : ride?.pickedUpAt,
      completedAt: dbRide.drop_timestamp
        ? new Date(dbRide.drop_timestamp).getTime()
        : dbRide.completed_at
          ? new Date(dbRide.completed_at).getTime()
          : status === BuggyStatus.COMPLETED && !ride?.completedAt
            ? Date.now()
            : ride?.completedAt,
      confirmedAt: dbRide.assigned_timestamp
        ? new Date(dbRide.assigned_timestamp).getTime()
        : dbRide.assigned_at
          ? new Date(dbRide.assigned_at).getTime()
          : status === BuggyStatus.ASSIGNED && !ride?.confirmedAt
            ? Date.now()
            : status === BuggyStatus.ASSIGNED && ride?.confirmedAt
              ? ride.confirmedAt
              : ride?.confirmedAt || undefined,
      rating: dbRide.rating || ride?.rating,
      feedback: dbRide.feedback || ride?.feedback,
      guestCount: dbRide.guest_count ?? ride?.guestCount ?? 1,
      notes: dbRide.notes ?? ride?.notes,
      isMerged: dbRide.is_merged ?? ride?.isMerged,
      segments: dbRide.segments
        ? typeof dbRide.segments === "string"
          ? JSON.parse(dbRide.segments)
          : dbRide.segments
        : ride?.segments,
      mergedProgress: dbRide.merged_progress ?? ride?.mergedProgress ?? 0,
      mergedIntoId: dbRide.merged_into_id
        ? dbRide.merged_into_id.toString()
        : ride?.mergedIntoId,
    };

    // Update local cache
    const existingIndex = rides.findIndex((r) => r.id === rideId);
    if (existingIndex >= 0) {
      rides = rides.map((r) => (r.id === rideId ? updatedRide : r));
    } else {
      // Add to cache if not found
      rides = [updatedRide, ...rides];
    }

    // Notify Guest of status change (only if we have room number)
    const roomNumber = updatedRide.roomNumber || ride?.roomNumber;
    if (roomNumber) {
      if (status === BuggyStatus.ASSIGNED) {
        sendNotification(
          roomNumber,
          "Buggy Assigned",
          `A driver is on the way. ETA: ${eta} mins.`,
          "SUCCESS",
        );
      } else if (status === BuggyStatus.ARRIVING) {
        sendNotification(
          roomNumber,
          "Buggy Arriving",
          `Your buggy has arrived at ${updatedRide.pickup}.`,
          "INFO",
        );
      } else if (status === BuggyStatus.COMPLETED) {
        sendNotification(
          roomNumber,
          "Ride Completed",
          `You have arrived at ${updatedRide.destination === 'TBD' ? 'your destination' : updatedRide.destination}. Have a nice day!`,
          "SUCCESS",
        );
      }
    }
  } catch (error: any) {
    console.error("Failed to update ride status via API:", error);
    console.error("Error details:", {
      message: error?.message,
      response: error?.response,
      status: error?.response?.status,
      body: error?.response?.body,
    });
    console.warn(
      "Falling back to local mock data. Ride status will NOT be updated in database!",
    );
    // Fallback to local state
    const ride = rides.find((r) => r.id === rideId);
    if (!ride) return;

    rides = rides.map((r) => {
      if (r.id === rideId) {
        const updatedRide = {
          ...r,
          status,
          driverId: driverId || r.driverId,
          eta: eta !== undefined ? eta : r.eta,
        };

        if (
          (status === BuggyStatus.ASSIGNED ||
            status === BuggyStatus.ARRIVING) &&
          !updatedRide.confirmedAt
        ) {
          updatedRide.confirmedAt = Date.now();
        }
        if (status === BuggyStatus.ON_TRIP && !updatedRide.pickedUpAt) {
          updatedRide.pickedUpAt = Date.now();
        }
        if (status === BuggyStatus.COMPLETED && !updatedRide.completedAt) {
          updatedRide.completedAt = Date.now();
        }

        return updatedRide;
      }
      return r;
    });

    // Notify Guest of status change
    if (status === BuggyStatus.ASSIGNED) {
      sendNotification(
        ride.roomNumber,
        "Buggy Assigned",
        `A driver is on the way. ETA: ${eta} mins.`,
        "SUCCESS",
      );
    } else if (status === BuggyStatus.ARRIVING) {
      sendNotification(
        ride.roomNumber,
        "Buggy Arriving",
        `Your buggy has arrived at ${ride.pickup}.`,
        "INFO",
      );
    } else if (status === BuggyStatus.COMPLETED) {
      sendNotification(
        ride.roomNumber,
        "Ride Completed",
        `You have arrived at ${ride.destination === 'TBD' ? 'your destination' : ride.destination}. Have a nice day!`,
        "SUCCESS",
      );
    }
    throw error; // Re-throw để component có thể handle error
  }
};

export const updateRide = async (
  ride: Partial<RideRequest> & { id: string },
): Promise<RideRequest> => {
  try {
    const { id, ...updateData } = ride;

    const requestBody: any = {};
    if (updateData.guestName !== undefined)
      requestBody.guest_name = updateData.guestName;
    if (updateData.roomNumber !== undefined)
      requestBody.room_number = updateData.roomNumber;
    if (updateData.pickup !== undefined) requestBody.pickup = updateData.pickup;
    if (updateData.destination !== undefined)
      requestBody.destination = updateData.destination;
    if (updateData.status !== undefined) requestBody.status = updateData.status;
    if (updateData.driverId !== undefined)
      requestBody.driver_id = updateData.driverId ? parseInt(updateData.driverId, 10) || null : null;
    if (updateData.eta !== undefined) requestBody.eta = updateData.eta;
    if (updateData.guestCount !== undefined)
      requestBody.guest_count = updateData.guestCount;
    if (updateData.notes !== undefined) requestBody.notes = updateData.notes;
    if (updateData.timestamp !== undefined)
      requestBody.timestamp = updateData.timestamp;
    if (updateData.isMerged !== undefined)
      requestBody.is_merged = updateData.isMerged;
    if (updateData.segments !== undefined)
      requestBody.segments = JSON.stringify(updateData.segments);
    if (updateData.mergedProgress !== undefined)
      requestBody.merged_progress = updateData.mergedProgress;
    if (updateData.mergedIntoId !== undefined)
      requestBody.merged_into_id = updateData.mergedIntoId ? parseInt(updateData.mergedIntoId) : null;

    const dbRide = await apiClient.put<any>(
      `/ride-requests/${id}`,
      requestBody,
    );

    if (!dbRide) {
      throw new Error(`API returned empty response for ride ${id}`);
    }

    // Normalize timestamp consistently with other mapping functions
    let reqTimestamp: number;
    if (dbRide.timestamp && typeof dbRide.timestamp === "number" && dbRide.timestamp > 0) {
      reqTimestamp = dbRide.timestamp;
    } else if (dbRide.created_at) {
      const createdDate = new Date(dbRide.created_at);
      reqTimestamp = isNaN(createdDate.getTime()) ? Date.now() : createdDate.getTime();
    } else {
      reqTimestamp = Date.now();
    }

    const updatedRide: RideRequest = {
      id: dbRide.id.toString(),
      guestName: dbRide.guest_name,
      roomNumber: dbRide.room_number,
      pickup: dbRide.pickup,
      destination: dbRide.destination,
      status: dbRide.status as BuggyStatus,
      timestamp: reqTimestamp,
      driverId: dbRide.driver_id ? dbRide.driver_id.toString() : undefined,
      eta: dbRide.eta,
      guestCount: dbRide.guest_count,
      notes: dbRide.notes,
      pickedUpAt: dbRide.pick_timestamp
        ? new Date(dbRide.pick_timestamp).getTime()
        : dbRide.picked_up_at ? new Date(dbRide.picked_up_at).getTime() : undefined,
      completedAt: dbRide.drop_timestamp
        ? new Date(dbRide.drop_timestamp).getTime()
        : dbRide.completed_at ? new Date(dbRide.completed_at).getTime() : undefined,
      confirmedAt: dbRide.assigned_timestamp
        ? new Date(dbRide.assigned_timestamp).getTime()
        : dbRide.assigned_at ? new Date(dbRide.assigned_at).getTime() : undefined,
      rating: dbRide.rating,
      feedback: dbRide.feedback,
      isMerged: dbRide.is_merged,
      segments: dbRide.segments
        ? typeof dbRide.segments === "string"
          ? JSON.parse(dbRide.segments)
          : dbRide.segments
        : undefined,
      mergedProgress: dbRide.merged_progress ?? 0,
      mergedIntoId: dbRide.merged_into_id ? dbRide.merged_into_id.toString() : undefined,
    };

    const existingIndex = rides.findIndex((r) => r.id === id);
    if (existingIndex >= 0) {
      rides[existingIndex] = { ...rides[existingIndex], ...updatedRide };
    } else {
      rides = [updatedRide, ...rides];
    }

    return updatedRide;
  } catch (error) {
    console.error(`Failed to update ride ${ride.id}:`, error);
    throw error;
  }
};

export const cancelRide = async (rideId: string): Promise<void> => {
  await apiClient.delete(`/ride-requests/${rideId}`);
  // Remove from local cache on success
  rides = rides.filter((r) => r.id !== rideId);
};

export const getActiveRideForUser = async (
  roomNumber: string,
): Promise<RideRequest | undefined> => {
  try {
    // Try to get active ride - API returns 404 if no active ride, which is OK
    const dbRide = await apiClient
      .get<any>(`/ride-requests/room/${roomNumber}/active`)
      .catch((error: any) => {
        // 404 means no active ride, which is fine
        if (
          error?.message?.includes("404") ||
          error?.message?.includes("not found")
        ) {
          return null;
        }
        throw error; // Re-throw other errors
      });

    if (!dbRide) {
      return undefined;
    }

    // Map database format to frontend format
    // Handle timestamp: prefer timestamp (bigint), fallback to created_at, then Date.now()
    let reqTimestamp: number;
    if (
      dbRide.timestamp &&
      typeof dbRide.timestamp === "number" &&
      dbRide.timestamp > 0
    ) {
      reqTimestamp = dbRide.timestamp;
    } else if (dbRide.created_at) {
      const createdDate = new Date(dbRide.created_at);
      reqTimestamp = isNaN(createdDate.getTime())
        ? Date.now()
        : createdDate.getTime();
    } else {
      reqTimestamp = Date.now();
    }

    return {
      id: dbRide.id.toString(),
      guestName: dbRide.guest_name,
      roomNumber: dbRide.room_number,
      pickup: dbRide.pickup,
      destination: dbRide.destination,
      status: dbRide.status as BuggyStatus,
      timestamp: reqTimestamp,
      driverId: dbRide.driver_id ? dbRide.driver_id.toString() : undefined,
      eta: dbRide.eta,
      confirmedAt: dbRide.assigned_timestamp
        ? new Date(dbRide.assigned_timestamp).getTime()
        : dbRide.assigned_at
          ? new Date(dbRide.assigned_at).getTime()
          : dbRide.status === "ASSIGNED" && dbRide.updated_at
            ? new Date(dbRide.updated_at).getTime()
            : undefined,
      pickedUpAt: dbRide.pick_timestamp
        ? new Date(dbRide.pick_timestamp).getTime()
        : dbRide.picked_up_at
          ? new Date(dbRide.picked_up_at).getTime()
          : undefined,
      completedAt: dbRide.drop_timestamp
        ? new Date(dbRide.drop_timestamp).getTime()
        : dbRide.completed_at
          ? new Date(dbRide.completed_at).getTime()
          : undefined,
      rating: dbRide.rating || undefined,
      feedback: dbRide.feedback || undefined,
      guestCount: dbRide.guest_count || 1,
      notes: dbRide.notes || undefined,
      vehicleNumber: dbRide.vehicle_number || undefined,
      isMerged: dbRide.is_merged,
      segments: dbRide.segments
        ? typeof dbRide.segments === "string"
          ? JSON.parse(dbRide.segments)
          : dbRide.segments
        : undefined,
      mergedProgress: dbRide.merged_progress ?? 0,
      mergedIntoId: dbRide.merged_into_id ? dbRide.merged_into_id.toString() : undefined,
    };
  } catch (error: any) {
    // 404 = no active ride, expected — skip logging. Log only real errors.
    const is404 = error?.message?.includes('404') || error?.message?.toLowerCase().includes('not found') || error?.response?.status === 404;
    if (!is404) console.error("Failed to get active ride:", error);
    // Fallback to local
    const localRide = rides.find(
      (r) => isRoomMatch(r.roomNumber, roomNumber) && r.status !== BuggyStatus.COMPLETED,
    );
    // Ensure confirmedAt is set for local rides if status is ASSIGNED/ARRIVING
    if (
      localRide &&
      (localRide.status === BuggyStatus.ASSIGNED ||
        localRide.status === BuggyStatus.ARRIVING) &&
      !localRide.confirmedAt
    ) {
      localRide.confirmedAt = Date.now();
    }
    return localRide;
  }
};

export const getRoomActiveCount = async (
  roomNumber: string,
): Promise<{ roomNumber: string; activeCount: number; limit: number; remaining: number }> => {
  try {
    return await apiClient.get(`/ride-requests/room/${roomNumber}/active-count`);
  } catch {
    // Fail open: if the endpoint is unreachable, report 0 so booking is not blocked
    return { roomNumber, activeCount: 0, limit: 3, remaining: 3 };
  }
};

// --- SERVICES ---
export const getServiceRequests = async (): Promise<ServiceRequest[]> => {
  try {
    const dbRequests = await apiClient.get<any[]>("/service-requests");
    const serviceReqs = dbRequests.map(mapServiceRequestToFrontend);

    // Also include buggy rides as service requests
    try {
      const dbRideRequests = await apiClient.get<any[]>("/ride-requests");
      const buggyReqs: ServiceRequest[] = dbRideRequests.map((r) => ({
        id: r.id.toString(),
        type: "BUGGY",
        status: r.status,
        details: `From ${r.pickup} to ${r.destination} (${r.guest_name || r.guestName})`,
        roomNumber: r.room_number || r.roomNumber,
        timestamp: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
        confirmedAt: r.assigned_at
          ? new Date(r.assigned_at).getTime()
          : r.status === "ASSIGNED" && r.updated_at
            ? new Date(r.updated_at).getTime()
            : undefined,
        assignedAt: r.assigned_at
          ? new Date(r.assigned_at).getTime()
          : r.status === "ASSIGNED" && r.updated_at
            ? new Date(r.updated_at).getTime()
            : undefined,
        pickedUpAt: r.picked_up_at
          ? new Date(r.picked_up_at).getTime()
          : r.status === "ON_TRIP" && r.updated_at
            ? new Date(r.updated_at).getTime()
            : undefined,
        arrivingAt: r.arriving_at
          ? new Date(r.arriving_at).getTime()
          : r.status === "ARRIVING" && r.updated_at
            ? new Date(r.updated_at).getTime()
            : undefined,
        completedAt: r.completed_at
          ? new Date(r.completed_at).getTime()
          : r.status === "COMPLETED" && r.updated_at
            ? new Date(r.updated_at).getTime()
            : undefined,
        rating: r.rating || undefined,
        feedback: r.feedback || undefined,
      }));
      return [...serviceReqs, ...buggyReqs];
    } catch (buggyError) {
      console.error("Failed to get buggy requests:", buggyError);
      return serviceReqs; // Return service requests only if buggy fails
    }
  } catch (error) {
    console.error("Failed to get service requests:", error);
    // Fallback to local - include buggy rides from local cache
    const buggyReqs: ServiceRequest[] = rides.map((r) => ({
      id: r.id,
      type: "BUGGY",
      status: r.status,
      details: `From ${r.pickup} to ${r.destination} (${r.guestName})`,
      roomNumber: r.roomNumber,
      timestamp: r.timestamp,
      confirmedAt: r.status === BuggyStatus.ASSIGNED ? r.timestamp : undefined,
      assignedAt: r.status === BuggyStatus.ASSIGNED ? r.timestamp : undefined,
      pickedUpAt: r.pickedUpAt,
      arrivingAt: r.status === BuggyStatus.ARRIVING ? r.timestamp : undefined,
      completedAt: r.completedAt,
      rating: r.rating,
      feedback: r.feedback,
    }));
    return [...serviceRequests, ...buggyReqs];
  }
};

export const addServiceRequest = async (
  req: ServiceRequest,
): Promise<ServiceRequest> => {
  try {
    // Prepare request body for API
    // Note: Database doesn't have items column, so we include items info in details
    const itemsInfo =
      req.items && req.items.length > 0
        ? `Items: ${req.items.map((i) => i.name).join(", ")}. `
        : "";
    const requestBody: any = {
      type: req.type,
      status: req.status || "PENDING",
      details: itemsInfo + req.details,
      room_number: req.roomNumber,
      timestamp: req.timestamp || Date.now(),
    };

    console.log("Adding service request via API - Input:", req);
    console.log("Adding service request via API - Request Body:", requestBody);

    const dbRequest = await apiClient.post<any>(
      "/service-requests",
      requestBody,
    );

    console.log(
      "Service request added successfully - API Response:",
      dbRequest,
    );

    const newRequest = mapServiceRequestToFrontend(dbRequest);

    // Update local state
    serviceRequests = [newRequest, ...serviceRequests];

    // Notify Guest
    sendNotification(
      req.roomNumber,
      "Order Received",
      `We have received your ${req.type.toLowerCase()} request.`,
      "INFO",
    );

    // Notify Staff of that Department
    const readableType = req.type.charAt(0) + req.type.slice(1).toLowerCase(); // Dining, Spa, etc.
    const staffMessage = newRequest.details
      ? `Room ${req.roomNumber}: ${newRequest.details}`
      : `Room ${req.roomNumber} has a new ${readableType} request.`;
    notifyStaffByDepartment(
      readableType,
      "New Service Request",
      staffMessage,
    );

    return newRequest;
  } catch (error: any) {
    console.error("Failed to add service request via API:", error);
    console.error("Error details:", {
      message: error?.message,
      response: error?.response,
      status: error?.response?.status,
      body: error?.response?.data || error?.response?.body,
    });

    // Re-throw error so component can handle it
    throw error;
  }
};

export const cancelServiceRequest = async (id: string): Promise<void> => {
  try {
    await apiClient.delete(`/service-requests/${id}`);

    // Remove from local cache
    serviceRequests = serviceRequests.filter((s) => s.id !== id);

    console.log("Service request cancelled successfully:", id);
  } catch (error) {
    console.error("Failed to cancel service request:", error);
    throw error;
  }
};

export const updateServiceStatus = async (
  id: string,
  status: "PENDING" | "CONFIRMED" | "COMPLETED",
): Promise<void> => {
  try {
    // Try to find request in local cache for notification purposes
    const req = serviceRequests.find((s) => s.id === id);

    const updateData: any = {
      status: status,
    };

    const dbRequest = await apiClient.put<any>(
      `/service-requests/${id}`,
      updateData,
    );

    // Map database response to frontend format
    const updatedRequest: ServiceRequest = {
      id: dbRequest.id.toString(),
      type: dbRequest.type,
      status: dbRequest.status,
      details: dbRequest.details || "",
      items: req?.items || [], // Keep items from original request if available
      roomNumber: dbRequest.room_number || req?.roomNumber || "",
      timestamp:
        dbRequest.timestamp ||
        (dbRequest.created_at
          ? new Date(dbRequest.created_at).getTime()
          : Date.now()),
      confirmedAt: dbRequest.confirmed_at
        ? new Date(dbRequest.confirmed_at).getTime()
        : req?.confirmedAt || undefined,
      completedAt: dbRequest.completed_at
        ? new Date(dbRequest.completed_at).getTime()
        : req?.completedAt || undefined,
      rating: dbRequest.rating || req?.rating || undefined,
      feedback: dbRequest.feedback || req?.feedback || undefined,
    };

    // Update local cache
    const existingIndex = serviceRequests.findIndex((s) => s.id === id);
    if (existingIndex >= 0) {
      serviceRequests[existingIndex] = updatedRequest;
    } else {
      serviceRequests = [updatedRequest, ...serviceRequests];
    }
    // Notify Guest of status change
    const roomNumber = updatedRequest.roomNumber;
    const requestType = updatedRequest.type.toLowerCase();
    if (status === "CONFIRMED") {
      sendNotification(
        roomNumber,
        "Order Confirmed",
        `Your ${requestType} request has been confirmed.`,
        "SUCCESS",
      );
    } else if (status === "COMPLETED") {
      sendNotification(
        roomNumber,
        "Order Completed",
        `Your ${requestType} service is complete.`,
        "SUCCESS",
      );
    }
  } catch (error: any) {
    console.error("Failed to update service request status via API:", error);
    console.error("Error details:", {
      message: error?.message,
      response: error?.response,
      status: error?.response?.status,
      body: error?.response?.body,
    });
    console.warn(
      "Falling back to local mock data. Service request status will NOT be updated in database!",
    );
    // Fallback to local state
    const req = serviceRequests.find((s) => s.id === id);
    if (!req) return;

    // Update with Timestamps
    serviceRequests = serviceRequests.map((s) => {
      if (s.id === id) {
        const updated = { ...s, status };
        if (status === "CONFIRMED" && !s.confirmedAt)
          updated.confirmedAt = Date.now();
        if (status === "COMPLETED" && !s.completedAt)
          updated.completedAt = Date.now();
        return updated;
      }
      return s;
    });

    // Notify Guest of status change
    if (status === "CONFIRMED") {
      sendNotification(
        req.roomNumber,
        "Order Confirmed",
        `Your ${req.type.toLowerCase()} request has been confirmed.`,
        "SUCCESS",
      );
    } else if (status === "COMPLETED") {
      sendNotification(
        req.roomNumber,
        "Order Completed",
        `Your ${req.type.toLowerCase()} service is complete.`,
        "SUCCESS",
      );
    }
    throw error; // Re-throw để component có thể handle error
  }
};

export const rateServiceRequest = async (
  id: string,
  rating: number,
  feedback: string,
  requestType?: string,
): Promise<void> => {
  try {
    console.log("=== rateServiceRequest START ===");
    console.log("Parameters:", { id, rating, feedback, requestType });

    // Determine if this is a ride request or service request based on type or by checking both
    const isRideRequest = requestType === "BUGGY";

    if (isRideRequest) {
      // Directly update ride request
      try {
        console.log("Updating ride request via API...");
        console.log("Request URL:", `/ride-requests/${id}`);
        console.log("Request body:", { rating, feedback });

        const updatedRide = await apiClient.put(`/ride-requests/${id}`, {
          rating,
          feedback,
        });
        console.log("SUCCESS - Ride request updated:", updatedRide);

        // Update local state
        const rideIdx = rides.findIndex((r) => r.id === id);
        if (rideIdx >= 0) {
          rides[rideIdx] = { ...rides[rideIdx], rating, feedback };
          console.log("Local cache updated for ride request");
        }
        console.log("=== rateServiceRequest SUCCESS ===");
        return;
      } catch (rideError: any) {
        console.error("Failed to update ride request via API:", rideError);
        // Fallback to local state
        const rideIdx = rides.findIndex((r) => r.id === id);
        if (rideIdx >= 0) {
          rides[rideIdx] = { ...rides[rideIdx], rating, feedback };
          console.log("Fallback: Updated local cache for ride request");
          return;
        }
        throw new Error(`Failed to rate ride request: ${rideError.message}`);
      }
    } else {
      // Try service request first, then ride request as fallback
      try {
        console.log("Attempting to update service request via API...");
        console.log("Request URL:", `/service-requests/${id}`);
        console.log("Request body:", { rating, feedback });

        const updatedRequest = await apiClient.put(`/service-requests/${id}`, {
          rating,
          feedback,
        });
        console.log("SUCCESS - Service request updated:", updatedRequest);

        // Update local state
        const serviceIdx = serviceRequests.findIndex((s) => s.id === id);
        if (serviceIdx >= 0) {
          serviceRequests[serviceIdx] = {
            ...serviceRequests[serviceIdx],
            rating,
            feedback,
          };
          console.log("Local cache updated for service request");
        }
        console.log("=== rateServiceRequest SUCCESS ===");
        return;
      } catch (serviceError: any) {
        console.log("Service request update failed, trying ride request...");
        console.log("Service error:", serviceError.message);

        // If not a service request, try ride request
        try {
          console.log("Attempting to update ride request via API...");
          console.log("Request URL:", `/ride-requests/${id}`);
          console.log("Request body:", { rating, feedback });

          const updatedRide = await apiClient.put(`/ride-requests/${id}`, {
            rating,
            feedback,
          });
          console.log("SUCCESS - Ride request updated:", updatedRide);

          // Update local state
          const rideIdx = rides.findIndex((r) => r.id === id);
          if (rideIdx >= 0) {
            rides[rideIdx] = { ...rides[rideIdx], rating, feedback };
            console.log("Local cache updated for ride request");
          }
          console.log("=== rateServiceRequest SUCCESS ===");
          return;
        } catch (rideError: any) {
          console.error("=== rateServiceRequest ERROR ===");
          console.error("Both service and ride request updates failed");
          console.error("Service error:", serviceError.message);
          console.error("Ride error:", rideError.message);

          // Fallback to local state
          const serviceIdx = serviceRequests.findIndex((s) => s.id === id);
          if (serviceIdx >= 0) {
            serviceRequests[serviceIdx] = {
              ...serviceRequests[serviceIdx],
              rating,
              feedback,
            };
            console.log("Fallback: Updated local cache for service request");
            return;
          }
          const rideIdx = rides.findIndex((r) => r.id === id);
          if (rideIdx >= 0) {
            rides[rideIdx] = { ...rides[rideIdx], rating, feedback };
            console.log("Fallback: Updated local cache for ride request");
            return;
          }

          throw new Error(
            `Failed to rate request: ${serviceError.message || rideError.message}`,
          );
        }
      }
    }
  } catch (error: any) {
    console.error("=== rateServiceRequest FATAL ERROR ===");
    console.error("Error:", error);
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);

    // Final fallback to local state
    const serviceIdx = serviceRequests.findIndex((s) => s.id === id);
    if (serviceIdx >= 0) {
      serviceRequests[serviceIdx] = {
        ...serviceRequests[serviceIdx],
        rating,
        feedback,
      };
      console.log("Final fallback: Updated local cache for service request");
      return;
    }
    const rideIdx = rides.findIndex((r) => r.id === id);
    if (rideIdx >= 0) {
      rides[rideIdx] = { ...rides[rideIdx], rating, feedback };
      console.log("Final fallback: Updated local cache for ride request");
      return;
    }

    throw error; // Re-throw để component có thể handle error
  }
};

// --- HOTEL REVIEWS ---
export const submitHotelReview = async (
  review: HotelReview,
  existingReviewId?: string,
): Promise<void> => {
  try {
    const requestBody = {
      room_number: review.roomNumber,
      guest_name: review.guestName,
      category_ratings: review.categoryRatings,
      average_rating: review.averageRating,
      comment: review.comment || null,
      timestamp: review.timestamp,
    };

    let dbReview: any;

    // If existing review ID is provided, update instead of create
    if (existingReviewId) {
      console.log("Updating hotel review via API...", existingReviewId, review);
      dbReview = await apiClient.put<any>(
        `/hotel-reviews/${existingReviewId}`,
        requestBody,
      );
      console.log("Hotel review updated successfully:", dbReview);
    } else {
      console.log("Submitting hotel review via API...", review);
      dbReview = await apiClient.post<any>("/hotel-reviews", requestBody);
      console.log("Hotel review submitted successfully:", dbReview);
    }

    // Update local cache
    const mappedReview: HotelReview = {
      id: dbReview.id.toString(),
      roomNumber: dbReview.room_number,
      guestName: dbReview.guest_name,
      categoryRatings:
        typeof dbReview.category_ratings === "string"
          ? JSON.parse(dbReview.category_ratings)
          : dbReview.category_ratings,
      averageRating: parseFloat(dbReview.average_rating),
      comment: dbReview.comment || undefined,
      timestamp: dbReview.timestamp,
    };

    // Update local cache (remove old review for this room, add new one)
    hotelReviews = hotelReviews.filter(
      (r) => r.roomNumber !== review.roomNumber,
    );
    hotelReviews.push(mappedReview);
  } catch (error: any) {
    console.error("Failed to submit/update hotel review via API:", error);
    console.error("Error details:", {
      message: error?.message,
      response: error?.response,
      status: error?.response?.status,
      body: error?.response?.body,
    });
    // Fallback to local storage
    hotelReviews = hotelReviews.filter(
      (r) => r.roomNumber !== review.roomNumber,
    );
    hotelReviews.push(review);
    throw error;
  }
};

export const getHotelReview = async (
  roomNumber: string,
): Promise<HotelReview | undefined> => {
  try {
    console.log("Fetching hotel review from API for room:", roomNumber);
    const dbReview = await apiClient
      .get<any>(`/hotel-reviews/room/${roomNumber}`)
      .catch(() => null);

    if (!dbReview) {
      // Check local cache as fallback
      return hotelReviews.find((r) => r.roomNumber === roomNumber);
    }

    const mappedReview: HotelReview = {
      id: dbReview.id.toString(),
      roomNumber: dbReview.room_number,
      guestName: dbReview.guest_name,
      categoryRatings:
        typeof dbReview.category_ratings === "string"
          ? JSON.parse(dbReview.category_ratings)
          : dbReview.category_ratings,
      averageRating: parseFloat(dbReview.average_rating),
      comment: dbReview.comment || undefined,
      timestamp: dbReview.timestamp,
    };

    // Update local cache
    hotelReviews = hotelReviews.filter((r) => r.roomNumber !== roomNumber);
    hotelReviews.push(mappedReview);

    return mappedReview;
  } catch (error) {
    console.error("Failed to fetch hotel review from API:", error);
    // Fallback to local cache
    return hotelReviews.find((r) => r.roomNumber === roomNumber);
  }
};

// Helper function to map database service request to frontend format
const mapServiceRequestToFrontend = (dbReq: any): ServiceRequest => {
  let items: MenuItem[] = [];
  try {
    if (dbReq.items) {
      items =
        typeof dbReq.items === "string" ? JSON.parse(dbReq.items) : dbReq.items;
    }
  } catch (e) {
    console.error("Failed to parse items:", e);
  }

  return {
    id: dbReq.id.toString(),
    type: dbReq.type,
    status: dbReq.status,
    details: dbReq.details || "",
    items: items,
    roomNumber: dbReq.room_number || dbReq.roomNumber,
    timestamp: dbReq.timestamp
      ? (typeof dbReq.timestamp === 'number' ? dbReq.timestamp : Number(dbReq.timestamp) || new Date(dbReq.timestamp).getTime())
      : dbReq.created_at
        ? new Date(dbReq.created_at).getTime()
        : Date.now(),
    rating: dbReq.rating ?? undefined,
    feedback: dbReq.feedback ?? undefined,
    confirmedAt: dbReq.confirmed_at
      ? new Date(dbReq.confirmed_at).getTime()
      : undefined,
    completedAt: dbReq.completed_at
      ? new Date(dbReq.completed_at).getTime()
      : undefined,
  };
};

// --- GUEST SPECIFIC DATA ---
export const getGuestHistory = async (
  roomNumber: string,
): Promise<ServiceRequest[]> => {
  try {
    const all = await getServiceRequests();
    return all.filter((req) => isRoomMatch(req.roomNumber, roomNumber));
  } catch (error) {
    console.error("Failed to get guest history:", error);
    return [];
  }
};

export const getActiveGuestOrders = async (
  roomNumber: string,
): Promise<ServiceRequest[]> => {
  try {
    const all = await getGuestHistory(roomNumber);
    return all.filter(
      (req) =>
        req.status === "PENDING" ||
        req.status === "CONFIRMED" ||
        req.status === "ARRIVING" ||
        req.status === "ASSIGNED" ||
        req.status === "ON_TRIP" ||
        req.status === "SEARCHING", // Buggy status
    );
  } catch (error) {
    console.error("Failed to get active guest orders:", error);
    return [];
  }
};

export const getCompletedGuestOrders = async (
  roomNumber: string,
): Promise<ServiceRequest[]> => {
  try {
    const all = await getGuestHistory(roomNumber);
    return all.filter((req) => req.status === "COMPLETED");
  } catch (error) {
    console.error("Failed to get completed guest orders:", error);
    return [];
  }
};

// --- SERVICE CHATS ---
// Helper function to map database chat message to frontend format
const mapChatMessageToFrontend = (dbMsg: any): ChatMessage => ({
  id: dbMsg.id.toString(),
  role: dbMsg.role === "model" ? "staff" : dbMsg.role, // Map 'model' to 'staff' for frontend
  text: dbMsg.text,
  timestamp: dbMsg.created_at ? new Date(dbMsg.created_at).getTime() : undefined,
});

const chatRoomPath = (roomNumber: string) =>
  encodeURIComponent(String(roomNumber).trim());

export const getServiceMessages = async (
  roomNumber: string,
  service: string,
): Promise<ChatMessage[]> => {
  try {
    // Get messages filtered by service type
    const dbMessages = await apiClient.get<any[]>(
      `/chat-messages/room/${chatRoomPath(roomNumber)}?service_type=${service}`,
    );
    return dbMessages.map(mapChatMessageToFrontend);
  } catch (error) {
    console.error("Failed to fetch service messages:", error);
    // Fallback to local cache
    const key = `${roomNumber}_${service}`;
    return serviceChats[key] || [];
  }
};

export const getAllChatMessages = async (
  roomNumber: string,
): Promise<ChatMessage[]> => {
  try {
    const dbMessages = await apiClient.get<any[]>(
      `/chat-messages/room/${chatRoomPath(roomNumber)}`,
    );
    return dbMessages.map((msg) => ({
      id: msg.id.toString(),
      role: msg.role,
      text: msg.text,
      timestamp: msg.created_at ? new Date(msg.created_at).getTime() : undefined,
      serviceType: msg.service_type,
      responseBlocks: msg.response_blocks || undefined,
    }));
  } catch (error) {
    console.error("Failed to fetch all chat messages:", error);
    return [];
  }
};

export const clearGuestMessages = async (roomNumber: string): Promise<void> => {
  await apiClient.delete(`/chat-messages/room/${encodeURIComponent(roomNumber)}`);
};

// Keep sync version for backward compatibility
let serviceChatsCache: Record<string, ChatMessage[]> = {};

export const getServiceMessagesSync = (
  roomNumber: string,
  service: string,
): ChatMessage[] => {
  const key = `${roomNumber}_${service}`;
  return serviceChatsCache[key] || serviceChats[key] || [];
};

export const getLastMessage = async (
  roomNumber: string,
  service: string,
): Promise<ChatMessage | undefined> => {
  try {
    const messages = await getServiceMessages(roomNumber, service);
    return messages.length > 0 ? messages[messages.length - 1] : undefined;
  } catch (error) {
    console.error("Failed to get last message:", error);
    // Fallback to sync version
    const key = `${roomNumber}_${service}`;
    const msgs = serviceChats[key];
    if (msgs && msgs.length > 0) {
      return msgs[msgs.length - 1];
    }
    return undefined;
  }
};

export const markServiceMessagesAsRead = async (
  roomNumber: string,
  service: string,
  messageId: number,
  userRole: "user" | "staff" | "driver",
): Promise<void> => {
  try {
    await apiClient.post(`/chat-messages/room/${chatRoomPath(roomNumber)}/mark-read`, {
      service_type: service,
      message_id: messageId,
      user_role: userRole,
    });
  } catch (error) {
    console.error("Failed to mark messages as read:", error);
  }
};

export const getServiceUnreadCount = async (
  roomNumber: string,
  service: string,
  userRole: "user" | "staff" | "driver",
): Promise<number> => {
  try {
    const response = await apiClient.get<{ unreadCount: number }>(
      `/chat-messages/room/${chatRoomPath(roomNumber)}/unread?service_type=${encodeURIComponent(service)}&user_role=${encodeURIComponent(userRole)}`,
    );
    if (response == null || typeof response !== "object") return 0;
    return response.unreadCount ?? 0;
  } catch (error) {
    console.error("Failed to get unread count:", error);
    return 0;
  }
};

export const getServiceBatchUnreadCounts = async (
  keys: string,
  userRole: "user" | "staff",
): Promise<Record<string, number>> => {
  try {
    const response = await apiClient.get<{ counts: Record<string, number> }>(
      `/chat-messages/unread/batch?keys=${encodeURIComponent(keys)}&user_role=${userRole}`,
    );
    return response.counts || {};
  } catch (error) {
    logger.error("[getServiceBatchUnreadCounts] Error:", error);
    return {};
  }
};

export const sendServiceMessage = async (
  roomNumber: string,
  service: string,
  text: string,
  senderRole: "user" | "staff" = "user",
  translatedText?: string,
  targetLanguage?: string,
): Promise<void> => {
  try {
    // Get user ID if available
    const savedUser = localStorage.getItem("furama_user");
    let userId: number | undefined;
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      userId = parsedUser.id ? parseInt(parsedUser.id) : undefined;
    }

    // Map frontend role to database role
    const dbRole = senderRole === "staff" ? "model" : "user";

    // Create message via API
    const dbMessage = await apiClient.post<any>("/chat-messages", {
      role: dbRole,
      text,
      user_id: userId || null,
      room_number: roomNumber,
      service_type: service, // Include service type
      translated_text: translatedText,
      target_language: targetLanguage,
    });

    // Update local cache
    const key = `${roomNumber}_${service}`;
    if (!serviceChatsCache[key]) serviceChatsCache[key] = [];
    serviceChatsCache[key] = [
      ...serviceChatsCache[key],
      mapChatMessageToFrontend(dbMessage),
    ];

    // Simulate Staff Response only if User sent message (for demo purposes)
    if (senderRole === "user") {
      setTimeout(async () => {
        const replies = [
          `Our ${service.toLowerCase()} team has received your message.`,
          "We are checking on that for you right now.",
          "Thank you, noted.",
          "A staff member will be with you shortly.",
        ];
        const randomReply = replies[Math.floor(Math.random() * replies.length)];

        try {
          const staffMessage = await apiClient.post<any>("/chat-messages", {
            role: "model",
            text: randomReply,
            user_id: null,
            room_number: roomNumber,
            service_type: service, // Include service type
          });

          // Update local cache
          serviceChatsCache[key] = [
            ...serviceChatsCache[key],
            mapChatMessageToFrontend(staffMessage),
          ];
        } catch (error) {
          console.error("Failed to send staff reply:", error);
        }
      }, 2500);
    }
  } catch (error) {
    console.error("Failed to send service message:", error);
    // Fallback to local behavior
    const key = `${roomNumber}_${service}`;
    if (!serviceChats[key]) serviceChats[key] = [];
    serviceChats[key] = [
      ...serviceChats[key],
      { id: Date.now().toString(), role: senderRole, text },
    ];
  }
};


// --- DRIVER SCHEDULE MANAGEMENT ---
export interface DriverSchedule {
  id?: number;
  driver_id: number;
  date: string; // YYYY-MM-DD format
  shift_start?: string | null; // HH:MM:SS format
  shift_end?: string | null; // HH:MM:SS format
  is_day_off?: boolean;
  notes?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

// Get all schedules for a driver
export const getDriverSchedules = async (driverId: string): Promise<DriverSchedule[]> => {
  try {
    const schedules = await apiClient.get<DriverSchedule[]>(`/driver-schedules/driver/${driverId}`);
    return schedules;
  } catch (error) {
    console.error("Failed to fetch driver schedules:", error);
    return [];
  }
};

// ─── Resort UI Config ─────────────────────────────────────────────────────────

export interface ResortUiConfigRow {
  id: number;
  resort_id: string;
  resort_name: string;
  resort_full_name: string;
  location_name: string;
  coordinates: { lat: number; lng: number };
  theme: { primary: string; secondary: string; accent: string };
  logo_url: string | null;
  favicon_url: string | null;
  app_id: string | null;
  app_name: string | null;
  guest_ui: Record<string, any>;
  service_menu: Record<string, any>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const getActiveResortUiConfig = async (): Promise<ResortUiConfigRow | null> => {
  try {
    return await apiClient.get<ResortUiConfigRow>('/resort-ui-config/active');
  } catch {
    return null;
  }
};
