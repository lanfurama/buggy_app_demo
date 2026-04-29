import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Car,
  Settings,
  Zap,
  Users,
  List,
  CheckCircle,
  MapPin,
  AlertCircle,
  X,
  Map as MapIcon,
  Loader2,
  Brain,
  ArrowRight,
  Clock,
  Search,
  Navigation,
  ZoomIn,
  ZoomOut,
  Plus,
  ChevronDown,
  Eye,
  EyeOff,
  Pencil,
  XCircle,
} from "lucide-react";
import SearchableLocationInput from "./driver/SearchableLocationInput";
import {
  getRides,
  getRidesSync,
  getUsers,
  getUsersSync,
  updateRideStatus,
  getServiceRequests,
  updateServiceStatus,
  requestRide,
  updateRide,
  cancelRide,
  setDriverOnlineFor10Hours,
  markDriverOffline,
} from "../services/dataService";
import { displayDestination } from "../utils/destinationDisplay";
import { formatFullDateTime } from "../utils/buggyTimeUtils";

function localeForReceptionDate(lang: string): string {
  switch (lang) {
    case "vi":
      return "vi-VN";
    case "ko":
      return "ko-KR";
    case "ja":
      return "ja-JP";
    case "zh":
      return "zh-CN";
    case "fr":
      return "fr-FR";
    case "ru":
      return "ru-RU";
    default:
      return "en-US";
  }
}
import {
  User,
  UserRole,
  RideRequest,
  BuggyStatus,
  Location,
  ServiceRequest,
  RouteSegment,
} from "../types";
import { apiClient } from "../services/apiClient";
import { useTranslation } from "../contexts/LanguageContext";
// Import extracted utilities
import {
  resolveLocationCoordinates as resolveLocationCoordinatesUtil,
  calculateDistance as calculateDistanceUtil,
  getMapPosition as getMapPositionUtil,
} from "./ReceptionPortal/utils/locationUtils";
import {
  getPendingRequestsCount as getPendingRequestsCountUtil,
  getActiveRidesCount as getActiveRidesCountUtil,
  getCompletedRidesTodayCount as getCompletedRidesTodayCountUtil,
  getTotalDriversCount as getTotalDriversCountUtil,
  getOnlineDriversCount as getOnlineDriversCountUtil,
  getOfflineDriversCount as getOfflineDriversCountUtil,
  getPendingServiceRequestsCount as getPendingServiceRequestsCountUtil,
  getConfirmedServiceRequestsCount as getConfirmedServiceRequestsCountUtil,
  getDepartmentForServiceType as getDepartmentForServiceTypeUtil,
} from "./ReceptionPortal/utils/rideHelpers";
import LeafletFallbackMap from "./ReceptionPortal/LeafletFallbackMap";
import { FleetDriverVehicleAssignmentPanel } from "./driver/FleetDriverVehicleAssignmentPanel";
import { CreateRideModal } from "./driver/CreateRideModal";
import {
  getDriverLocation as getDriverLocationUtil,
  resolveDriverCoordinates as resolveDriverCoordinatesUtil,
} from "./ReceptionPortal/utils/driverUtils";
import {
  canCombineRides as canCombineRidesUtil,
  calculateOptimalMergeRoute as calculateOptimalMergeRouteUtil,
} from "./ReceptionPortal/utils/mergeRideUtils";
import { useVehicleCapacity } from "./guest/BuggyRequest/hooks/useVehicleCapacity";
import {
  MobileFAB,
  MobileBottomTabBar,
  QuickRideShortcuts,
  MobileStatusBar,
  MobilePendingRideCard,
  MobileDriverSummary,
  SwipeableRideCard,
} from "./ReceptionPortal/mobile";

// Import extracted hooks
import { useFleetData } from "./ReceptionPortal/hooks/useFleetData";
import { useFleetConfig } from "./ReceptionPortal/hooks/useFleetConfig";
import { useGuestInfoCache } from "./ReceptionPortal/hooks/useGuestInfoCache";
import { useReportFilters } from "./ReceptionPortal/hooks/useReportFilters";
import { usePerformanceFilters } from "./ReceptionPortal/hooks/usePerformanceFilters";
import { useAutoAssign } from "./ReceptionPortal/hooks/useAutoAssign";
import { useMapManager } from "./ReceptionPortal/hooks/useMapManager";

// Import extracted components
import PortalHeader from "./ReceptionPortal/components/PortalHeader";
import ViewModeTabs from "./ReceptionPortal/components/ViewModeTabs";
import ReportsView from "./ReceptionPortal/views/ReportsView";
import PerformanceView from "./ReceptionPortal/views/PerformanceView";

// Import types
import {
  MAX_WAIT_TIME_MINUTES_OPTIONS,
  snapMaxWaitSecondsToAllowed,
  type ViewMode,
  type DriverViewMode,
  type DriverFilter,
} from "./ReceptionPortal/types";

interface ReceptionPortalProps {
  onLogout: () => void;
  user: User;
  embedded?: boolean; // If true, hide header and use embedded styling
  /** When set with embedded (e.g. Fleet tab), hide internal view tabs and split create vs dispatch. */
  embeddedFleetTab?: "create" | "monitor";
  /** Called after a ride is successfully created */
  onRideCreated?: () => void;
}

const ReceptionPortal: React.FC<ReceptionPortalProps> = ({
  onLogout,
  user,
  embedded = false,
  embeddedFleetTab,
  onRideCreated,
}) => {
  const { t, language } = useTranslation();
  const dateLocale = localeForReceptionDate(language);
  const maxVehicleCapacity = useVehicleCapacity();

  // --- Extracted hooks ---
  const {
    rides, setRides,
    users, setUsers,
    locations,
    serviceRequests, setServiceRequests,
    resortCenter,
    refreshData,
  } = useFleetData();

  const {
    fleetConfig, setFleetConfig,
    showFleetSettings, setShowFleetSettings,
  } = useFleetConfig();

  const autoAssignWaitMinutes = Math.max(
    1,
    Math.round(fleetConfig.maxWaitTimeBeforeAutoAssign / 60),
  );

  // View Mode: Switch between Buggy, Reports, and Performance
  const [viewMode, setViewMode] = useState<ViewMode>("BUGGY");

  // Driver View Mode State
  const [driverViewMode, setDriverViewMode] = useState<DriverViewMode>("LIST");
  const [driverFilter, setDriverFilter] = useState<DriverFilter>('ALL');
  const [pendingColumnSearch, setPendingColumnSearch] = useState("");
  const [driverColumnSearch, setDriverColumnSearch] = useState("");
  const [completedColumnSearch, setCompletedColumnSearch] = useState("");
  const [completedPage, setCompletedPage] = useState(1);
  const COMPLETED_PER_PAGE = 10;

  // Helper: Get online drivers count (defined before hooks that need it)
  const getOnlineDriversCount = useCallback((): number => {
    return getOnlineDriversCountUtil(users, rides);
  }, [users, rides]);

  // Guest info cache
  const { guestInfoCache, setGuestInfoCache, guestInfoCacheRef } = useGuestInfoCache(rides);

  // Report filters
  const reportFilters = useReportFilters(viewMode, users);

  // Performance filters
  const performanceFilters = usePerformanceFilters(viewMode, users);

  // Auto-assign
  const {
    showAIAssignment, setShowAIAssignment,
    aiAssignmentData, setAIAssignmentData,
    aiAssignmentProgress,
    currentTime,
    autoAssignCountdown,
    handleAutoAssign,
  } = useAutoAssign(
    rides, users, locations, fleetConfig, maxVehicleCapacity,
    setRides, setFleetConfig, getOnlineDriversCount,
  );

  // Map manager
  const { mapRef, mapInstance, mapError } = useMapManager(
    driverViewMode, driverFilter, users, rides, resortCenter, locations,
  );

  // Service AI Assignment Modal State
  const [showServiceAIAssignment, setShowServiceAIAssignment] = useState(false);
  const [serviceAIAssignmentData, setServiceAIAssignmentData] = useState<{
    status: "analyzing" | "matching" | "completed" | "error";
    pendingServices: ServiceRequest[];
    onlineStaff: User[];
    assignments: Array<{ staff: User; service: ServiceRequest; cost: number }>;
    errorMessage?: string;
  } | null>(null);

  // Pagination States for performance optimization
  const [pendingRidesLimit, setPendingRidesLimit] = useState(10);
  const [driverListLimit, setDriverListLimit] = useState(15);
  const [driverFleetMdUp, setDriverFleetMdUp] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 768px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setDriverFleetMdUp(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Create New Ride Modal State
  const [showCreateRideModal, setShowCreateRideModal] = useState(false);
  const [newRideData, setNewRideData] = useState({
    roomNumber: "",
    pickup: "",
    destination: "",
    guestName: "",
    guestCount: 1,
    notes: "",
  });
  const newRideRoomForLookupRef = useRef("");
  newRideRoomForLookupRef.current = newRideData.roomNumber;
  const createRideGuestLookupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const [pickupSearchQuery, setPickupSearchQuery] = useState("");
  const [destinationSearchQuery, setDestinationSearchQuery] = useState("");
  const [locationFilterType, setLocationFilterType] = useState<
    "ALL" | "RESTAURANT" | "FACILITY"
  >("ALL");
  const [locationModal, setLocationModal] = useState<{
    isOpen: boolean;
    type: "pickup" | "destination" | null;
  }>({ isOpen: false, type: null });
  const [isCreatingRide, setIsCreatingRide] = useState(false);

  // Merge Options Modal State
  const [showMergeModal, setShowMergeModal] = useState(false);

  // Manual Assign Modal State
  const [showManualAssignModal, setShowManualAssignModal] = useState(false);
  const [selectedRideForAssign, setSelectedRideForAssign] =
    useState<RideRequest | null>(null);

  // Detail Request Modal State
  const [showDetailRequestModal, setShowDetailRequestModal] = useState(false);
  const [selectedRideForDetail, setSelectedRideForDetail] =
    useState<RideRequest | null>(null);
  const [editingDetailDest, setEditingDetailDest] = useState(false);



  // Handle admin authentication and toggle driver status
  // Handle toggling driver status (Online <-> Offline) without auth
  const handleToggleDriverStatus = async (driver: User) => {
    if (!driver || !driver.id) return;

    // Check current status (using last heartbeat < 30s as online criteria)
    // We parse updatedAt to ensure correct date comparison
    const updatedAt = driver.updatedAt ? new Date(driver.updatedAt).getTime() : 0;
    const isOnline = updatedAt > 0 && (Date.now() - updatedAt < 30000);

    try {
      if (isOnline) {
        // Set Offline
        await markDriverOffline(driver.id);
      } else {
        // Set Online (10 hours)
        await setDriverOnlineFor10Hours(driver.id);
      }

      // Refresh users list
      const refreshedUsers = await getUsers().catch(() => getUsersSync());
      setUsers(refreshedUsers);
    } catch (error: any) {
      console.error("Error toggling driver status:", error);
      alert(error.message || t('rp_failed_update_driver_status'));
    }
  };

  // Manual ride merging functions
  const canCombineRides = (ride1: RideRequest, ride2: RideRequest): boolean => {
    return canCombineRidesUtil(ride1, ride2, maxVehicleCapacity);
  };

  const calculateOptimalMergeRoute = (
    ride1: RideRequest,
    ride2: RideRequest,
  ): {
    pickup: string;
    destination: string;
    routePath: string[];
    segments: RouteSegment[];
    isChainTrip: boolean;
  } => {
    return calculateOptimalMergeRouteUtil(
      ride1,
      ride2,
      resolveLocationCoordinates,
      calculateDistance
    );
  };

  const handleMergeRides = async (ride1Id: string, ride2Id: string) => {
    try {
      const ride1 = rides.find((r) => r.id === ride1Id);
      const ride2 = rides.find((r) => r.id === ride2Id);

      if (!ride1 || !ride2) {
        alert(t('rp_ride_not_found'));
        return;
      }

      if (!canCombineRides(ride1, ride2)) {
        alert(t('rp_cannot_merge_capacity'));
        return;
      }

      // Calculate optimal route for merged ride
      const optimalRoute = calculateOptimalMergeRoute(ride1, ride2);

      // Confirm with user
      const totalGuests = (ride1.guestCount || 1) + (ride2.guestCount || 1);
      const routePathDisplay = optimalRoute.routePath.join(" → ");
      const routeInfo = optimalRoute.isChainTrip
        ? `\n🔗 ${t('rp_chain_trip_optimal')}: ${routePathDisplay}`
        : `\n📍 Merged Route: ${routePathDisplay}`;

      // Build detailed route segments info
      const segmentsInfo = optimalRoute.segments
        .map((segment, idx) => {
          const onBoardInfo = segment.onBoard
            .map((g) => `Room #${g.roomNumber} (${g.name}, ${t('rp_pax_short').replace('{{n}}', String(g.count))})`)
            .join(", ");
          return `\n${idx + 1}. ${segment.from} → ${segment.to}\n   On Board: ${onBoardInfo || "Empty"}`;
        })
        .join("");

      const message =
        `🚐 ${t('rp_merge_rides')}\n\n` +
        `📋 ${t('rp_original_requests')}:\n` +
        `- Room #${ride1.roomNumber} (${ride1.guestCount || 1} ${t('rp_guests')}): ${ride1.pickup} → ${displayDestination(ride1.destination, t)}\n` +
        `- Room #${ride2.roomNumber} (${ride2.guestCount || 1} ${t('rp_guests')}): ${ride2.pickup} → ${displayDestination(ride2.destination, t)}` +
        routeInfo +
        `\n\n📍 Route Details (Step by Step):` +
        segmentsInfo +
        `\n\n💺 ${t('rp_total')}: ${totalGuests}/7 ${t('rp_guests')}\n\n` +
        `📝 ${t('rp_luggage_notes')}:\n` +
        `- ${ride1.roomNumber}: ${ride1.notes || t('rp_no_notes')}\n` +
        `- ${ride2.roomNumber}: ${ride2.notes || t('rp_no_notes')}\n\n` +
        `⚠️ ${t('rp_check_luggage_warning')}`;

      if (!confirm(message)) return;

      // Create merged ride with combined information
      const mergedNotes =
        [ride1.notes, ride2.notes].filter((n) => n?.trim()).join(" | ") || "";
      // Use the ride with earlier timestamp as base
      const baseRide = ride1.timestamp <= ride2.timestamp ? ride1 : ride2;
      const otherRide = ride1.timestamp <= ride2.timestamp ? ride2 : ride1;

      const mergedRide = {
        ...baseRide,
        roomNumber: baseRide.roomNumber,
        guestName: baseRide.guestName || 'Guest',
        guestCount: baseRide.guestCount || 1,
        notes: mergedNotes,
        pickup: optimalRoute.pickup,
        destination: optimalRoute.destination,
        timestamp: Math.min(ride1.timestamp, ride2.timestamp), // Use earliest timestamp
        isMerged: true,
        segments: optimalRoute.segments,
      };

      // Update the base ride and delete the other
      await updateRide(mergedRide);
      await cancelRide(otherRide.id!);

      // Refresh rides list
      const updatedRides = await getRides();
      setRides(updatedRides);

      alert(
        `✅ ${t('rp_merge_success')}\n\nRoom: ${mergedRide.roomNumber}\n${t('rp_total_guests')}: ${totalGuests}`,
      );
    } catch (error) {
      console.error("Failed to merge rides:", error);
      alert(`❌ ${t('rp_merge_error')}`);
    }
  };

  // Dashboard visibility toggle (persisted)
  const [showDashboard, setShowDashboard] = useState(() => {
    try {
      const saved = localStorage.getItem('reception_show_dashboard');
      return saved !== null ? saved === 'true' : false;
    } catch { return false; }
  });

  // Sound notification state
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = localStorage.getItem("reception_sound_enabled");
        return saved !== null ? saved === "true" : true; // Default to enabled
      }
    } catch (e) {
      console.warn("Failed to access localStorage for sound settings:", e);
    }
    return true;
  });

  // Screen Wake Lock (Keep Screen On)
  useEffect(() => {
    let wakeLock: any = null;

    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'visible' && !wakeLock) {
        try {
          wakeLock = await (navigator as any).wakeLock.request('screen');
        } catch (err) {
          // Wake Lock request failed (e.g. low battery)
        }
      }
    };

    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLock = await (navigator as any).wakeLock.request('screen');
          console.log('[Reception] Wake Lock is active');
          document.addEventListener('visibilitychange', handleVisibilityChange);
        }
      } catch (err) {
        console.error('[Reception] Wake Lock request failed:', err);
      }
    };

    requestWakeLock();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLock) {
        wakeLock.release();
        wakeLock = null;
      }
    };
  }, []);

  // Create-ride modal: auto-fill guest name from DB when room number matches a guest
  useEffect(() => {
    if (!showCreateRideModal) return;

    const scheduledTrimmed = newRideData.roomNumber.trim();
    if (!scheduledTrimmed || scheduledTrimmed.includes("+")) return;

    if (createRideGuestLookupTimerRef.current) {
      clearTimeout(createRideGuestLookupTimerRef.current);
    }

    createRideGuestLookupTimerRef.current = setTimeout(async () => {
      const room = newRideRoomForLookupRef.current.trim();
      if (!room || room.includes("+") || room !== scheduledTrimmed) return;

      const cached = guestInfoCacheRef.current[room];
      if (cached?.last_name?.trim()) {
        if (newRideRoomForLookupRef.current.trim() !== room) return;
        setNewRideData((p) =>
          p.roomNumber.trim() === room ? { ...p, guestName: cached.last_name } : p,
        );
        return;
      }

      try {
        const guestData = await apiClient.get<any>(
          `/users/room/${encodeURIComponent(room)}`,
        );
        if (newRideRoomForLookupRef.current.trim() !== room) return;

        if (guestData && guestData.role === "GUEST") {
          const name = String(
            guestData.last_name ?? guestData.lastName ?? "",
          ).trim();
          if (name) {
            setNewRideData((p) =>
              p.roomNumber.trim() === room ? { ...p, guestName: name } : p,
            );
            setGuestInfoCache((prev) => ({
              ...prev,
              [room]: {
                last_name: name,
                villa_type: guestData.villa_type ?? guestData.villaType ?? null,
              },
            }));
          }
        }
      } catch {
        // No guest for room — leave name as-is
      }
    }, 200);

    return () => {
      if (createRideGuestLookupTimerRef.current) {
        clearTimeout(createRideGuestLookupTimerRef.current);
        createRideGuestLookupTimerRef.current = null;
      }
    };
  }, [showCreateRideModal, newRideData.roomNumber]);

  // Helper: Resolve location coordinates from location name
  const resolveLocationCoordinates = (
    locationName: string,
  ): { lat: number; lng: number } | null => {
    return resolveLocationCoordinatesUtil(locationName, locations);
  };

  // Helper: Calculate distance between two coordinates using Haversine formula (in meters)
  const calculateDistance = (
    coord1: { lat: number; lng: number },
    coord2: { lat: number; lng: number },
  ): number => {
    return calculateDistanceUtil(coord1, coord2);
  };

  // Helper: Get driver's current or expected location
  const getDriverLocation = (driver: User): string => {
    return getDriverLocationUtil(driver, rides, locations);
  };

  // Helper: Resolve driver coordinates for map view
  const resolveDriverCoordinates = (
    driver: User,
  ): { lat: number; lng: number } => {
    return resolveDriverCoordinatesUtil(driver, rides, locations, resolveLocationCoordinates);
  };

  // Helper: Get position on map (percentage)
  const getMapPosition = (lat: number, lng: number) => {
    const mapBounds = {
      minLat: 16.0375,
      maxLat: 16.042,
      minLng: 108.246,
      maxLng: 108.25,
    };
    return getMapPositionUtil(lat, lng, mapBounds);
  };

  // Helper: Get pending requests count
  const getPendingRequestsCount = (): number => {
    return getPendingRequestsCountUtil(rides);
  };

  // Helper: Get offline drivers count
  const getOfflineDriversCount = (): number => {
    return getOfflineDriversCountUtil(users, rides);
  };

  // Helper: Get active rides count (ASSIGNED, ARRIVING, ON_TRIP)
  const getActiveRidesCount = (): number => {
    return getActiveRidesCountUtil(rides);
  };

  // Helper: Get completed rides count today
  const getCompletedRidesTodayCount = (): number => {
    return getCompletedRidesTodayCountUtil(rides);
  };

  // Helper: Get total drivers count
  const getTotalDriversCount = (): number => {
    return getTotalDriversCountUtil(users);
  };

  // Service Request Helpers
  const getPendingServiceRequestsCount = (): number => {
    return getPendingServiceRequestsCountUtil(serviceRequests);
  };

  const getConfirmedServiceRequestsCount = (): number => {
    return getConfirmedServiceRequestsCountUtil(serviceRequests);
  };

  // Helper: Map service type to staff department
  const getDepartmentForServiceType = (serviceType: string): string => {
    return getDepartmentForServiceTypeUtil(serviceType);
  };

  // Helper: Get staff for a service type (by department)
  const getAvailableStaffForService = (serviceType: string): User[] => {
    const department = getDepartmentForServiceType(serviceType);
    return users.filter(
      (u) =>
        u.role === UserRole.STAFF &&
        (u.department === department || u.department === "All"),
    );
  };

  // Helper: Get staff status (available/busy) based on active service requests
  const getStaffStatus = (staff: User): "AVAILABLE" | "BUSY" => {
    const staffIdStr = staff.id ? String(staff.id) : "";
    const department = staff.department || "All";

    // Count active (CONFIRMED but not COMPLETED) service requests for this staff's department
    const activeRequests = serviceRequests.filter((sr) => {
      if (sr.type === "BUGGY") return false;
      const srDepartment = getDepartmentForServiceType(sr.type);
      return (
        sr.status === "CONFIRMED" &&
        (srDepartment === department || department === "All")
      );
    });

    // If staff has 3+ active requests, consider them busy
    // Note: Since we don't have staffId in service request, we estimate based on department
    // This is a simplified approach - in a real system, you'd track staff assignments
    const estimatedActiveCount = Math.floor(
      activeRequests.length /
      Math.max(
        1,
        getAvailableStaffForService(activeRequests[0]?.type || "DINING")
          .length,
      ),
    );
    return estimatedActiveCount >= 3 ? "BUSY" : "AVAILABLE";
  };

  // Helper: Get online staff count for service requests
  const getOnlineStaffCount = (): number => {
    const staffUsers = users.filter((u) => u.role === UserRole.STAFF);
    return staffUsers.filter((staff) => {
      // Check if staff has recent heartbeat
      if (staff.updatedAt) {
        const timeSinceUpdate = Date.now() - staff.updatedAt;
        return timeSinceUpdate < 30000; // 30 seconds
      }
      return false;
    }).length;
  };

  // Helper: Calculate assignment cost (simplified - based on staff availability and workload)
  const calculateServiceAssignmentCost = (
    staff: User,
    service: ServiceRequest,
  ): number => {
    const staffStatus = getStaffStatus(staff);
    let cost = 0;

    // Higher cost if staff is busy
    if (staffStatus === "BUSY") {
      cost += 1000;
    }

    // Deterministic variation based on staff ID to break ties consistently
    const staffIdNum = staff.id ? Number(staff.id) : 0;
    cost += (staffIdNum % 100);

    return cost;
  };

  // Service AI Auto-Assign Logic
  const handleServiceAutoAssign = async (isAutoTriggered: boolean = false) => {
    const pendingServicesList = serviceRequests.filter(
      (sr) => sr.status === "PENDING" && sr.type !== "BUGGY",
    );
    const staffUsers = users.filter((u) => u.role === UserRole.STAFF);
    const totalStaff = staffUsers.length;

    if (pendingServicesList.length === 0) {
      if (!isAutoTriggered) {
        setServiceAIAssignmentData({
          status: "error",
          pendingServices: [],
          onlineStaff: [],
          assignments: [],
          errorMessage: `⚠️ ${t('rp_no_pending_services')}\n\n📊 ${t('rp_status')}:\n- Pending Requests: 0\n- Total Staff: ${totalStaff}\n- Online Staff: ${getOnlineStaffCount()}`,
        });
        setShowServiceAIAssignment(true);
      }
      return;
    }

    if (staffUsers.length === 0) {
      if (!isAutoTriggered) {
        setServiceAIAssignmentData({
          status: "error",
          pendingServices: pendingServicesList,
          onlineStaff: [],
          assignments: [],
          errorMessage: `❌ ${t('rp_no_staff_available')}\n\n📊 ${t('rp_status')}:\n- Pending Requests: ${pendingServicesList.length}\n- Total Staff: 0\n- Online Staff: 0`,
        });
        setShowServiceAIAssignment(true);
      }
      return;
    }

    const onlineStaff = staffUsers.filter((staff) => {
      if (staff.updatedAt) {
        const timeSinceUpdate = Date.now() - staff.updatedAt;
        return timeSinceUpdate < 30000; // 30 seconds
      }
      return false;
    });

    if (onlineStaff.length === 0) {
      if (!isAutoTriggered) {
        setServiceAIAssignmentData({
          status: "error",
          pendingServices: pendingServicesList,
          onlineStaff: [],
          assignments: [],
          errorMessage: `⚠️ ${t('rp_all_staff_offline')}\n\n📊 ${t('rp_status')}:\n- Pending Requests: ${pendingServicesList.length}\n- Total Staff: ${totalStaff}\n- Online Staff: 0`,
        });
        setShowServiceAIAssignment(true);
      }
      return;
    }

    if (!isAutoTriggered) {
      setServiceAIAssignmentData({
        status: "analyzing",
        pendingServices: pendingServicesList,
        onlineStaff: onlineStaff,
        assignments: [],
      });
      setShowServiceAIAssignment(true);
    }

    if (!isAutoTriggered) {
      await new Promise((resolve) => setTimeout(resolve, 800));
    }

    // Calculate cost for all (staff, service) pairs
    const assignments: Array<{
      staff: User;
      service: ServiceRequest;
      cost: number;
    }> = [];

    for (const service of pendingServicesList) {
      const availableStaff = getAvailableStaffForService(service.type);
      for (const staff of availableStaff) {
        const cost = calculateServiceAssignmentCost(staff, service);
        assignments.push({ staff, service, cost });
      }
    }

    assignments.sort((a, b) => a.cost - b.cost);

    if (!isAutoTriggered) {
      setServiceAIAssignmentData((prev) =>
        prev ? { ...prev, status: "matching" } : null,
      );
      await new Promise((resolve) => setTimeout(resolve, 600));
    }

    // Greedy assignment
    const assignedServices = new Set<string>();
    const assignedStaff = new Set<string>();
    const finalAssignments: Array<{
      staff: User;
      service: ServiceRequest;
      cost: number;
    }> = [];

    for (const assignment of assignments) {
      const serviceId = assignment.service.id;
      const staffId = assignment.staff.id ? String(assignment.staff.id) : "";

      if (assignedServices.has(serviceId) || assignedStaff.has(staffId)) {
        continue;
      }

      // Check if staff is too busy
      const staffStatus = getStaffStatus(assignment.staff);
      if (staffStatus === "BUSY") {
        // Still allow but with higher cost threshold
        if (assignment.cost > 1500) {
          continue;
        }
      }

      assignedServices.add(serviceId);
      assignedStaff.add(staffId);
      finalAssignments.push(assignment);
    }

    if (!isAutoTriggered) {
      setServiceAIAssignmentData((prev) =>
        prev
          ? { ...prev, assignments: finalAssignments, status: "completed" }
          : null,
      );
    }

    // Actually assign services
    let assignmentCount = 0;
    for (const assignment of finalAssignments) {
      try {
        await updateServiceStatus(assignment.service.id, "CONFIRMED");
        assignmentCount++;
      } catch (error) {
        console.error(
          `Failed to assign service ${assignment.service.id} to staff ${assignment.staff.id}:`,
          error,
        );
      }
    }

    if (!isAutoTriggered) {
      // Status already set to completed above
    } else {
      console.log(
        `[Service Auto-Assign] Successfully assigned ${assignmentCount} service request(s) automatically`,
      );
    }

    // Refresh data
    try {
      const refreshedServices = await getServiceRequests();
      setServiceRequests(refreshedServices);
    } catch (error) {
      console.error("Failed to refresh services after assignment:", error);
    }
  };

  // Handle ending a buggy ride — jump directly to target status.
  // No chain transitions: backend accepts any status change, and walking
  // through intermediate states would spam the guest with notifications.
  const handleEndRide = async (rideId: string) => {
    try {
      await updateRideStatus(rideId, BuggyStatus.COMPLETED);
      const refreshedRides = await getRides();
      setRides(refreshedRides);
    } catch (error) {
      console.error("Failed to end ride:", error);
      alert(t('rp_failed_complete_ride'));
      setRides(getRidesSync());
    }
  };

  // Handle pickup guest (mark ride as ON_TRIP)
  const handlePickupGuest = async (rideId: string) => {
    try {
      await updateRideStatus(rideId, BuggyStatus.ON_TRIP);
      const refreshedRides = await getRides();
      setRides(refreshedRides);
    } catch (error) {
      console.error("Failed to pickup guest:", error);
      alert(t('rp_failed_pickup_guest'));
      setRides(getRidesSync());
    }
  };

  // Handle updating ride destination
  const handleUpdateDestination = async (rideId: string, destination: string) => {
    try {
      await updateRide({ id: rideId, destination });
      const refreshedRides = await getRides();
      setRides(refreshedRides);
      // Update the detail modal's selected ride if it's the same one
      if (selectedRideForDetail?.id === rideId) {
        setSelectedRideForDetail(prev => prev ? { ...prev, destination } : null);
      }
      setEditingDetailDest(false);
    } catch (error) {
      console.error("Failed to update destination:", error);
      alert(t('rp_failed_update_destination'));
    }
  };

  // Handle creating new ride
  const handleCreateRide = async () => {
    const isPickupValid = locations.some(l => l.name === newRideData.pickup);
    const isDestValid = !newRideData.destination || locations.some(l => l.name === newRideData.destination);

    if (!newRideData.pickup) {
      alert(t('rp_pickup_required'));
      return;
    }

    if (!isPickupValid) {
      alert(t('rp_invalid_pickup').replace('{location}', newRideData.pickup));
      return;
    }

    if (newRideData.destination && !isDestValid) {
      alert(t('rp_invalid_destination').replace('{location}', newRideData.destination));
      return;
    }

    if (newRideData.destination && newRideData.pickup === newRideData.destination) {
      alert(t('pickup_destination_same_error'));
      return;
    }

    // Check for duplicate pending ride (any status except COMPLETED)
    // Check by Room Number and Route (pickup → destination), and also by guest name
    const duplicateRide = rides.find((r) => {
      if (r.status === BuggyStatus.COMPLETED) return false;

      // First check: Room Number and Route (pickup → destination)
      const sameRoomNumber =
        newRideData.roomNumber &&
        r.roomNumber &&
        r.roomNumber.toLowerCase() === newRideData.roomNumber.toLowerCase();

      const sameRoute =
        newRideData.pickup &&
        newRideData.destination &&
        r.pickup &&
        r.destination &&
        r.pickup.toLowerCase() === newRideData.pickup.toLowerCase() &&
        r.destination.toLowerCase() === newRideData.destination.toLowerCase();

      if (sameRoomNumber && sameRoute) {
        return true; // Duplicate: same room number and same route
      }

      // Walk-in rides without room/destination are allowed to coexist
      // (reception creates multiple rides from same pickup during training/busy periods)

      // Second check: Guest name (as fallback)
      if (newRideData.guestName && newRideData.guestName.trim() !== "") {
        if (
          r.guestName &&
          r.guestName.toLowerCase() === newRideData.guestName.toLowerCase()
        ) {
          return true;
        }
      }

      return false;
    });

    if (duplicateRide) {
      const identifier = newRideData.guestName || t('rp_guest_default');
      alert(
        t('rp_duplicate_ride').replace('{name}', identifier).replace('{pickup}', duplicateRide.pickup).replace('{destination}', duplicateRide.destination).replace('{status}', duplicateRide.status),
      );
      return;
    }

    setIsCreatingRide(true);
    try {
      // Use guest name from input, fallback to room number if available
      const guestName =
        newRideData.guestName ||
        (newRideData.roomNumber ? `${t('rp_guest_default')} ${newRideData.roomNumber}` : t('rp_guest_default'));
      // Only send room number if it's not empty, otherwise send null to avoid backend duplicate check
      const roomNumber =
        newRideData.roomNumber && newRideData.roomNumber.trim() !== ""
          ? newRideData.roomNumber
          : null;

      await requestRide(
        guestName,
        roomNumber,
        newRideData.pickup,
        newRideData.destination,
        newRideData.guestCount || 1,
        newRideData.notes || undefined,
      );

      // Refresh rides list — ride appears as SEARCHING in pending list
      const refreshedRides = await getRides();
      setRides(refreshedRides);

      // Close modal and reset form
      setShowCreateRideModal(false);
      setNewRideData({
        roomNumber: "",
        pickup: "",
        destination: "",
        guestName: "",
        guestCount: 1,
        notes: "",
      });
      setPickupSearchQuery("");
      setDestinationSearchQuery("");
      onRideCreated?.();
    } catch (error: any) {
      console.error("Failed to create ride:", error);
      const errorMsg = error?.response?.body?.error || error?.message || '';
      if (errorMsg.includes('ROOM_RIDE_LIMIT_REACHED')) {
        const detail = errorMsg.split(':').slice(1).join(':').trim();
        alert(detail || t('rp_room_ride_limit'));
      } else if (errorMsg.includes('duplicate')) {
        alert(
          t('rp_pending_ride_exists').replace('{pickup}', newRideData.pickup).replace('{destination}', newRideData.destination),
        );
      } else {
        alert(t('rp_failed_create_ride'));
      }
    } finally {
      setIsCreatingRide(false);
    }
  };

  // Filter locations based on search query and filter type
  const getFilteredLocations = (
    query: string,
    filterType: "ALL" | "VILLA" | "FACILITY" | "RESTAURANT" = "ALL",
  ) => {
    let filtered = locations;

    // Filter by type
    if (filterType !== "ALL") {
      filtered = filtered.filter((loc) => loc.type === filterType);
    }

    // Filter by search query
    if (query) {
      const lowerQuery = query.toLowerCase();
      filtered = filtered.filter(
        (loc) =>
          loc.name.toLowerCase().includes(lowerQuery) ||
          loc.type.toLowerCase().includes(lowerQuery),
      );
    }

    // Sort alphabetically
    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  };

  // Save sound preference to localStorage
  useEffect(() => {
    localStorage.setItem("reception_sound_enabled", String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    if (embeddedFleetTab === "create") {
      setShowCreateRideModal(true);
    }
  }, [embeddedFleetTab]);

  const isEmbeddedFleetSplit = Boolean(embedded && embeddedFleetTab);
  const showBuggyDispatch =
    embeddedFleetTab === "monitor" ||
    (embeddedFleetTab !== "create" && viewMode === "BUGGY");
  const hideCreateInDispatch =
    embedded && embeddedFleetTab === "monitor";

  const getStatusText = (status: BuggyStatus) => {
    switch (status) {
      case BuggyStatus.SEARCHING:
        return t('rp_status_searching');
      case BuggyStatus.ASSIGNED:
        return t('rp_status_assigned');
      case BuggyStatus.ARRIVING:
        return t('rp_status_arriving');
      case BuggyStatus.ON_TRIP:
        return t('rp_status_on_trip');
      case BuggyStatus.COMPLETED:
        return t('rp_status_completed');
      case BuggyStatus.CANCELLED:
        return t('rp_status_cancelled');
      default:
        return status;
    }
  };

  return (
    <div
      className={`${embedded ? "" : "min-h-screen"} bg-gray-100 flex flex-col font-sans`}
    >
      {/* Header */}
      {!embedded && (
        <PortalHeader
          user={user}
          viewMode={viewMode}
          rides={rides}
          users={users}
          soundEnabled={soundEnabled}
          onSoundToggle={setSoundEnabled}
          onLogout={onLogout}
        />
      )}

      {/* Mobile Status Bar - compact metrics below header */}
      {!embedded && viewMode === "BUGGY" && (
        <MobileStatusBar
          pendingCount={getPendingRequestsCount()}
          onlineDrivers={getOnlineDriversCount()}
          completedToday={getCompletedRidesTodayCount()}
        />
      )}

      {/* Main Content - Reuse Fleet Section from AdminPortal */}
      <div
        className={`flex-1 ${embedded ? "px-0 pb-1.5 sm:px-1 md:px-0" : "p-4 md:p-6 pb-24 md:pb-6"} overflow-auto`}
      >
        <div
          className={
            embedded ? "space-y-2 md:space-y-2.5" : "space-y-3 md:space-y-4"
          }
        >
          {/* View Mode Tabs — hidden when fleet uses parent tabs (Tạo chuyến / Giám sát / Báo cáo) */}
          {!isEmbeddedFleetSplit && (
            <ViewModeTabs viewMode={viewMode} onChangeMode={setViewMode} />
          )}

          {embeddedFleetTab === "create" && (
            <section
              aria-label={t('rp_create_buggy_ride')}
              className="px-2 md:px-4"
            >
              <div className="bg-white rounded-2xl border border-black/5 shadow-sm p-5 md:p-6 max-w-lg mx-auto">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#1D9E75] flex items-center justify-center shrink-0">
                    <Plus size={24} className="text-white" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-gray-900 leading-tight">
                      {t('rp_create_ride_title')}
                    </h2>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {t('rp_create_ride_desc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateRideModal(true)}
                  className="w-full min-h-[48px] rounded-xl bg-emerald-600 text-white font-semibold text-sm shadow-sm hover:bg-emerald-700 active:scale-[0.99] touch-manipulation transition-all duration-200"
                >
                  {t('rp_open_create_form')}
                </button>
                <p className="text-xs text-gray-500 mt-4 text-center leading-relaxed">
                  {t('rp_track_and_assign')}{" "}
                  <span className="font-semibold text-gray-700">{t('rp_monitor_tab')}</span>{t('rp_tab_suffix')}
                </p>
              </div>
            </section>
          )}

          {/* Buggy Fleet Dispatch */}
          {showBuggyDispatch && (
            <>
              {/* Fleet header: one tight row on mobile, full layout on md+ */}
              <div className="mb-3 md:mb-4 flex flex-col gap-2 md:gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
                {/* Status — desktop */}
                <div className="hidden md:flex items-center gap-1.5 md:gap-2 bg-white rounded-lg px-2 md:px-3 py-1.5 border border-gray-200 shadow-sm w-full md:w-auto">
                  <div className="flex items-center gap-1 md:gap-1.5 flex-1 md:flex-initial">
                    <div className="flex items-center gap-1">
                      <AlertCircle size={12} className="md:w-[14px] md:h-[14px] text-orange-500 flex-shrink-0" />
                      <span className="text-xs font-semibold text-gray-700">
                        {getPendingRequestsCount()}
                      </span>
                      <span className="text-xs md:text-sm text-gray-500">{t('rp_pending')}</span>
                    </div>
                    <div className="w-px h-4 bg-gray-300"></div>
                    <div className="flex items-center gap-1">
                      <Users size={12} className="md:w-[14px] md:h-[14px] text-green-500 flex-shrink-0" />
                      <span className="text-xs font-semibold text-gray-700">
                        {getOnlineDriversCount()}
                      </span>
                      <span className="text-xs md:text-sm text-gray-500">{t('rp_online')}</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:gap-1.5 relative z-10 w-full md:w-auto md:justify-end">
                  {!hideCreateInDispatch && (
                    <button
                      type="button"
                      onClick={() => setShowCreateRideModal(true)}
                      className="flex items-center justify-center gap-1 md:gap-1.5 bg-emerald-600 text-white px-3 md:px-3 py-2 md:py-1.5 rounded-xl text-xs md:text-sm font-semibold min-h-10 md:min-h-0 touch-manipulation shadow-sm hover:bg-emerald-700 border border-emerald-500/30 flex-1 min-w-[calc(50%-0.25rem)] sm:flex-initial sm:min-w-0"
                      title={t('rp_create_new_ride_title')}
                    >
                      <Plus size={16} className="md:w-[18px] md:h-[18px]" aria-hidden="true" />
                      <span className="hidden sm:inline">{t('rp_create_ride_title')}</span>
                      <span className="sm:hidden">{t('rp_create')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setFleetConfig((fc) => ({
                        ...fc,
                        maxWaitTimeBeforeAutoAssign: snapMaxWaitSecondsToAllowed(
                          fc.maxWaitTimeBeforeAutoAssign,
                        ),
                      }));
                      setShowFleetSettings(true);
                    }}
                    className="p-2 md:p-1.5 rounded-lg md:rounded-xl min-h-10 min-w-10 md:min-h-0 md:min-w-0 touch-manipulation text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 hover:text-gray-900 shadow-sm inline-flex items-center justify-center"
                    title={t('rp_fleet_settings')}
                  >
                    <Settings size={17} className="md:w-[18px] md:h-[18px]" aria-hidden="true" />
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setShowDashboard((v) => {
                          const next = !v;
                          try {
                            localStorage.setItem(
                              "reception_show_dashboard",
                              String(next),
                            );
                          } catch {
                            /* ignore */
                          }
                          return next;
                        });
                      }}
                      className="p-2 md:p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg md:rounded-xl min-h-10 min-w-10 md:min-h-0 md:min-w-0 touch-manipulation inline-flex items-center justify-center bg-white border border-gray-200 md:border-0 md:bg-transparent"
                      title={
                        showDashboard ? t("rp_hide_dashboard") : t("rp_show_dashboard")
                      }
                      aria-expanded={showDashboard}
                    >
                      {showDashboard ? (
                        <EyeOff size={17} className="md:w-[18px] md:h-[18px]" aria-hidden="true" />
                      ) : (
                        <Eye size={17} className="md:w-[18px] md:h-[18px]" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void handleAutoAssign(false);
                      }}
                      className="inline-flex w-auto justify-center bg-gradient-to-r from-indigo-600 to-blue-600 text-white px-2.5 sm:px-3 md:px-3 py-2 md:py-1.5 rounded-xl items-center gap-1 md:gap-1.5 text-xs md:text-sm font-semibold min-h-10 md:min-h-0 touch-manipulation shadow-sm hover:from-indigo-700 hover:to-blue-700 border border-indigo-500/30"
                      title={t('rp_ai_assign_title')}
                    >
                      <Zap size={14} className="md:w-4 md:h-4 shrink-0" aria-hidden="true" />
                      <span className="hidden sm:inline">{t('rp_assign_by_ai')}</span>
                      <span className="sm:hidden">{t('rp_assign_by_ai_mobile')}</span>
                      {getPendingRequestsCount() > 0 && (
                        <span className="ml-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-indigo-900 text-[10px] font-bold flex items-center justify-center tabular-nums">
                          {getPendingRequestsCount() > 99 ? '99+' : getPendingRequestsCount()}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {showDashboard && <div
                role="region"
                aria-label="Fleet status overview"
                className="grid grid-cols-5 gap-1.5 sm:gap-2 md:gap-3 mb-3 md:mb-4 px-2 md:px-0"
              >
                {/* Drivers Online */}
                <div
                  className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg md:rounded-xl border border-green-200/60 shadow-sm p-2 md:p-3 min-w-0"
                  title={`${getOnlineDriversCount()} of ${getTotalDriversCount()} drivers online`}
                >
                  <div className="md:hidden flex flex-col items-center text-center gap-0.5">
                    <Users size={14} className="text-green-600 shrink-0" aria-hidden />
                    <span className="text-sm font-bold text-green-700 tabular-nums leading-none">
                      {getOnlineDriversCount()}
                      <span className="text-[11px] font-semibold text-green-600/90">
                        /{getTotalDriversCount()}
                      </span>
                    </span>
                    <span className="text-[10px] font-medium text-green-700 leading-tight">
                      {t('rp_online')}
                    </span>
                  </div>
                  <div className="hidden md:flex md:items-start md:justify-between md:gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <Users size={16} className="text-green-600 shrink-0 mt-0.5" aria-hidden />
                      <div className="min-w-0">
                        <span className="text-sm font-medium text-green-700 block leading-snug">
                          {t('rp_drivers_online_label')}
                        </span>
                        <div className="text-[11px] md:text-xs text-green-600/80 mt-1">
                          {t('rp_of_total').replace('{count}', String(getTotalDriversCount()))}
                        </div>
                      </div>
                    </div>
                    <span className="text-2xl font-bold text-green-700 tabular-nums shrink-0">
                      {getOnlineDriversCount()}
                    </span>
                  </div>
                </div>

                {/* Drivers Offline */}
                <div
                  className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-lg md:rounded-xl border border-gray-200/60 shadow-sm p-2 md:p-3 min-w-0"
                  title="Drivers offline"
                >
                  <div className="md:hidden flex flex-col items-center text-center gap-0.5">
                    <Users size={14} className="text-gray-500 shrink-0" aria-hidden />
                    <span className="text-sm font-bold text-gray-700 tabular-nums leading-none">
                      {getOfflineDriversCount()}
                    </span>
                    <span className="text-[10px] font-medium text-gray-600 leading-tight">{t('rp_off_short')}</span>
                  </div>
                  <div className="hidden md:flex md:items-center md:justify-between md:gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Users size={16} className="text-gray-500 shrink-0" aria-hidden />
                      <span className="text-sm font-medium text-gray-600 truncate">
                        {t('rp_drivers_offline')}
                      </span>
                    </div>
                    <span className="text-2xl font-bold text-gray-700 tabular-nums shrink-0">
                      {getOfflineDriversCount()}
                    </span>
                  </div>
                </div>

                {/* Active Rides */}
                <div
                  className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg md:rounded-xl border border-blue-200/60 shadow-sm p-2 md:p-3 min-w-0"
                  title="Active rides"
                >
                  <div className="md:hidden flex flex-col items-center text-center gap-0.5">
                    <Car size={14} className="text-blue-600 shrink-0" aria-hidden />
                    <span className="text-sm font-bold text-blue-700 tabular-nums leading-none">
                      {getActiveRidesCount()}
                    </span>
                    <span className="text-[10px] font-medium text-blue-700 leading-tight">
                      {t('rp_rides_short')}
                    </span>
                  </div>
                  <div className="hidden md:flex md:items-center md:justify-between md:gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Car size={16} className="text-blue-600 shrink-0" aria-hidden />
                      <span className="text-sm font-medium text-blue-700 truncate">
                        {t('rp_active_rides')}
                      </span>
                    </div>
                    <span className="text-2xl font-bold text-blue-700 tabular-nums shrink-0">
                      {getActiveRidesCount()}
                    </span>
                  </div>
                </div>

                {/* Pending Requests */}
                <div
                  className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-lg md:rounded-xl border border-orange-200/60 shadow-sm p-2 md:p-3 min-w-0"
                  title="Pending ride requests"
                >
                  <div className="md:hidden flex flex-col items-center text-center gap-0.5">
                    <Clock size={14} className="text-orange-600 shrink-0" aria-hidden />
                    <span className="text-sm font-bold text-orange-700 tabular-nums leading-none">
                      {getPendingRequestsCount()}
                    </span>
                    <span className="text-[10px] font-medium text-orange-700 leading-tight">
                      {t('rp_queue_short')}
                    </span>
                  </div>
                  <div className="hidden md:flex md:items-center md:justify-between md:gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Clock size={14} className="text-orange-600 shrink-0" aria-hidden />
                      <span className="text-sm font-medium text-orange-700 truncate">
                        {t('rp_pending_requests')}
                      </span>
                    </div>
                    <span className="text-2xl font-bold text-orange-700 tabular-nums shrink-0">
                      {getPendingRequestsCount()}
                    </span>
                  </div>
                </div>

                {/* Completed Today */}
                <div
                  className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-lg md:rounded-xl border border-emerald-200/60 shadow-sm p-2 md:p-3 min-w-0"
                  title="Rides completed today"
                >
                  <div className="md:hidden flex flex-col items-center text-center gap-0.5">
                    <CheckCircle size={14} className="text-emerald-600 shrink-0" aria-hidden />
                    <span className="text-sm font-bold text-emerald-700 tabular-nums leading-none">
                      {getCompletedRidesTodayCount()}
                    </span>
                    <span className="text-[10px] font-medium text-emerald-700 leading-tight">
                      {t('rp_today')}
                    </span>
                  </div>
                  <div className="hidden md:flex md:items-center md:justify-between md:gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle size={16} className="text-emerald-600 shrink-0" aria-hidden />
                      <span className="text-sm font-medium text-emerald-700 truncate">
                        {t('rp_completed_today')}
                      </span>
                    </div>
                    <span className="text-2xl font-bold text-emerald-700 tabular-nums shrink-0">
                      {getCompletedRidesTodayCount()}
                    </span>
                  </div>
                </div>
              </div>}

              {/* Dispatch Configuration Modal */}
              {showFleetSettings && (
                <div
                  className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
                  onClick={() => setShowFleetSettings(false)}
                >
                  <div
                    className="bg-white rounded-xl shadow-2xl border border-gray-200 w-[95vw] max-w-96 p-4 md:p-6 mx-2 relative"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => setShowFleetSettings(false)}
                      className="touch-btn absolute top-3 right-3 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                      aria-label="Close"
                    >
                      <X size={22} />
                    </button>
                    <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center pr-8">
                      <Settings size={18} className="mr-2" /> {t('rp_dispatch_config')}
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5 tracking-wide">
                          {t('rp_max_wait_time')}
                        </label>
                        <select
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={fleetConfig.maxWaitTimeBeforeAutoAssign}
                          onChange={(e) =>
                            setFleetConfig({
                              ...fleetConfig,
                              maxWaitTimeBeforeAutoAssign: Number(
                                e.target.value,
                              ),
                            })
                          }
                          aria-label={t('rp_max_wait_time')}
                        >
                          {MAX_WAIT_TIME_MINUTES_OPTIONS.map((minutes) => {
                            const seconds = minutes * 60;
                            return (
                              <option key={seconds} value={seconds}>
                                {t('rp_n_minutes_short').replace(
                                  '{n}',
                                  String(minutes),
                                )}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-sm font-medium text-gray-700">
                          {t('rp_enable_auto_assign')}
                        </span>
                        <input
                          type="checkbox"
                          checked={fleetConfig.autoAssignEnabled}
                          onChange={(e) =>
                            setFleetConfig((fc) => ({
                              ...fc,
                              autoAssignEnabled: e.target.checked,
                            }))
                          }
                          className="w-5 h-5 text-emerald-600 rounded border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 cursor-pointer"
                        />
                      </div>
                      <button
                        onClick={() => {
                          localStorage.setItem(
                            "fleetConfig",
                            JSON.stringify(fleetConfig),
                          );
                          setShowFleetSettings(false);
                        }}
                        className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-lg hover:bg-emerald-700 shadow-md"
                      >
                        {t('rp_save_settings')}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* AI Assignment Modal */}
              {showAIAssignment && aiAssignmentData && (
                <div
                  className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
                  onClick={() => {
                    if (
                      aiAssignmentData.status === "completed" ||
                      aiAssignmentData.status === "error"
                    ) {
                      setShowAIAssignment(false);
                      setAIAssignmentData(null);
                    }
                  }}
                >
                  <div
                    className="bg-white rounded-xl shadow-2xl border border-gray-200 w-[95vw] sm:w-[90vw] max-w-4xl max-h-[90vh] overflow-hidden flex flex-col relative"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Header */}
                    <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-3 md:p-4 flex items-center justify-between">
                      <div className="flex items-center gap-2 md:gap-3 min-w-0">
                        <div className="w-8 h-8 md:w-10 md:h-10 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Brain size={20} className="md:w-6 md:h-6 text-white" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-base md:text-lg truncate">
                            {t('rp_ai_engine')}
                          </h3>
                          <p className="text-[10px] md:text-xs text-blue-100 truncate">
                            {t('rp_ai_engine_desc')}
                          </p>
                        </div>
                      </div>
                      {(aiAssignmentData.status === "completed" ||
                        aiAssignmentData.status === "error") && (
                          <button
                            onClick={() => {
                              setShowAIAssignment(false);
                              setAIAssignmentData(null);
                            }}
                            className="text-white/80 hover:text-white p-1 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 touch-manipulation flex items-center justify-center"
                            aria-label="Close"
                          >
                            <X size={20} className="md:w-6 md:h-6" />
                          </button>
                        )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-4 md:p-6">
                      {aiAssignmentData.status === "analyzing" && (
                        <div className="flex flex-col items-center justify-center py-8 md:py-12">
                          <Loader2
                            size={40}
                            className="md:w-12 md:h-12 text-blue-600 animate-spin mb-4"
                          />
                          <h4 className="text-lg md:text-xl font-bold text-gray-800 mb-2 text-center px-4">
                            {t('rp_analyzing_requests')}
                          </h4>
                          <p className="text-sm md:text-base text-gray-600 text-center max-w-md px-4">
                            AI is analyzing{" "}
                            {aiAssignmentData.pendingRides.length} pending
                            request(s) and{" "}
                            {aiAssignmentData.onlineDrivers.length} available
                            driver(s)
                          </p>
                          <div className="mt-6 flex gap-2">
                            <div
                              className="w-2 h-2 bg-blue-600 rounded-full"
                              style={{ animationDelay: "0ms" }}
                            ></div>
                            <div
                              className="w-2 h-2 bg-blue-600 rounded-full"
                              style={{ animationDelay: "150ms" }}
                            ></div>
                            <div
                              className="w-2 h-2 bg-blue-600 rounded-full"
                              style={{ animationDelay: "300ms" }}
                            ></div>
                          </div>
                        </div>
                      )}

                      {aiAssignmentData.status === "matching" && (
                        <div className="space-y-3 md:space-y-4">
                          <div className="flex items-center gap-2 md:gap-3 mb-3 md:mb-4">
                            <Loader2
                              size={20}
                              className="md:w-6 md:h-6 text-blue-600 animate-spin flex-shrink-0"
                            />
                            <h4 className="text-base md:text-lg font-bold text-gray-800">
                              {t('rp_matching_drivers')}
                            </h4>
                          </div>

                          {aiAssignmentData.assignments.length > 0 ? (
                            <div className="space-y-3">
                              {aiAssignmentData.assignments.map(
                                (assignment, idx) => {
                                  const driverLocation = getDriverLocation(
                                    assignment.driver,
                                  );
                                  const waitTime = Math.floor(
                                    (Date.now() - assignment.ride.timestamp) /
                                    1000 /
                                    60,
                                  );

                                  return (
                                    <div
                                      key={`${assignment.driver.id}-${assignment.ride.id}`}
                                      className="bg-gradient-to-r from-blue-50 to-emerald-50 border-2 border-blue-200 rounded-lg p-3 md:p-4"
                                      style={{
                                        animationDelay: `${idx * 100}ms`,
                                      }}
                                    >
                                      <div className="flex flex-col sm:flex-row items-start gap-3 md:gap-4">
                                        {/* Driver Info */}
                                        <div className="flex-1 bg-white rounded-lg p-2 md:p-3 border border-blue-200 w-full sm:w-auto">
                                          <div className="flex items-center gap-2 mb-2">
                                            <div className="w-7 h-7 md:w-8 md:h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                              <Users
                                                size={14}
                                                className="md:w-4 md:h-4 text-blue-600"
                                              />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                              <div className="font-bold text-xs md:text-sm text-gray-800 truncate">
                                                {assignment.driver.lastName}
                                              </div>
                                              <div className="text-[10px] md:text-xs text-gray-500 flex items-center gap-1">
                                                <MapPin size={9} className="md:w-[10px] md:h-[10px] flex-shrink-0" />
                                                <span className="truncate">{driverLocation}</span>
                                              </div>
                                            </div>
                                          </div>
                                          {assignment.isChainTrip && (
                                            <div className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-semibold">
                                              🔗 Chain Trip
                                            </div>
                                          )}
                                        </div>

                                        {/* Arrow */}
                                        <div className="flex items-center justify-center pt-1 sm:pt-2 self-center sm:self-auto">
                                          <ArrowRight
                                            size={20}
                                            className="md:w-6 md:h-6 text-blue-600 rotate-90 sm:rotate-0"
                                          />
                                        </div>

                                        {/* Ride Info */}
                                        <div className="flex-1 bg-white rounded-lg p-2 md:p-3 border border-emerald-200 w-full sm:w-auto">
                                          <div className="flex items-center gap-2 mb-2">
                                            <div className="w-7 h-7 md:w-8 md:h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                                              <Car
                                                size={14}
                                                className="md:w-4 md:h-4 text-emerald-600"
                                              />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                              <div className="font-bold text-xs md:text-sm text-gray-800 truncate">
                                                {assignment.ride.guestName ||
                                                  `Guest ${assignment.ride.roomNumber}`}
                                              </div>
                                              <div className="text-[10px] md:text-xs text-gray-500">
                                                Room{" "}
                                                {assignment.ride.roomNumber}
                                              </div>
                                            </div>
                                          </div>
                                          <div className="space-y-1 text-[10px] md:text-xs">
                                            <div className="flex items-center gap-1 text-gray-600 flex-wrap">
                                              <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0"></div>
                                              <span className="truncate">
                                                {assignment.ride.pickup}
                                              </span>
                                            </div>
                                            <div className="flex items-center gap-1 text-gray-600 flex-wrap">
                                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0"></div>
                                              <span className="truncate">
                                                {displayDestination(assignment.ride.destination, t)}
                                              </span>
                                            </div>
                                          </div>
                                          <div className="mt-2 flex items-center gap-2 text-[9px] md:text-[10px]">
                                            <div className="flex items-center gap-1 text-orange-600">
                                              <Clock size={9} className="md:w-[10px] md:h-[10px]" />
                                              {waitTime}m wait
                                            </div>
                                            <div className="text-gray-500">
                                              Cost:{" "}
                                              {Math.round(assignment.cost)}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                },
                              )}
                            </div>
                          ) : (
                            <div className="text-center py-8 text-gray-500">
                              <Loader2
                                size={32}
                                className="animate-spin mx-auto mb-3 text-blue-600"
                              />
                              <p>{t('rp_calculating_matches')}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {aiAssignmentData.status === "completed" && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-3 mb-4">
                            <CheckCircle size={32} className="text-green-600" />
                            <div>
                              <h4 className="text-lg font-bold text-gray-800">
                                {t('rp_assignments_completed')}
                              </h4>
                              <p className="text-sm text-gray-600">
                                Successfully assigned{" "}
                                {aiAssignmentData.assignments.length} ride(s)
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {aiAssignmentData.assignments.map((assignment) => {
                              const driverLocation = getDriverLocation(
                                assignment.driver,
                              );

                              return (
                                <div
                                  key={`${assignment.driver.id}-${assignment.ride.id}`}
                                  className="bg-green-50 border-2 border-green-200 rounded-lg p-3"
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                      <CheckCircle
                                        size={16}
                                        className="text-green-600"
                                      />
                                      <span className="font-bold text-sm text-gray-800">
                                        {assignment.driver.lastName} →{" "}
                                        {assignment.ride.guestName ||
                                          `Guest ${assignment.ride.roomNumber}`}
                                      </span>
                                    </div>
                                    {assignment.isChainTrip && (
                                      <span className="text-[9px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-semibold">
                                        Chain
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-gray-600 space-y-0.5">
                                    <div className="flex items-center gap-1 flex-wrap">
                                      <span className="truncate">
                                        {assignment.ride.pickup}
                                      </span>
                                      <span className="text-gray-400">→</span>
                                      <span className="truncate">
                                        {displayDestination(assignment.ride.destination, t)}
                                      </span>
                                    </div>
                                    <div className="text-gray-500">
                                      Driver at: {driverLocation}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="mt-4 pt-4 border-t border-gray-200">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">
                                {t('rp_total_assignments')}:
                              </span>
                              <span className="font-bold text-gray-800">
                                {aiAssignmentData.assignments.length}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm mt-1">
                              <span className="text-gray-600">
                                {t('rp_chain_trips')}:
                              </span>
                              <span className="font-bold text-purple-600">
                                {
                                  aiAssignmentData.assignments.filter(
                                    (a) => a.isChainTrip,
                                  ).length
                                }
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {aiAssignmentData.status === "error" && (
                        <div className="flex flex-col items-center justify-center py-12">
                          <AlertCircle
                            size={48}
                            className="text-red-600 mb-4"
                          />
                          <h4 className="text-xl font-bold text-gray-800 mb-2">
                            {t('rp_assignment_failed')}
                          </h4>
                          <p className="text-gray-600 text-center whitespace-pre-line max-w-md">
                            {aiAssignmentData.errorMessage}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    {(aiAssignmentData.status === "completed" ||
                      aiAssignmentData.status === "error") && (
                        <div className="border-t border-gray-200 p-3 md:p-4 bg-gray-50 flex justify-end">
                          <button
                            onClick={() => {
                              setShowAIAssignment(false);
                              setAIAssignmentData(null);
                            }}
                            className="bg-blue-600 text-white px-5 md:px-6 py-2.5 md:py-2 rounded-lg hover:bg-blue-700 font-medium text-sm md:text-base min-h-[44px] md:min-h-0 touch-manipulation"
                          >
                            Close
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              )}

              {/* Mobile Quick Ride Shortcuts */}
              <QuickRideShortcuts
                locations={locations}
                onSelectRoute={(pickup, destination) => {
                  setNewRideData((prev) => ({ ...prev, pickup, destination }));
                  setShowCreateRideModal(true);
                }}
              />

              {/* Mobile Driver Summary (collapsed) */}
              <MobileDriverSummary users={users} rides={rides} />

              {/* Three Columns Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-3 lg:items-stretch gap-3 md:gap-4 px-2 md:px-0">
                {/* Column 1: Pending Requests */}
                <div
                  role="region"
                  aria-label="Pending ride requests"
                  className="bg-white rounded-2xl shadow-sm border border-gray-200 p-3.5 md:p-3 flex flex-col min-h-0 max-h-[650px]"
                >
                  <div className="shrink-0 mb-2 flex flex-col gap-1.5">
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3
                          className="font-bold text-sm md:text-sm text-gray-800 flex items-center gap-2"
                          aria-label={`Pending ride requests: ${
                            rides.filter((r) => r.status === BuggyStatus.SEARCHING)
                              .length
                          } waiting for driver assignment`}
                        >
                          <span className="truncate">{t('rp_pending')}</span>
                          <span
                            className="shrink-0 tabular-nums text-[11px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200/80"
                            aria-hidden
                          >
                            {
                              rides.filter((r) => r.status === BuggyStatus.SEARCHING)
                                .length
                            }
                          </span>
                        </h3>
                        <p
                          aria-live="polite"
                          className="m-0 mt-0.5 flex min-w-0 flex-wrap items-baseline justify-start gap-x-1.5 gap-y-0 text-left leading-tight"
                        >
                          <span className="shrink-0 font-bold text-[11px] text-gray-900">
                            {t('rp_ai_auto_label')}
                          </span>
                          <span
                            className={`min-w-0 text-left text-[10px] font-medium leading-tight sm:text-[11px] ${fleetConfig.autoAssignEnabled ? "text-emerald-700" : "text-gray-600"}`}
                          >
                            {t('rp_auto_ai_assign_detail')
                              .replace('{n}', String(autoAssignWaitMinutes))
                              .replace(
                                '{state}',
                                fleetConfig.autoAssignEnabled
                                  ? t('rp_on')
                                  : t('rp_off'),
                              )}
                          </span>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 pt-0.5 md:gap-2">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={fleetConfig.autoAssignEnabled}
                          aria-label={t('rp_auto_ai_assign_switch_tooltip').replace(
                            '{n}',
                            String(autoAssignWaitMinutes),
                          )}
                          onClick={() => {
                            setFleetConfig((fc) => {
                              const next = {
                                ...fc,
                                autoAssignEnabled: !fc.autoAssignEnabled,
                              };
                              try {
                                localStorage.setItem(
                                  "fleetConfig",
                                  JSON.stringify(next),
                                );
                              } catch {
                                /* ignore */
                              }
                              return next;
                            });
                          }}
                          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full touch-manipulation transition-colors ${
                            fleetConfig.autoAssignEnabled
                              ? "bg-emerald-600"
                              : "bg-gray-300"
                          }`}
                          title={t('rp_auto_ai_assign_switch_tooltip').replace(
                            '{n}',
                            String(autoAssignWaitMinutes),
                          )}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                              fleetConfig.autoAssignEnabled
                                ? "translate-x-6"
                                : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                    <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5 md:gap-2">
                      {!hideCreateInDispatch && (
                        <button
                          type="button"
                          onClick={() => setShowCreateRideModal(true)}
                          className="flex items-center gap-1 px-2 md:px-2.5 py-1 md:py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] md:text-xs font-semibold rounded min-h-8 md:min-h-0 touch-manipulation shrink-0"
                          title={t('rp_create_new_ride_title')}
                        >
                          <Plus size={14} className="flex-shrink-0" aria-hidden="true" />
                          <span className="hidden sm:inline whitespace-nowrap">{t('rp_create_ride_title')}</span>
                          <span className="sm:hidden">{t('rp_create')}</span>
                        </button>
                      )}
                      {(() => {
                        const pendingRides = rides.filter(
                          (r) => r.status === BuggyStatus.SEARCHING,
                        );
                        let mergeCount = 0;
                        for (let i = 0; i < pendingRides.length - 1; i++) {
                          for (let j = i + 1; j < pendingRides.length; j++) {
                            if (
                              canCombineRides(pendingRides[i], pendingRides[j])
                            ) {
                              mergeCount++;
                            }
                          }
                        }
                        if (mergeCount === 0) return null;
                        return (
                          <button
                            onClick={() => setShowMergeModal(true)}
                            className="flex shrink-0 items-center gap-1 px-2 md:px-2.5 py-1 md:py-1 bg-blue-500 hover:bg-blue-600 text-white text-[10px] md:text-xs font-semibold rounded min-h-8 md:min-h-0 touch-manipulation"
                            title={t('rp_view_merge_options')}
                          >
                            <span>🔗</span>
                            <span className="hidden sm:inline">Merge ({mergeCount})</span>
                            <span className="sm:hidden">({mergeCount})</span>
                          </button>
                        );
                      })()}
                      {aiAssignmentProgress.isProcessing && (
                        <div className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 border border-blue-200 rounded-lg">
                          <Loader2 size={12} className="text-blue-600 animate-spin" />
                          <span className="text-[10px] md:text-xs text-blue-700 font-medium">
                            AI: {aiAssignmentProgress.processedCount}/{aiAssignmentProgress.totalCount}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 mb-2">
                    <div className="relative">
                      <Search
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                        size={14}
                        aria-hidden
                      />
                      <input
                        type="search"
                        value={pendingColumnSearch}
                        onChange={(e) => setPendingColumnSearch(e.target.value)}
                        placeholder={t("rp_column_search_placeholder")}
                        className="w-full pl-8 pr-2 py-1.5 text-xs border border-gray-200 rounded-lg bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400"
                        aria-label={t("rp_column_search_placeholder")}
                      />
                    </div>
                  </div>
                  <div className="space-y-2 flex-1 min-h-0 overflow-y-auto overscroll-contain">
                    {rides.filter((r) => r.status === BuggyStatus.SEARCHING)
                      .length === 0 ? (
                      <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/90 px-4 py-6 text-center">
                        <div className="mx-auto w-10 h-10 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center text-gray-400 mb-2">
                          <List size={20} strokeWidth={2} aria-hidden />
                        </div>
                        <p className="text-sm font-medium text-gray-800">
                          {t('rp_no_pending_rides')}
                        </p>
                        <p className="text-[11px] text-gray-500 mt-1.5 leading-relaxed">
                          {t('rp_waiting_assignments_hint')}
                        </p>
                        {!hideCreateInDispatch ? (
                          <button
                            type="button"
                            onClick={() => setShowCreateRideModal(true)}
                            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 touch-manipulation"
                          >
                            <Plus size={14} aria-hidden />
                            {t('rp_create_ride_title')}
                          </button>
                        ) : null}
                      </div>
                    ) : (
                      (() => {
                        // Sort by wait time (longest first) and map to display
                        const allPendingRides = rides
                          .filter((r) => r.status === BuggyStatus.SEARCHING)
                          .map((ride) => {
                            const waitTime = Math.floor(
                              (Date.now() - ride.timestamp) / 1000,
                            );
                            return { ride, waitTime };
                          })
                          .sort((a, b) => b.waitTime - a.waitTime); // Longest wait first

                        const pendingQ = pendingColumnSearch.trim().toLowerCase();
                        const filteredPendingRides = pendingQ
                          ? allPendingRides.filter(({ ride }) => {
                              const guest = (ride.guestName || "").toLowerCase();
                              const room = String(ride.roomNumber || "").toLowerCase();
                              const pickup = (ride.pickup || "").toLowerCase();
                              const dest = (ride.destination || "").toLowerCase();
                              return (
                                guest.includes(pendingQ) ||
                                room.includes(pendingQ) ||
                                pickup.includes(pendingQ) ||
                                dest.includes(pendingQ)
                              );
                            })
                          : allPendingRides;

                        const totalPendingCount = filteredPendingRides.length;
                        const pendingRides = filteredPendingRides.slice(0, pendingRidesLimit);

                        if (filteredPendingRides.length === 0) {
                          return (
                            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/90 px-4 py-6 text-center">
                              <p className="text-xs font-medium text-gray-700">
                                {t("rp_search_no_results")}
                              </p>
                            </div>
                          );
                        }

                        return (
                          <>
                            {pendingRides.map(({ ride, waitTime }, index) => {
                              let waitTimeText = "";
                              if (waitTime < 60) {
                                waitTimeText = `${waitTime}s`;
                              } else if (waitTime < 3600) {
                                waitTimeText = `${Math.floor(waitTime / 60)}m ${waitTime % 60}s`;
                              } else if (waitTime < 86400) {
                                waitTimeText = `${Math.floor(waitTime / 3600)}h ${Math.floor((waitTime % 3600) / 60)}m`;
                              } else {
                                waitTimeText = `${Math.floor(waitTime / 86400)}d ${Math.floor((waitTime % 86400) / 3600)}h`;
                              }

                              // Determine urgency level based on wait time
                              let urgencyLevel: "normal" | "warning" | "urgent" =
                                "normal";
                              if (waitTime >= 600) urgencyLevel = "urgent";
                              else if (waitTime >= 300) urgencyLevel = "warning";

                              const styles = {
                                urgent: {
                                  bg: "bg-red-50",
                                  border: "border-red-300",
                                  badge: "bg-red-100 text-red-700",
                                },
                                warning: {
                                  bg: "bg-orange-50",
                                  border: "border-orange-300",
                                  badge: "bg-orange-100 text-orange-700",
                                },
                                normal: {
                                  bg: "bg-white",
                                  border: "border-gray-200",
                                  badge: "bg-gray-100 text-gray-600",
                                },
                              };
                              const style = styles[urgencyLevel];

                              return (
                                <React.Fragment key={ride.id}>
                                  {/* Mobile: swipeable card (swipe right=assign, left=cancel) */}
                                  <div className="md:hidden">
                                    <SwipeableRideCard
                                      ride={ride}
                                      waitTimeSeconds={waitTime}
                                      onTap={(r) => {
                                        setSelectedRideForDetail(r);
                                        setShowDetailRequestModal(true);
                                      }}
                                      onAssign={(r) => {
                                        setSelectedRideForAssign(r);
                                        setShowManualAssignModal(true);
                                      }}
                                      onCancel={(r) => {
                                        if (r.id) void cancelRide(r.id).then(() => getRides().then(setRides));
                                      }}
                                    />
                                  </div>
                                  {/* Desktop: full card with inline actions */}
                                  <div
                                    className={`hidden md:block ${style.bg} ${style.border} p-2 md:p-2.5 rounded-lg border cursor-pointer hover:shadow-md hover:border-emerald-400 touch-manipulation`}
                                    onClick={() => {
                                      setSelectedRideForDetail(ride);
                                      setShowDetailRequestModal(true);
                                    }}
                                  >
                                    {/* Header Row: Room + Guest + Pax + Wait Time */}
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                      <div className="flex items-center gap-1 md:gap-1.5 min-w-0 flex-1">
                                        <span className="font-semibold text-xs md:text-sm text-gray-800">
                                          #{ride.roomNumber}
                                        </span>
                                        <span className="text-[10px] md:text-xs text-gray-500 truncate">
                                          {ride.guestName}
                                        </span>
                                        <span className="text-[9px] md:text-[10px] text-gray-500 flex-shrink-0">
                                          {t('rp_pax_short').replace('{{n}}', String(ride.guestCount || 1))}
                                        </span>
                                      </div>
                                      <span
                                        className={`text-[9px] md:text-[10px] px-1.5 py-0.5 rounded font-bold flex-shrink-0 ${style.badge}`}
                                      >
                                        {waitTimeText}
                                      </span>
                                    </div>

                                    {/* Route Row */}
                                    <div className="flex items-center gap-1 md:gap-1.5 text-[10px] md:text-xs mt-1 flex-wrap">
                                      <span className="text-gray-500 flex-shrink-0">From:</span>
                                      <span className="text-gray-700 font-medium truncate min-w-0">
                                        {ride.pickup}
                                      </span>
                                      <span className="text-gray-400 flex-shrink-0">→</span>
                                      <span className="text-gray-500 flex-shrink-0">To:</span>
                                      <span className="text-gray-700 font-medium truncate min-w-0">
                                        {displayDestination(ride.destination, t)}
                                      </span>
                                    </div>

                                    {/* Notes - if exists */}
                                    {ride.notes && ride.notes.trim() && (
                                      <div className="text-[9px] md:text-[10px] text-amber-600 truncate mt-1">
                                        Note: {ride.notes}
                                      </div>
                                    )}

                                    {/* Action Buttons */}
                                    <div className="mt-2 pt-2 border-t border-gray-200/60 flex gap-2">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (ride.id) void cancelRide(ride.id).then(() => getRides().then(setRides));
                                        }}
                                        className="flex-shrink-0 bg-red-50 text-red-600 text-[10px] md:text-xs font-semibold px-2 md:px-3 py-2 md:py-1.5 rounded-md hover:bg-red-100 border border-red-200 min-h-[36px] md:min-h-0 touch-manipulation"
                                      >
                                        {t('rp_cancel')}
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedRideForAssign(ride);
                                          setShowManualAssignModal(true);
                                        }}
                                        className="flex-1 bg-emerald-600 text-white text-[10px] md:text-xs font-semibold px-2 md:px-3 py-2 md:py-1.5 rounded-md hover:bg-emerald-700 min-h-[36px] md:min-h-0 touch-manipulation"
                                      >
                                        {t('rp_assign_driver')}
                                      </button>
                                    </div>
                                  </div>
                                </React.Fragment>
                              );
                            })}
                            {/* Load More Button for Pending Rides */}
                            {totalPendingCount > pendingRidesLimit && (
                              <button
                                onClick={() => setPendingRidesLimit(prev => prev + 10)}
                                className="w-full mt-2 py-2 px-3 text-[10px] md:text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 touch-manipulation min-h-[40px] flex items-center justify-center gap-1"
                                aria-label={`Load more pending rides. ${totalPendingCount - pendingRidesLimit} remaining`}
                              >
                                <span>⬇</span>
                                <span>{t('rp_load_more')} ({totalPendingCount - pendingRidesLimit} {t('rp_remaining')})</span>
                              </button>
                            )}
                          </>
                        );
                      })()
                    )}
                  </div>
                </div>

                {/* Column 2: Driver Fleet — fills grid row; list/map scroll inside */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-3.5 md:p-3 flex flex-col min-h-0 max-h-[650px]">
                  <div className="shrink-0 flex flex-col gap-2 mb-3">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-bold text-sm text-gray-800 leading-snug">
                        {t('rp_driver_fleet')} (
                        {users
                          .filter((u) => u.role === UserRole.DRIVER)
                          .filter((driver) => {
                            const driverIdStr = driver.id
                              ? String(driver.id)
                              : "";
                            const hasActiveRide = rides.some((r) => {
                              const rideDriverId = r.driverId
                                ? String(r.driverId)
                                : "";
                              return (
                                rideDriverId === driverIdStr &&
                                (r.status === BuggyStatus.ASSIGNED ||
                                  r.status === BuggyStatus.ARRIVING ||
                                  r.status === BuggyStatus.ON_TRIP)
                              );
                            });
                            const isOnline =
                              driver.updatedAt &&
                              Date.now() - driver.updatedAt < 30000;
                            return isOnline || hasActiveRide;
                          }).length}{" "}
                        {t('rp_online').toLowerCase()})
                      </h3>
                      <div className="flex gap-1 flex-shrink-0">
                        <button
                          onClick={() => setDriverViewMode("LIST")}
                          className={`p-2 rounded-md min-h-[40px] min-w-[40px] touch-manipulation flex items-center justify-center ${driverViewMode === "LIST"
                            ? "text-blue-600 bg-blue-50"
                            : "text-gray-400 hover:text-gray-600"
                            }`}
                          title={t('rp_list_view')}
                          type="button"
                        >
                          <List size={18} />
                        </button>
                        <button
                          onClick={() => setDriverViewMode("MAP")}
                          className={`p-2 rounded-md min-h-[40px] min-w-[40px] touch-manipulation flex items-center justify-center ${driverViewMode === "MAP"
                            ? "text-blue-600 bg-blue-50"
                            : "text-gray-400 hover:text-gray-600"
                            }`}
                          title={t('rp_map_view')}
                          type="button"
                        >
                          <MapIcon size={18} />
                        </button>
                      </div>
                    </div>
                    <div
                      className="flex w-full rounded-lg p-0.5 border border-gray-200 bg-gray-100 gap-0.5"
                      role="group"
                      aria-label="Filter drivers"
                    >
                      <button
                        type="button"
                        onClick={() => setDriverFilter("ALL")}
                        className={`flex-1 min-w-0 px-1.5 sm:px-3 py-1.5 text-xs sm:text-sm rounded-md touch-manipulation min-h-[36px] font-semibold leading-tight ${driverFilter === "ALL"
                          ? "bg-white text-blue-700 shadow-sm border border-gray-200/80"
                          : "text-slate-500 hover:text-slate-700"
                          }`}
                      >
                        {t('rp_all')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDriverFilter("BUSY")}
                        className={`flex-1 min-w-0 px-1.5 sm:px-3 py-1.5 text-xs sm:text-sm rounded-md touch-manipulation min-h-[36px] font-semibold leading-tight ${driverFilter === "BUSY"
                          ? "bg-white text-orange-700 shadow-sm border border-orange-200/80"
                          : "text-slate-500 hover:text-slate-700"
                          }`}
                      >
                        {t('rp_on_ride')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDriverFilter("AVAILABLE")}
                        className={`flex-1 min-w-0 px-1.5 sm:px-3 py-1.5 text-xs sm:text-sm rounded-md touch-manipulation min-h-[36px] font-semibold leading-tight ${driverFilter === "AVAILABLE"
                          ? "bg-white text-emerald-700 shadow-sm border border-emerald-200/80"
                          : "text-slate-500 hover:text-slate-600"
                          }`}
                      >
                        {t('rp_free')}
                      </button>
                    </div>
                    <div className="relative mt-2">
                      <Search
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                        size={14}
                        aria-hidden
                      />
                      <input
                        type="search"
                        value={driverColumnSearch}
                        onChange={(e) => setDriverColumnSearch(e.target.value)}
                        placeholder={t("rp_column_search_placeholder")}
                        className="w-full pl-8 pr-2 py-1.5 text-xs border border-gray-200 rounded-lg bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400"
                        aria-label={t("rp_column_search_placeholder")}
                      />
                    </div>
                  </div>
                  {driverViewMode === "LIST" ? (
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-2">
                      {(() => {
                        const driverUsers = users.filter(
                          (u) => u.role === UserRole.DRIVER,
                        );

                        const rideUrgencyRank = (status: BuggyStatus): number => {
                          if (status === BuggyStatus.ON_TRIP) return 1;
                          if (status === BuggyStatus.ARRIVING) return 2;
                          if (status === BuggyStatus.ASSIGNED) return 3;
                          return 9;
                        };

                        const sortedDrivers = driverUsers
                          .map((driver) => {
                            const driverIdStr = driver.id
                              ? String(driver.id)
                              : "";
                            const driverRides = rides.filter((r) => {
                              const rideDriverId = r.driverId
                                ? String(r.driverId)
                                : "";
                              return (
                                rideDriverId === driverIdStr &&
                                (r.status === BuggyStatus.ASSIGNED ||
                                  r.status === BuggyStatus.ARRIVING ||
                                  r.status === BuggyStatus.ON_TRIP)
                              );
                            });
                            const hasActiveRide = driverRides.length > 0;

                            let driverStatus:
                              | "AVAILABLE"
                              | "BUSY"
                              | "NEAR_COMPLETION"
                              | "OFFLINE" = "OFFLINE";

                            if (hasActiveRide) {
                              const hasNearCompletion = driverRides.some(
                                (r) => {
                                  if (
                                    r.status === BuggyStatus.ON_TRIP &&
                                    r.pickedUpAt
                                  ) {
                                    const tripDuration = Math.floor(
                                      (Date.now() - r.pickedUpAt) / 1000,
                                    );
                                    return tripDuration > 180;
                                  }
                                  return false;
                                },
                              );
                              driverStatus = hasNearCompletion
                                ? "NEAR_COMPLETION"
                                : "BUSY";
                            } else if (driver.updatedAt) {
                              const timeSinceUpdate =
                                Date.now() - driver.updatedAt;
                              driverStatus =
                                timeSinceUpdate < 30000
                                  ? "AVAILABLE"
                                  : "OFFLINE";
                            } else {
                              driverStatus = "OFFLINE";
                            }

                            const minRideUrgency = hasActiveRide
                              ? Math.min(
                                ...driverRides.map((r) =>
                                  rideUrgencyRank(r.status),
                                ),
                              )
                              : 99;

                            return {
                              driver,
                              driverRides,
                              hasActiveRide,
                              driverStatus,
                              minRideUrgency,
                            };
                          })
                          .sort((a, b) => {
                            if (a.hasActiveRide !== b.hasActiveRide) {
                              return a.hasActiveRide ? -1 : 1;
                            }
                            if (
                              a.hasActiveRide &&
                              b.hasActiveRide &&
                              a.minRideUrgency !== b.minRideUrgency
                            ) {
                              return a.minRideUrgency - b.minRideUrgency;
                            }
                            if (!a.hasActiveRide && !b.hasActiveRide) {
                              const idle = (s: typeof a.driverStatus) =>
                                s === "AVAILABLE" ? 0 : 1;
                              const ai = idle(a.driverStatus);
                              const bi = idle(b.driverStatus);
                              if (ai !== bi) return ai - bi;
                            }
                            return (a.driver.lastName || "").localeCompare(
                              b.driver.lastName || "",
                            );
                          });

                        const filteredDrivers =
                          driverFilter === "ALL"
                            ? sortedDrivers
                            : driverFilter === "AVAILABLE"
                              ? sortedDrivers.filter(
                                (d) => d.driverStatus === "AVAILABLE",
                              )
                              : sortedDrivers.filter((d) => d.hasActiveRide);

                        const driverQ = driverColumnSearch.trim().toLowerCase();
                        const searchFilteredDrivers = driverQ
                          ? filteredDrivers.filter(({ driver, driverRides }) => {
                              const first = (driver.firstName || "").toLowerCase();
                              const last = (driver.lastName || "").toLowerCase();
                              const full = (driver.fullName || "").toLowerCase();
                              const nameBlob = `${first} ${last} ${full}`.trim();
                              if (
                                nameBlob.includes(driverQ) ||
                                first.includes(driverQ) ||
                                last.includes(driverQ) ||
                                full.includes(driverQ)
                              ) {
                                return true;
                              }
                              for (const ride of driverRides) {
                                const guest = (ride.guestName || "").toLowerCase();
                                const room = String(ride.roomNumber || "").toLowerCase();
                                const pickup = (ride.pickup || "").toLowerCase();
                                const dest = (ride.destination || "").toLowerCase();
                                if (
                                  guest.includes(driverQ) ||
                                  room.includes(driverQ) ||
                                  pickup.includes(driverQ) ||
                                  dest.includes(driverQ)
                                ) {
                                  return true;
                                }
                                const guestInfoKey = String(ride.roomNumber).includes('+')
                                  ? String(ride.roomNumber).split('+')[0]
                                  : String(ride.roomNumber);
                                const gi = guestInfoCache[guestInfoKey];
                                const cachedGuest = (gi?.last_name || "").toLowerCase();
                                if (cachedGuest.includes(driverQ)) return true;
                              }
                              return false;
                            })
                          : filteredDrivers;

                        const totalDriverCount = searchFilteredDrivers.length;
                        const paginatedDrivers = searchFilteredDrivers.slice(
                          0,
                          driverListLimit,
                        );

                        return (
                          <>
                            {paginatedDrivers.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/90 px-3 py-8 text-center">
                                <p className="text-xs font-medium text-gray-700">
                                  {filteredDrivers.length > 0 && driverQ
                                    ? t("rp_search_no_results")
                                    : t('rp_no_drivers_filter')}
                                </p>
                                {filteredDrivers.length === 0 || !driverQ ? (
                                  <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">
                                    {t('rp_switch_filter_hint')}
                                  </p>
                                ) : null}
                              </div>
                            ) : null}
                            {paginatedDrivers.map(
                              ({
                                driver,
                                driverRides,
                                hasActiveRide,
                                driverStatus,
                              }) => {
                                const driverDisplayName =
                                  driver.lastName || "Unknown";
                                const driverLocation = getDriverLocation(driver);

                                // Status styling
                                const statusStyles = {
                                  AVAILABLE: {
                                    bg: "bg-green-50",
                                    border: "border-green-300",
                                    pill: "bg-white text-emerald-900 border border-emerald-200/90",
                                    labelKey: "rp_driver_status_online" as const,
                                  },
                                  NEAR_COMPLETION: {
                                    bg: "bg-blue-50",
                                    border: "border-blue-300",
                                    pill: "bg-white text-blue-900 border border-blue-200/90",
                                    labelKey: "rp_driver_status_finishing" as const,
                                  },
                                  BUSY: {
                                    bg: "bg-orange-50",
                                    border: "border-orange-300",
                                    pill: "bg-white text-amber-900 border border-orange-200/90",
                                    labelKey: "rp_driver_status_busy" as const,
                                  },
                                  OFFLINE: {
                                    bg: "bg-gray-50",
                                    border: "border-gray-200",
                                    pill: "bg-white text-gray-700 border border-gray-300/90",
                                    labelKey: "rp_driver_status_offline" as const,
                                  },
                                };
                                const style = statusStyles[driverStatus];
                                const statusLabel = t(style.labelKey);

                                return (
                                  <div
                                    key={driver.id}
                                    className={`${style.bg} ${style.border} p-2 sm:p-2.5 md:p-3 rounded-xl border shadow-sm`}
                                  >
                                    {/* Driver header: stack on narrow screens so type stays readable */}
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2.5">
                                      <div className="min-w-0 flex-1">
                                        <div className="font-bold text-sm sm:text-base text-gray-900 leading-tight truncate">
                                          {driverDisplayName}
                                        </div>
                                        {hasActiveRide ? (
                                          <div className="text-xs text-gray-600 mt-0.5 font-medium">
                                            {driverRides.length === 1
                                              ? t('rp_driver_active_job_one').replace(
                                                '{{n}}',
                                                String(driverRides.length),
                                              )
                                              : t('rp_driver_active_job_many').replace(
                                                '{{n}}',
                                                String(driverRides.length),
                                              )}
                                          </div>
                                        ) : null}
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1.5 sm:justify-end sm:flex-shrink-0">
                                        {/* Read-only status (outline pill — not a button) */}
                                        <span
                                          className={`text-[11px] sm:text-xs px-2 py-0.5 rounded-lg font-semibold ${style.pill} inline-flex items-center gap-1 select-none`}
                                          role="status"
                                          aria-label={t("rp_driver_status_aria").replace(
                                            "{status}",
                                            statusLabel,
                                          )}
                                        >
                                          {driverStatus === "AVAILABLE" && (
                                            <>
                                              <span className="relative flex h-2.5 w-2.5 shrink-0">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-300 opacity-75"></span>
                                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-200"></span>
                                              </span>
                                              <CheckCircle size={14} className="hidden sm:inline shrink-0" aria-hidden="true" />
                                            </>
                                          )}
                                          {driverStatus === "NEAR_COMPLETION" && (
                                            <Loader2 size={14} className="animate-spin shrink-0" aria-hidden="true" />
                                          )}
                                          {driverStatus === "BUSY" && (
                                            <Car size={14} className="shrink-0" aria-hidden="true" />
                                          )}
                                          {driverStatus === "OFFLINE" && (
                                            <span className="w-2.5 h-2.5 rounded-full bg-gray-300 inline-block shrink-0" aria-hidden="true"></span>
                                          )}
                                          <span>{statusLabel}</span>
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => void handleToggleDriverStatus(driver)}
                                          className={`text-[11px] sm:text-xs px-2 py-1 rounded-lg font-semibold text-white shadow-sm min-h-8 sm:min-h-7 touch-manipulation border border-black/10 ${
                                            driverStatus === "OFFLINE"
                                              ? "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800"
                                              : "bg-amber-600 hover:bg-amber-700 active:bg-emerald-800"
                                          }`}
                                          title={
                                            driverStatus === "OFFLINE"
                                              ? "Mark driver online (10h session)"
                                              : "Mark driver offline"
                                          }
                                        >
                                          {driverStatus === "OFFLINE"
                                            ? t('rp_set_online')
                                            : t('rp_set_offline')}
                                        </button>
                                      </div>
                                    </div>

                                    {driver.id ? (
                                      driverFleetMdUp ? (
                                        <FleetDriverVehicleAssignmentPanel
                                          driverId={String(driver.id)}
                                          hasActiveRides={hasActiveRide}
                                        />
                                      ) : (
                                        <details className="group/details mt-2.5 border-t border-gray-200/80 pt-1.5">
                                          <summary className="flex cursor-pointer items-center justify-between gap-2 text-[11px] font-semibold text-gray-600 uppercase tracking-wide py-1 list-none [&::-webkit-details-marker]:hidden min-h-[36px] sm:min-h-0">
                                            <span>{t('rp_vehicle_assignment')}</span>
                                            <ChevronDown
                                              size={14}
                                              className="text-gray-400 shrink-0 opacity-80 group-open/details:rotate-180 transition-transform duration-200"
                                              aria-hidden
                                            />
                                          </summary>
                                          <FleetDriverVehicleAssignmentPanel
                                            driverId={String(driver.id)}
                                          />
                                        </details>
                                      )
                                    ) : null}

                                    {/* Active Rides - Compact List */}
                                    {hasActiveRide && (
                                      <div className="mt-2.5 space-y-1.5">
                                        {driverRides.map((ride, idx) => {
                                          const tripProgress =
                                            ride.status === BuggyStatus.ON_TRIP &&
                                              ride.pickedUpAt
                                              ? Math.floor(
                                                (Date.now() - ride.pickedUpAt) /
                                                60000,
                                              )
                                              : null;
                                          const guestInfoKey = String(ride.roomNumber).includes('+')
                                            ? String(ride.roomNumber).split('+')[0]
                                            : ride.roomNumber;
                                          const guestInfo =
                                            guestInfoCache[guestInfoKey];

                                          return (
                                            <div
                                              key={ride.id || idx}
                                              className="bg-white/70 rounded-xl px-2.5 py-2 border border-gray-200/60 cursor-pointer hover:bg-white hover:border-emerald-300/80 transition-colors shadow-sm"
                                              onClick={() => {
                                                setSelectedRideForDetail(ride);
                                                setShowDetailRequestModal(true);
                                              }}
                                            >
                                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                                                <div className="min-w-0 flex-1 space-y-1">
                                                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                                                    <span className="font-bold text-gray-900 tabular-nums">
                                                      #{ride.roomNumber}
                                                    </span>
                                                    {guestInfo ? (
                                                      <span className="text-gray-600 font-medium truncate max-w-[min(100%,12rem)] sm:max-w-none">
                                                        {guestInfo.last_name}
                                                      </span>
                                                    ) : null}
                                                    <span className="text-[11px] text-gray-500 font-medium">
                                                      {t('rp_pax_short').replace(
                                                        '{{n}}',
                                                        String(ride.guestCount || 1),
                                                      )}
                                                    </span>
                                                    <span
                                                      className={`text-xs px-2 py-0.5 rounded-lg font-semibold border ${ride.status ===
                                                        BuggyStatus.ON_TRIP
                                                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                                        : ride.status ===
                                                          BuggyStatus.ARRIVING
                                                          ? "bg-blue-50 text-blue-800 border-blue-200"
                                                          : "bg-amber-50 text-amber-900 border-amber-200"
                                                        }`}
                                                    >
                                                      {ride.status ===
                                                        BuggyStatus.ON_TRIP
                                                        ? t('rp_status_on_trip')
                                                        : ride.status ===
                                                          BuggyStatus.ARRIVING
                                                          ? t('rp_status_arriving')
                                                        : t('rp_status_assigned')}
                                                    </span>
                                                    {tripProgress !== null ? (
                                                      <span className="text-xs text-gray-500 font-medium">
                                                        {tripProgress}m
                                                      </span>
                                                    ) : null}
                                                  </div>
                                                  <div className="text-xs text-gray-700 leading-snug break-words">
                                                    <span className="font-medium text-gray-800">{ride.pickup}</span>
                                                    <span className="mx-1 text-gray-400" aria-hidden>→</span>
                                                    <span>{displayDestination(ride.destination, t)}</span>
                                                  </div>
                                                </div>
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (
                                                      ride.status ===
                                                      BuggyStatus.ON_TRIP
                                                    ) {
                                                      void handleEndRide(
                                                        ride.id,
                                                      );
                                                    } else {
                                                      void handlePickupGuest(
                                                        ride.id,
                                                      );
                                                    }
                                                  }}
                                                  className={`w-full sm:w-auto justify-center text-xs px-3 py-2 rounded-xl font-semibold flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] touch-manipulation text-white shadow-sm border border-black/10 shrink-0 ${
                                                    ride.status ===
                                                    BuggyStatus.ON_TRIP
                                                      ? "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800"
                                                      : "bg-blue-600 hover:bg-blue-700 active:bg-blue-800"
                                                  }`}
                                                >
                                                  {ride.status ===
                                                    BuggyStatus.ON_TRIP ? (
                                                    <>
                                                      <CheckCircle size={16} className="shrink-0" />
                                                      <span>{t('rp_complete_trip')}</span>
                                                    </>
                                                  ) : (
                                                    t('rp_pickup')
                                                  )}
                                                </button>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              },
                            )}
                            {/* Load More Button for Driver Fleet */}
                            {totalDriverCount > driverListLimit &&
                              paginatedDrivers.length > 0 ? (
                              <button
                                onClick={() => setDriverListLimit(prev => prev + 15)}
                                className="w-full mt-2 py-2 px-3 text-[10px] md:text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 touch-manipulation min-h-[40px] flex items-center justify-center gap-1"
                                aria-label={`Load more drivers. ${totalDriverCount - driverListLimit} remaining`}
                                type="button"
                              >
                                <span>⬇</span>
                                <span>{t('rp_load_more')} ({totalDriverCount - driverListLimit} {t('rp_remaining')})</span>
                              </button>
                            ) : null}
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    // MAP VIEW - Google Maps (fills column below header; min height on small stacked layout)
                    <div className="flex-1 relative bg-emerald-50 overflow-hidden min-h-[min(360px,55vh)] lg:min-h-0 rounded-md border border-gray-200">
                      {mapError ? (
                        <LeafletFallbackMap
                            users={users}
                            rides={rides}
                            resolveDriverCoordinates={resolveDriverCoordinates}
                            driverFilter={driverFilter}
                            resortCenter={resortCenter}
                        />
                      ) : (
                        <div ref={mapRef} className="w-full h-full" />
                      )}
                      <div className="absolute bottom-2 left-2 bg-white/90 p-2 rounded text-[10px] shadow border border-gray-200 z-10">
                        <div className="flex items-center mb-1 text-gray-800">
                          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5"></div>{" "}
                          {t('rp_available_driver')}
                        </div>
                        <div className="flex items-center text-gray-800">
                          <div className="w-2.5 h-2.5 rounded-full bg-orange-500 mr-1.5"></div>{" "}
                          {t('rp_busy_on_trip')}
                        </div>
                        {mapError && (
                          <div className="mt-1 text-blue-600 font-bold text-[9px] flex items-center">
                            <MapPin size={8} className="mr-1" /> OpenStreetMap
                          </div>
                        )}
                        {!mapError && (
                          <div className="mt-1 text-emerald-600 font-bold text-[9px] flex items-center">
                            <MapPin size={8} className="mr-1" /> {t('rp_realtime_gps')}
                          </div>
                        )}
                      </div>
                      {!mapError && mapInstance && (
                        <div className="absolute top-2 right-2 flex flex-col gap-1 z-10">
                          <button
                            onClick={() =>
                              mapInstance.setZoom(mapInstance.getZoom()! + 1)
                            }
                            className="bg-white/90 p-1.5 rounded shadow border border-gray-200 hover:bg-white"
                            title={t('rp_zoom_in')}
                          >
                            <ZoomIn size={14} className="text-gray-700" />
                          </button>
                          <button
                            onClick={() =>
                              mapInstance.setZoom(mapInstance.getZoom()! - 1)
                            }
                            className="bg-white/90 p-1.5 rounded shadow border border-gray-200 hover:bg-white"
                            title={t('rp_zoom_out')}
                          >
                            <ZoomOut size={14} className="text-gray-700" />
                          </button>
                          <button
                            onClick={() => {
                              if (mapInstance) {
                                const driverUsers = users.filter(
                                  (u) => u.role === UserRole.DRIVER,
                                );
                                const bounds = new (window as any).google.maps.LatLngBounds();
                                driverUsers.forEach((driver) => {
                                  const driverIdStr = driver.id
                                    ? String(driver.id)
                                    : "";
                                  const hasActiveRide = rides.some((r) => {
                                    const rideDriverId = r.driverId
                                      ? String(r.driverId)
                                      : "";
                                    return (
                                      rideDriverId === driverIdStr &&
                                      (r.status === BuggyStatus.ASSIGNED ||
                                        r.status === BuggyStatus.ARRIVING ||
                                        r.status === BuggyStatus.ON_TRIP)
                                    );
                                  });
                                  const isOnline =
                                    driver.updatedAt &&
                                    Date.now() - driver.updatedAt < 30000;
                                  if (isOnline || hasActiveRide) {
                                    const coords = resolveDriverCoordinates(driver);
                                    bounds.extend(coords);
                                  }
                                });
                                mapInstance.fitBounds(bounds);
                              }
                            }}
                            className="bg-white/90 p-1.5 rounded shadow border border-gray-200 hover:bg-white"
                            title={t('rp_fit_all_drivers')}
                          >
                            <Navigation size={14} className="text-gray-700" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Column 3: Recent Completed — fills grid row height; list scrolls inside */}
                <div className="hidden lg:flex lg:flex-col lg:min-h-0 max-h-[650px] bg-white rounded-lg shadow-sm border border-gray-200 p-2 md:p-3">
                  <div className="flex justify-between items-center mb-2 md:mb-3 shrink-0">
                    <h3 className="font-bold text-xs md:text-sm text-gray-800">
                      {t('rp_recent_completed')}
                    </h3>
                  </div>
                  <div className="shrink-0 mb-2">
                    <div className="relative">
                      <Search
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                        size={14}
                        aria-hidden
                      />
                      <input
                        type="search"
                        value={completedColumnSearch}
                        onChange={(e) => { setCompletedColumnSearch(e.target.value); setCompletedPage(1); }}
                        placeholder={t("rp_column_search_placeholder")}
                        className="w-full pl-8 pr-2 py-1.5 text-xs border border-gray-200 rounded-lg bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400"
                        aria-label={t("rp_column_search_placeholder")}
                      />
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-1.5 pt-0.5">
                      {(() => {
                        const completedAll = rides
                          .filter((r) => r.status === BuggyStatus.COMPLETED)
                          .sort((a, b) => {
                            const timeA = a.completedAt || a.timestamp || 0;
                            const timeB = b.completedAt || b.timestamp || 0;
                            return timeB - timeA;
                          });

                        if (completedAll.length === 0) {
                          return (
                            <div className="text-center py-3 text-gray-400 text-[10px]">
                              {t('rp_no_completed_trips')}
                            </div>
                          );
                        }

                        const completedQ = completedColumnSearch.trim().toLowerCase();
                        const completedFiltered = completedQ
                          ? completedAll.filter((ride) => {
                              const room = String(ride.roomNumber || "").toLowerCase();
                              const guest = (ride.guestName || "").toLowerCase();
                              const pickup = (ride.pickup || "").toLowerCase();
                              const dest = (ride.destination || "").toLowerCase();
                              const rideDriverId = ride.driverId
                                ? String(ride.driverId)
                                : "";
                              const u = users.find(
                                (user) =>
                                  (user.id ? String(user.id) : "") === rideDriverId,
                              );
                              const driverBlob = [
                                u?.firstName,
                                u?.lastName,
                                u?.fullName,
                              ]
                                .filter(Boolean)
                                .join(" ")
                                .toLowerCase();
                              const guestInfoKey = String(ride.roomNumber).includes('+')
                                ? String(ride.roomNumber).split('+')[0]
                                : String(ride.roomNumber);
                              const gi = guestInfoCache[guestInfoKey];
                              const cachedGuest = (gi?.last_name || "").toLowerCase();
                              return (
                                room.includes(completedQ) ||
                                guest.includes(completedQ) ||
                                pickup.includes(completedQ) ||
                                dest.includes(completedQ) ||
                                driverBlob.includes(completedQ) ||
                                cachedGuest.includes(completedQ)
                              );
                            })
                          : completedAll;

                        const totalCompleted = completedFiltered.length;
                        const totalPages = Math.max(1, Math.ceil(totalCompleted / COMPLETED_PER_PAGE));
                        const safePage = Math.min(completedPage, totalPages);
                        const startIdx = (safePage - 1) * COMPLETED_PER_PAGE;
                        const completedRides = completedFiltered.slice(startIdx, startIdx + COMPLETED_PER_PAGE);

                        if (completedRides.length === 0) {
                          return (
                            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/90 px-3 py-6 text-center">
                              <p className="text-xs font-medium text-gray-700">
                                {t("rp_search_no_results")}
                              </p>
                            </div>
                          );
                        }

                        return (<>
                        {completedRides.map((ride) => {
                          // Find driver name
                          const rideDriverId = ride.driverId
                            ? String(ride.driverId)
                            : "";
                          const driver = users.find((u) => {
                            const userIdStr = u.id ? String(u.id) : "";
                            return userIdStr === rideDriverId;
                          });
                          const driverName = driver
                            ? driver.lastName || "Unknown"
                            : "N/A";

                          // Calculate time ago
                          const completedTime =
                            ride.completedAt || ride.timestamp || Date.now();
                          const timeAgo = Math.floor(
                            (Date.now() - completedTime) / 1000 / 60,
                          ); // minutes ago
                          let timeAgoText = "";
                          if (timeAgo < 1) {
                            timeAgoText = t("rp_time_just_now");
                          } else if (timeAgo < 60) {
                            timeAgoText = t("rp_time_minutes_ago").replace(
                              "{{n}}",
                              String(timeAgo),
                            );
                          } else {
                            timeAgoText = t("rp_time_hours_ago").replace(
                              "{{n}}",
                              String(Math.floor(timeAgo / 60)),
                            );
                          }

                          return (
                            <div
                              key={ride.id}
                              className="bg-gray-50 p-2.5 rounded-xl border border-gray-200 hover:bg-gray-100/90 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    <span className="font-bold text-sm text-gray-900 tabular-nums">
                                      #{ride.roomNumber}
                                    </span>
                                    <span className="text-xs text-gray-600 truncate max-w-[140px]">
                                      {driverName}
                                    </span>
                                    <span className="text-[10px] font-medium text-gray-500">
                                      {t('rp_pax_short').replace(
                                        '{{n}}',
                                        String(ride.guestCount || 1),
                                      )}
                                    </span>
                                    {ride.rating != null && (
                                      <span className="text-[9px] px-1 py-0.5 rounded font-bold bg-amber-100 text-amber-800 border border-amber-200/60">
                                        ★{ride.rating}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex flex-col items-end gap-0.5 shrink-0">
                                  <span className="text-[9px] px-1.5 py-0.5 rounded-md font-bold bg-emerald-100 text-emerald-800 border border-emerald-200/60">
                                    {t("rp_status_completed")}
                                  </span>
                                  <span className="text-[10px] text-gray-500">
                                    {timeAgoText}
                                  </span>
                                </div>
                              </div>

                              <div className="rounded-lg bg-white/90 border border-gray-200/80 px-2 py-1.5 space-y-1">
                                <div className="flex justify-between gap-2 text-[10px] leading-snug">
                                  <span className="text-gray-500 font-semibold shrink-0">
                                    {t("rp_detail_request_sent")}
                                  </span>
                                  <span className="text-gray-900 tabular-nums text-right break-words">
                                    {formatFullDateTime(
                                      ride.timestamp,
                                      dateLocale,
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between gap-2 text-[10px] leading-snug">
                                  <span className="text-gray-500 font-semibold shrink-0">
                                    {t("rp_detail_pickup_time")}
                                  </span>
                                  <span className="text-gray-900 tabular-nums text-right break-words">
                                    {formatFullDateTime(
                                      ride.pickedUpAt,
                                      dateLocale,
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between gap-2 text-[10px] leading-snug">
                                  <span className="text-gray-500 font-semibold shrink-0">
                                    {t("rp_detail_drop_time")}
                                  </span>
                                  <span className="text-gray-900 tabular-nums text-right break-words">
                                    {formatFullDateTime(
                                      ride.completedAt,
                                      dateLocale,
                                    )}
                                  </span>
                                </div>
                              </div>

                              <div className="space-y-2 pt-0.5 border-t border-gray-200/70">
                                <div>
                                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-0.5">
                                    {t("pickup_point")}
                                  </div>
                                  <div className="text-[11px] text-gray-900 font-medium leading-snug line-clamp-3">
                                    {ride.pickup}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-0.5">
                                    {t("destination")}
                                  </div>
                                  <div className="text-[11px] text-gray-900 font-medium leading-snug line-clamp-3">
                                    {displayDestination(ride.destination, t)}
                                  </div>
                                </div>
                              </div>

                              {ride.notes && ride.notes.trim() && (
                                <div className="text-[10px] text-amber-800 bg-amber-50/80 border border-amber-100 rounded-md px-2 py-1 line-clamp-2">
                                  {t("rp_note_label")}: {ride.notes}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {totalPages > 1 && (
                          <div className="flex items-center justify-between pt-2 pb-1 px-1">
                            <button
                              type="button"
                              disabled={safePage <= 1}
                              onClick={() => setCompletedPage((p) => Math.max(1, p - 1))}
                              className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed touch-manipulation min-h-[32px]"
                            >
                              ‹ {t('rp_prev') || 'Prev'}
                            </button>
                            <span className="text-[10px] font-medium text-gray-500 tabular-nums">
                              {safePage}/{totalPages} ({totalCompleted})
                            </span>
                            <button
                              type="button"
                              disabled={safePage >= totalPages}
                              onClick={() => setCompletedPage((p) => Math.min(totalPages, p + 1))}
                              className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed touch-manipulation min-h-[32px]"
                            >
                              {t('rp_next') || 'Next'} ›
                            </button>
                          </div>
                        )}
                        </>);
                      })()}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Merge Options Modal */}
          {showMergeModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 md:p-4">
              <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden relative">
                {/* Header */}
                <div className="bg-blue-600 text-white p-3 md:p-4 flex justify-between items-center rounded-t-xl flex-shrink-0">
                  <h3 className="text-base md:text-lg font-bold flex items-center gap-2">
                    🔗 {t('rp_merge_options')}
                  </h3>
                  <button
                    onClick={() => setShowMergeModal(false)}
                    className="text-white hover:text-gray-200 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 touch-manipulation flex items-center justify-center"
                  >
                    <X size={20} className="md:w-6 md:h-6" />
                  </button>
                </div>

                {/* Content */}
                <div className="p-3 md:p-4 overflow-y-auto flex-1">
                  {(() => {
                    const pendingRides = rides.filter(
                      (r) => r.status === BuggyStatus.SEARCHING,
                    );
                    const mergeOptions: Array<{
                      ride1: RideRequest;
                      ride2: RideRequest;
                      totalGuests: number;
                      isSameRoute: boolean;
                      key: string;
                      optimalRoute: {
                        pickup: string;
                        destination: string;
                        routePath: string[];
                        segments: RouteSegment[];
                        isChainTrip: boolean;
                      };
                    }> = [];

                    // Find all combinable pairs
                    for (let i = 0; i < pendingRides.length - 1; i++) {
                      for (let j = i + 1; j < pendingRides.length; j++) {
                        if (canCombineRides(pendingRides[i], pendingRides[j])) {
                          const ride1 = pendingRides[i];
                          const ride2 = pendingRides[j];
                          const totalGuests =
                            (ride1.guestCount || 1) + (ride2.guestCount || 1);
                          const optimalRoute = calculateOptimalMergeRoute(
                            ride1,
                            ride2,
                          );
                          const isSameRoute =
                            ride1.pickup === ride2.pickup &&
                            ride1.destination === ride2.destination;

                          mergeOptions.push({
                            ride1,
                            ride2,
                            totalGuests,
                            isSameRoute:
                              isSameRoute || optimalRoute.isChainTrip,
                            key: `merge-${ride1.id}-${ride2.id}`,
                            optimalRoute,
                          });
                        }
                      }
                    }

                    if (mergeOptions.length === 0) {
                      return (
                        <div className="text-center py-8 text-gray-500">
                          <p className="text-base md:text-lg">{t('rp_no_merge_options')}</p>
                          <p className="text-xs md:text-sm mt-2 px-4">
                            Need at least 2 pending rides with combined guests ≤
                            7
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2">
                        <p className="text-xs md:text-sm text-gray-600 mb-3">
                          Found {mergeOptions.length} merge option
                          {mergeOptions.length > 1 ? "s" : ""}. Click "Merge" to
                          combine.
                        </p>
                        {mergeOptions.map(
                          ({
                            ride1,
                            ride2,
                            totalGuests,
                            isSameRoute,
                            key,
                            optimalRoute,
                          }) => (
                            <div
                              key={key}
                              className="p-2 bg-blue-50 border border-blue-200 rounded-lg"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  {/* Header row: Guest Names + Tags + Routes */}
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded text-xs font-medium">
                                      {ride1.guestName || "Guest"}
                                    </span>
                                    <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md border border-gray-300 font-semibold text-xs">
                                      ({ride1.pickup} → {displayDestination(ride1.destination, t)})
                                    </span>
                                    <span className="text-blue-400 text-xs">
                                      +
                                    </span>
                                    <span className="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded text-xs font-medium">
                                      {ride2.guestName || "Guest"}
                                    </span>
                                    <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md border border-gray-300 font-semibold text-xs">
                                      ({ride2.pickup} → {displayDestination(ride2.destination, t)})
                                    </span>
                                    <span className="text-gray-400 text-xs">
                                      •
                                    </span>
                                    <span className="text-xs text-gray-600">
                                      {t('rp_merge_total_pax')
                                        .replace('{{current}}', String(totalGuests))
                                        .replace('{{max}}', '7')}
                                    </span>
                                    <span
                                      className={`text-xs px-1.5 py-0.5 rounded ${isSameRoute
                                        ? "bg-green-100 text-green-700"
                                        : "bg-yellow-100 text-yellow-700"
                                        }`}
                                    >
                                      {isSameRoute
                                        ? "Same"
                                        : optimalRoute.isChainTrip
                                          ? "Chain"
                                          : "Merge"}
                                    </span>
                                  </div>

                                  {/* Notes - inline if exists */}
                                  {(ride1.notes || ride2.notes) && (
                                    <div className="mt-1 text-xs text-amber-600 truncate">
                                      Note:{" "}
                                      {[ride1.notes, ride2.notes]
                                        .filter((n) => n?.trim())
                                        .join(" | ")}
                                    </div>
                                  )}
                                </div>

                                <button
                                  onClick={async () => {
                                    await handleMergeRides(ride1.id!, ride2.id!);
                                    setShowMergeModal(false);
                                  }}
                                  className={`px-3 md:px-3 py-2 md:py-1.5 rounded-md font-medium text-xs flex-shrink-0 min-h-[44px] md:min-h-0 touch-manipulation ${isSameRoute
                                    ? "bg-green-500 text-white hover:bg-green-600"
                                    : "bg-blue-500 text-white hover:bg-blue-600"
                                    }`}
                                >
                                  Merge
                                </button>
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Footer */}
                <div className="p-3 md:p-4 border-t bg-gray-50 flex justify-end">
                  <button
                    onClick={() => setShowMergeModal(false)}
                    className="w-full sm:w-auto px-4 py-3 md:py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium text-base md:text-sm min-h-[44px] md:min-h-0 touch-manipulation"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Create New Ride Modal */}
          <CreateRideModal
            isOpen={showCreateRideModal}
            isCreating={isCreatingRide}
            rideData={newRideData}
            locations={locations}
            onClose={() => setShowCreateRideModal(false)}
            onDataChange={setNewRideData}
            onSubmit={handleCreateRide}
          />

          {locationModal.isOpen && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 md:p-4">
              <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] flex flex-col">
                <div className="p-3 md:p-4 border-b flex justify-between items-center">
                  <h3 className="text-sm md:text-base lg:text-lg font-bold text-gray-800">
                    {locationModal.type === "pickup"
                      ? t('rp_select_pickup')
                      : t('rp_select_destination')}
                  </h3>
                  <button
                    onClick={() => {
                      setLocationModal({ isOpen: false, type: null });
                      setLocationFilterType("ALL");
                      if (locationModal.type === "pickup") {
                        setPickupSearchQuery("");
                      } else {
                        setDestinationSearchQuery("");
                      }
                    }}
                    className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 touch-manipulation flex items-center justify-center"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="p-3 md:p-4 space-y-3">
                  <input
                    type="text"
                    placeholder={t('rp_search_locations')}
                    className="w-full px-3 py-3 md:py-2.5 border border-gray-300 rounded-lg bg-white text-gray-900 text-base md:text-sm min-h-[44px] md:min-h-0"
                    onChange={(e) =>
                      locationModal.type === "pickup"
                        ? setPickupSearchQuery(e.target.value)
                        : setDestinationSearchQuery(e.target.value)
                    }
                  />
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    <button
                      onClick={() => setLocationFilterType("ALL")}
                      className={`px-3 md:px-4 py-2.5 md:py-2 rounded-lg text-xs md:text-sm font-medium whitespace-nowrap flex-shrink-0 min-h-[44px] md:min-h-0 touch-manipulation ${locationFilterType === "ALL"
                        ? "bg-emerald-600 text-white"
                        : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                        }`}
                    >
                      {t('rp_all')}
                    </button>
                    <button
                      onClick={() => setLocationFilterType("RESTAURANT")}
                      className={`px-3 md:px-4 py-2.5 md:py-2 rounded-lg text-xs md:text-sm font-medium whitespace-nowrap flex-shrink-0 min-h-[44px] md:min-h-0 touch-manipulation ${locationFilterType === "RESTAURANT"
                        ? "bg-emerald-600 text-white"
                        : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                        }`}
                    >
                      {t('rp_restaurant')}
                    </button>
                    <button
                      onClick={() => setLocationFilterType("FACILITY")}
                      className={`px-3 md:px-4 py-2.5 md:py-2 rounded-lg text-xs md:text-sm font-medium whitespace-nowrap flex-shrink-0 min-h-[44px] md:min-h-0 touch-manipulation ${locationFilterType === "FACILITY"
                        ? "bg-emerald-600 text-white"
                        : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                        }`}
                    >
                      {t('rp_public_areas')}
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-3 md:p-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {getFilteredLocations(
                      locationModal.type === "pickup"
                        ? pickupSearchQuery
                        : destinationSearchQuery,
                      locationFilterType,
                    ).map((loc) => {
                      const otherSelection =
                        locationModal.type === "pickup"
                          ? newRideData.destination
                          : newRideData.pickup;
                      const isSelected = loc.name === otherSelection;
                      return (
                        <button
                          key={loc.id}
                          disabled={isSelected}
                          onClick={() => {
                            if (locationModal.type === "pickup") {
                              setNewRideData((p) => ({
                                ...p,
                                pickup: loc.name,
                              }));
                              // Auto-advance to Destination
                              setLocationModal({ isOpen: true, type: "destination" });
                              setLocationFilterType("ALL");
                              setPickupSearchQuery(""); // Clear pickup query
                              setDestinationSearchQuery(""); // Ensure dest query is empty
                            } else {
                              setNewRideData((p) => ({
                                ...p,
                                destination: loc.name,
                              }));
                              setLocationModal({ isOpen: false, type: null });
                              setLocationFilterType("ALL");
                              setDestinationSearchQuery("");
                            }
                          }}
                          className={`w-full text-center p-3 md:p-2.5 rounded-lg text-xs md:text-sm min-h-[44px] md:min-h-0 touch-manipulation ${isSelected ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "bg-white text-gray-900 hover:bg-gray-100 border border-gray-200"}`}
                        >
                          {loc.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="p-3 md:p-4 border-t bg-gray-50 flex justify-end">
                  <button
                    onClick={() => {
                      setLocationModal({ isOpen: false, type: null });
                      setLocationFilterType("ALL");
                      if (locationModal.type === "pickup") {
                        setPickupSearchQuery("");
                      } else {
                        setDestinationSearchQuery("");
                      }
                    }}
                    className="w-full sm:w-auto px-4 py-3 md:py-2.5 bg-gray-200 text-gray-700 rounded-lg text-base md:text-sm min-h-[44px] md:min-h-0 touch-manipulation"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Ride Detail Modal */}
      {
        showDetailRequestModal &&
        selectedRideForDetail &&
        (() => {
          const renderRouteSteps = () => {
            if (!selectedRideForDetail) return null;

            if (
              !selectedRideForDetail.isMerged ||
              !selectedRideForDetail.segments ||
              selectedRideForDetail.segments.length === 0
            ) {
              return (
                <>
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold flex-shrink-0">
                      1
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{t('rp_pickup')}</p>
                      <p className="text-gray-600">
                        {selectedRideForDetail.guestName} - {selectedRideForDetail.pickup}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold flex-shrink-0">
                      2
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-800">{t('rp_drop_off')}</p>
                      {editingDetailDest ? (
                        <div className="mt-1">
                          <SearchableLocationInput
                            value={selectedRideForDetail.destination}
                            onChange={(val) => {
                              if (val !== selectedRideForDetail.destination) {
                                handleUpdateDestination(selectedRideForDetail.id, val);
                              } else {
                                setEditingDetailDest(false);
                              }
                            }}
                            locations={locations}
                            placeholder={t('destination')}
                            autoFocus
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => selectedRideForDetail.status !== BuggyStatus.COMPLETED && selectedRideForDetail.status !== BuggyStatus.CANCELLED && setEditingDetailDest(true)}
                          className="flex items-center gap-1.5 text-left text-gray-600 hover:text-blue-600 active:text-blue-700 transition-colors"
                        >
                          <span>{selectedRideForDetail.guestName} - {displayDestination(selectedRideForDetail.destination, t)}</span>
                          {selectedRideForDetail.status !== BuggyStatus.COMPLETED && selectedRideForDetail.status !== BuggyStatus.CANCELLED && (
                            <Pencil size={12} className="text-blue-400 flex-shrink-0" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </>
              );
            }

            const locationActions: Record<
              string,
              { pickups: any[]; dropoffs: any[] }
            > = {};

            let onBoard: { roomNumber: string; name: string }[] = [];
            selectedRideForDetail.segments.forEach((segment) => {
              const onBoardInSegment = segment.onBoard.map((g) => ({
                name: g.name,
                roomNumber: g.roomNumber,
              }));

              const pickups = onBoardInSegment.filter(
                (g) => !onBoard.some((ob) => ob.roomNumber === g.roomNumber),
              );
              if (pickups.length > 0) {
                if (!locationActions[segment.from])
                  locationActions[segment.from] = { pickups: [], dropoffs: [] };
                locationActions[segment.from].pickups.push(...pickups);
              }

              const dropoffs = onBoard.filter(
                (g) =>
                  !onBoardInSegment.some(
                    (ob) => ob.roomNumber === g.roomNumber,
                  ),
              );
              if (dropoffs.length > 0) {
                if (!locationActions[segment.from])
                  locationActions[segment.from] = { pickups: [], dropoffs: [] };
                locationActions[segment.from].dropoffs.push(...dropoffs);
              }

              onBoard = onBoardInSegment;
            });

            const lastSegment =
              selectedRideForDetail.segments[
              selectedRideForDetail.segments.length - 1
              ];
            if (lastSegment.onBoard.length > 0) {
              if (!locationActions[lastSegment.to])
                locationActions[lastSegment.to] = { pickups: [], dropoffs: [] };
              locationActions[lastSegment.to].dropoffs.push(
                ...lastSegment.onBoard.map((g) => ({
                  name: g.name,
                  roomNumber: g.roomNumber,
                })),
              );
            }

            const routePath = [
              selectedRideForDetail.segments[0].from,
              ...selectedRideForDetail.segments.map((s) => s.to),
            ];
            const uniqueStops = Array.from(new Set(routePath));

            return uniqueStops
              .map((location, index) => {
                const actions = locationActions[location];
                if (
                  !actions ||
                  (actions.pickups.length === 0 &&
                    actions.dropoffs.length === 0)
                )
                  return null;

                return (
                  <div key={index} className="flex items-start gap-3">
                    <div className="flex items-center justify-center font-bold text-gray-700 bg-gray-100 rounded-full w-10 h-10 flex-shrink-0">
                      {index + 1}
                    </div>
                    <div className="pt-1">
                      <p className="font-bold text-gray-800 uppercase">
                        {t('rp_go_to')}: {location}
                      </p>
                      <div className="pl-2 border-l-2 border-gray-200 ml-2">
                        {actions.pickups.length > 0 && (
                          <div className="mt-1">
                            <p className="text-xs font-semibold text-blue-700">
                              {t('rp_pick_up')}
                            </p>
                            {actions.pickups.map((g: any, i: number) => (
                              <p key={i} className="text-sm text-gray-700">
                                {" "}
                                - {g.name} (Room {g.roomNumber})
                              </p>
                            ))}
                          </div>
                        )}
                        {actions.dropoffs.length > 0 && (
                          <div className="mt-1">
                            <p className="text-xs font-semibold text-emerald-700">
                              {t('rp_drop_off')}
                            </p>
                            {actions.dropoffs.map((g: any, i: number) => (
                              <p key={i} className="text-sm text-gray-700">
                                {" "}
                                - {g.name} (Room {g.roomNumber})
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
              .filter(Boolean);
          };

          return (
            <div
              className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
              onClick={() => { setShowDetailRequestModal(false); setEditingDetailDest(false); }}
            >
              <div
                className="backdrop-blur-xl bg-white rounded-2xl shadow-2xl w-[95vw] sm:w-full max-w-lg max-h-[90vh] overflow-y-auto border-2 border-gray-200 flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sticky top-0 bg-white/95 border-b border-gray-200 px-3 py-2.5 md:px-4 md:py-3 flex justify-between items-center z-10">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-base md:text-lg text-gray-900">
                      {t('rp_ride_request_details')}
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowDetailRequestModal(false)}
                    className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 touch-manipulation flex items-center justify-center flex-shrink-0"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-4 md:p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 text-sm">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase">
                        {t('rp_guests_label')}
                      </label>
                      <p className="text-gray-800 font-semibold">
                        {selectedRideForDetail.guestName}
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase">
                        {t('rp_rooms_label')}
                      </label>
                      <p className="text-gray-800 font-semibold">
                        {selectedRideForDetail.roomNumber}
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase">
                        {t('rp_guest_count')}
                      </label>
                      <p className="text-gray-800 font-semibold">
                        {t('rp_pax_short').replace(
                          '{{n}}',
                          String(selectedRideForDetail.guestCount || 1),
                        )}
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase">
                        {t('rp_status')}
                      </label>
                      <p className="text-gray-800 font-semibold">
                        {getStatusText(selectedRideForDetail.status)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                      Notes
                    </label>
                    <p className="text-gray-700 bg-gray-50 p-2 border border-gray-200 rounded-md">
                      {selectedRideForDetail.notes || t('rp_no_notes_provided')}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-gray-700 mb-3 mt-4 flex items-center gap-2">
                      <MapPin size={16} />
                      {t('rp_route_steps')}
                    </h4>
                    <div className="space-y-3">{renderRouteSteps()}</div>
                  </div>
                </div>
                <div className="p-3 md:p-4 border-t bg-gray-50 flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 rounded-b-xl">
                  <button
                    onClick={() => setShowDetailRequestModal(false)}
                    className="w-full sm:w-auto px-4 py-3 md:py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-medium text-base md:text-sm min-h-[44px] md:min-h-0 touch-manipulation"
                  >
                    Close
                  </button>
                  {selectedRideForDetail.status !== BuggyStatus.COMPLETED && selectedRideForDetail.status !== BuggyStatus.CANCELLED && (
                    <button
                      onClick={() => {
                        if (selectedRideForDetail.id) {
                          void cancelRide(selectedRideForDetail.id).then(() => {
                            setShowDetailRequestModal(false);
                            getRides().then(setRides);
                          });
                        }
                      }}
                      className="w-full sm:w-auto px-4 py-3 md:py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 font-medium flex items-center justify-center gap-2 text-base md:text-sm min-h-[44px] md:min-h-0 touch-manipulation"
                    >
                      <XCircle size={16} />
                      {t('rp_cancel')}
                    </button>
                  )}
                  {selectedRideForDetail.status === BuggyStatus.SEARCHING && (
                    <button
                      onClick={(e) => {
                        setShowDetailRequestModal(false);
                        setSelectedRideForAssign(selectedRideForDetail);
                        setShowManualAssignModal(true);
                      }}
                      className="w-full sm:w-auto px-4 py-3 md:py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium flex items-center justify-center gap-2 text-base md:text-sm min-h-[44px] md:min-h-0 touch-manipulation"
                    >
                      <Car size={16} />
                      {t('rp_assign_driver')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()
      }
      {/* Manual Assign Driver Modal */}
      {
        showManualAssignModal && selectedRideForAssign && (
          <div
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
            onClick={() => setShowManualAssignModal(false)}
          >
            <div
              className="backdrop-blur-xl bg-white rounded-2xl shadow-2xl w-[95vw] sm:w-full max-w-2xl max-h-[90vh] overflow-y-auto border-2 border-gray-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white/95 border-b border-gray-200 px-3 py-2.5 md:px-4 md:py-3 flex justify-between items-center z-10">
                <div className="min-w-0 flex-1 pr-2">
                  <h3 className="font-bold text-base md:text-lg text-gray-900">
                    {t('rp_assign_driver')}
                  </h3>
                  <p className="text-xs md:text-sm text-gray-600 mt-1 truncate">
                    {selectedRideForAssign.guestName} •{" "}
                    {selectedRideForAssign.pickup} →{" "}
                    {displayDestination(selectedRideForAssign.destination, t)}
                  </p>
                </div>
                <button
                  onClick={() => setShowManualAssignModal(false)}
                  className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 touch-manipulation flex items-center justify-center flex-shrink-0"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-4 md:p-5">
                {(() => {
                  const onlineDrivers = users
                    .filter((u) => u.role === UserRole.DRIVER)
                    .filter((driver) => {
                      const driverIdStr = driver.id ? String(driver.id) : "";
                      const hasActiveRide = rides.some((r) => {
                        const rideDriverId = r.driverId ? String(r.driverId) : "";
                        return (
                          rideDriverId === driverIdStr &&
                          (r.status === BuggyStatus.ASSIGNED ||
                            r.status === BuggyStatus.ARRIVING ||
                            r.status === BuggyStatus.ON_TRIP)
                        );
                      });
                      if (hasActiveRide) return true;
                      if (driver.updatedAt) {
                        const timeSinceUpdate = Date.now() - driver.updatedAt;
                        if (timeSinceUpdate < 30000) return true;
                      }
                      return false;
                    });

                  const handleAssignDriver = async (driver: User) => {
                    try {
                      await updateRideStatus(
                        selectedRideForAssign.id,
                        BuggyStatus.ASSIGNED,
                        driver.id,
                        5,
                      );
                      const refreshedRides = await getRides();
                      setRides(refreshedRides);
                      setShowManualAssignModal(false);
                      setSelectedRideForAssign(null);
                      alert(
                        t('rp_assign_driver_success').replace('{driver}', driver.lastName).replace('{room}', selectedRideForAssign.roomNumber),
                      );
                    } catch (error) {
                      console.error("Failed to assign driver:", error);
                      alert(t('rp_failed_assign_driver'));
                    }
                  };

                  const getDriverStatus = (driver: User) => {
                    const driverIdStr = driver.id ? String(driver.id) : "";
                    const activeRide = rides.find((r) => {
                      const rideDriverId = r.driverId ? String(r.driverId) : "";
                      return (
                        rideDriverId === driverIdStr &&
                        (r.status === BuggyStatus.ASSIGNED ||
                          r.status === BuggyStatus.ARRIVING ||
                          r.status === BuggyStatus.ON_TRIP)
                      );
                    });
                    if (activeRide) {
                      return {
                        status: "busy",
                        text: `${t('rp_on_trip')}: ${t('room')} ${activeRide.roomNumber}`,
                        color: "bg-orange-100 text-orange-700",
                      };
                    }
                    return {
                      status: "available",
                      text: t('rp_available'),
                      color: "bg-emerald-100 text-emerald-700",
                    };
                  };

                  return (
                    <div className="space-y-4">
                      {/* Online Drivers */}
                      {onlineDrivers.length > 0 ? (
                        <div>
                          <h4 className="font-bold text-sm text-gray-700 mb-3 flex items-center gap-2">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                            {t('rp_online_drivers')} ({onlineDrivers.length})
                          </h4>
                          <div className="grid grid-cols-1 gap-2">
                            {onlineDrivers.map((driver) => {
                              const driverStatus = getDriverStatus(driver);
                              return (
                                <button
                                  key={driver.id}
                                  onClick={() => handleAssignDriver(driver)}
                                  disabled={driverStatus.status === "busy"}
                                  className={`p-3 md:p-4 rounded-lg border-2 text-left min-h-[60px] md:min-h-0 touch-manipulation ${driverStatus.status === "busy"
                                    ? "border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed"
                                    : "border-emerald-200 bg-emerald-50 hover:border-emerald-400 hover:bg-emerald-100 cursor-pointer"
                                    }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-sm md:text-base text-gray-900">
                                          {driver.lastName}
                                        </span>
                                        <span
                                          className={`text-[10px] md:text-xs px-2 py-0.5 rounded font-semibold ${driverStatus.color}`}
                                        >
                                          {driverStatus.text}
                                        </span>
                                      </div>
                                    </div>
                                    {driverStatus.status === "available" && (
                                      <div className="ml-2 flex-shrink-0">
                                        <span className="text-emerald-600 font-semibold text-xs md:text-sm">
                                          {t('rp_assign_driver')} →
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <p className="font-semibold">
                            {t('rp_no_online_drivers')}
                          </p>
                          <p className="text-sm mt-1">
                            {t('rp_wait_for_drivers')}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )
      }

      {/* Reports View */}
      {
        viewMode === "REPORTS" && !isEmbeddedFleetSplit && (
          <ReportsView
            reportRides={reportFilters.reportRides}
            reportStats={reportFilters.reportStats}
            reportPeriod={reportFilters.reportPeriod}
            setReportPeriod={reportFilters.setReportPeriod}
            reportStartDate={reportFilters.reportStartDate}
            setReportStartDate={reportFilters.setReportStartDate}
            reportEndDate={reportFilters.reportEndDate}
            setReportEndDate={reportFilters.setReportEndDate}
            reportDriverId={reportFilters.reportDriverId}
            setReportDriverId={reportFilters.setReportDriverId}
            isLoadingReports={reportFilters.isLoadingReports}
            drivers={reportFilters.drivers}
            users={users}
          />
        )
      }

      {/* Driver Performance Analytics View */}
      {
        viewMode === "PERFORMANCE" && !isEmbeddedFleetSplit && (
          <PerformanceView
            driverPerformanceStats={performanceFilters.driverPerformanceStats}
            performancePeriod={performanceFilters.performancePeriod}
            setPerformancePeriod={performanceFilters.setPerformancePeriod}
            performanceDriverId={performanceFilters.performanceDriverId}
            setPerformanceDriverId={performanceFilters.setPerformanceDriverId}
            isLoadingPerformance={performanceFilters.isLoadingPerformance}
            drivers={performanceFilters.drivers}
          />
        )
      }



      {/* Mobile Bottom Tab Bar */}
      {!embedded && (
        <MobileBottomTabBar
          activeTab={viewMode}
          onTabChange={setViewMode}
          onCreatePress={() => setShowCreateRideModal(true)}
          pendingCount={getPendingRequestsCount()}
        />
      )}

      {/* Mobile FAB - hidden when bottom tab bar is present, shown in embedded mode */}
      {embedded && viewMode === "BUGGY" && !isEmbeddedFleetSplit && (
        <MobileFAB
          onClick={() => setShowCreateRideModal(true)}
          hidden={showCreateRideModal}
        />
      )}
    </div >
  );
};

export default ReceptionPortal;
