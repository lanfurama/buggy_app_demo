import React, { useState, useEffect, useMemo, useRef, Suspense, lazy, useCallback, memo } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AppView, User, UserRole } from './types';
import { ServiceMenu } from './components/guest/ServiceRequest/components/ServiceMenu';
import NotificationBell from './components/NotificationBell';
import Loading from './components/Loading';
import GuestLoginPage from './pages/GuestLoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import StaffLoginPage from './pages/StaffLoginPage';
import DriverLoginPage from './pages/DriverLoginPage';
import ReceptionLoginPage from './pages/ReceptionLoginPage';
import SupervisorLoginPage from './pages/SupervisorLoginPage';
import CollectionLoginPage from './pages/CollectionLoginPage';

// Lazy load large components
const BuggyBooking = lazy(() => import('./components/guest/BuggyRequest'));
const ConciergeChat = lazy(() => import('./components/ConciergeChat'));
const ServiceBooking = lazy(() => import('./components/guest/ServiceRequest'));
const EventsList = lazy(() => import('./components/EventsList'));
const AdminShell = lazy(() => import('./components/admin/AdminShell').then(m => ({ default: m.AdminShell })));
import { AdminRouteGuard } from './components/admin/AdminRouteGuard';
const LocationsTab = lazy(() => import('./components/admin/tabs/Locations/LocationsTab').then(m => ({ default: m.LocationsTab })));
const MenuTab = lazy(() => import('./components/admin/tabs/Menu/MenuTab').then(m => ({ default: m.MenuTab })));
const EventsTab = lazy(() => import('./components/admin/tabs/Events/EventsTab').then(m => ({ default: m.EventsTab })));
const PromosTab = lazy(() => import('./components/admin/tabs/Promos/PromosTab').then(m => ({ default: m.PromosTab })));
const UsersTab = lazy(() => import('./components/admin/tabs/Users/UsersTab').then(m => ({ default: m.UsersTab })));
const GuestsTab = lazy(() => import('./components/admin/tabs/Guests/GuestsTab').then(m => ({ default: m.GuestsTab })));
const RoomsTab = lazy(() => import('./components/admin/tabs/Rooms/RoomsTab').then(m => ({ default: m.RoomsTab })));
const HistoryTab = lazy(() => import('./components/admin/tabs/History/HistoryTab').then(m => ({ default: m.HistoryTab })));
const FleetTab = lazy(() => import('./components/admin/tabs/Fleet/FleetTab').then(m => ({ default: m.FleetTab })));
const VehiclesTab = lazy(() => import('./components/admin/tabs/Vehicles/VehiclesTab').then(m => ({ default: m.VehiclesTab })));
const ResortUiTab = lazy(() => import('./components/admin/tabs/ResortUi/ResortUiTab').then(m => ({ default: m.ResortUiTab })));
const ChatbotModule = lazy(() => import('./components/admin/tabs/Chatbot').then(m => ({ default: m.ChatbotModule })));
const DriverPortal = lazy(() => import('./components/DriverPortal'));
const StaffPortal = lazy(() => import('./components/staff').then(m => ({ default: m.StaffPortal })));
const ReceptionPortal = lazy(() => import('./components/ReceptionPortal'));
const GuestAccount = lazy(() => import('./components/GuestAccount'));
const ActiveOrders = lazy(() => import('./components/ActiveOrders'));
const SupervisorShell = lazy(() => import('./components/supervisor').then(m => ({ default: m.SupervisorShell })));
import { getPromotions, getActiveGuestOrders, fetchUserLanguage, normalizeLanguageCode } from './services/dataService';
import { getLocalizedValue } from './utils/i18nUtils';
import { BuggyStatus } from './types';
import { User as UserIcon, LogOut, MessageSquare, Car, ShoppingCart, Home, Sparkles, Calendar, Tag, ArrowUpRight, Play } from 'lucide-react';
import { useTranslation } from './contexts/LanguageContext';
import { BuggyStatusProvider, useBuggyStatus } from './contexts/BuggyStatusContext';
import { ToastProvider } from './hooks/useToast';
import { NetworkStatusBanner } from './components/NetworkStatusBanner';
import { UpdateBanner } from './components/UpdateBanner';
import NoInternetScreen from './components/NoInternetScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { mergeGuestUi } from './config/guestUi';
import { GuestAssetIcon } from './components/GuestAssetIcon';
import type { GuestAssetConfig } from './config/guestUi.types';

// Protected Route Component
const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  redirectTo?: string;
}> = ({ children, allowedRoles, redirectTo = '/login' }) => {
  let savedUser = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      savedUser = localStorage.getItem('furama_user');
    }
  } catch (e) {
    console.warn("Failed to access localStorage in ProtectedRoute:", e);
  }

  if (!savedUser) {
    return <Navigate to={redirectTo} replace />;
  }

  try {
    const user = JSON.parse(savedUser);
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return <Navigate to={redirectTo} replace />;
    }
    return <>{children}</>;
  } catch {
    return <Navigate to={redirectTo} replace />;
  }
};

import PWAInstallPrompt from './components/PWAInstallPrompt';

// Main Inner Component to access Context
const AppContent: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<AppView>(AppView.HOME);

  // Translation hook
  const { t, setLanguage, language, resortConfig } = useTranslation();

  // Load promotions for Guest Home
  const [promotions, setPromotions] = useState<any[]>([]);
  const promotionsLoadedRef = useRef(false);

  useEffect(() => {
    if (view === AppView.HOME && user && !promotionsLoadedRef.current) {
      getPromotions().then(setPromotions).catch(console.error);
      promotionsLoadedRef.current = true;
    }
    // Reset when view changes
    if (view !== AppView.HOME) {
      promotionsLoadedRef.current = false;
    }
  }, [view, user?.roomNumber]); // Only depend on roomNumber, not entire user object

  // Loading State
  const [isAppLoading, setIsAppLoading] = useState(true);

  // Restore user from localStorage on mount (only once - no dependencies)
  useEffect(() => {
    try {
      let savedUser = null;
      if (typeof window !== 'undefined' && window.localStorage) {
        savedUser = localStorage.getItem('furama_user');
      }

      if (savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser);
          setUser(parsedUser);

          // Restore language if available (only once), normalize to ISO code
          if (parsedUser.language) {
            const normalizedLang = normalizeLanguageCode(parsedUser.language);
            parsedUser.language = normalizedLang;
            setLanguage(normalizedLang as any);
          }

          // Show home immediately after user is restored (no artificial delay)
          setIsAppLoading(false);

        } catch (error) {
          console.error('Failed to restore user from localStorage:', error);
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              localStorage.removeItem('furama_user');
            }
          } catch (e) { /* ignore */ }
          setIsAppLoading(false);
        }
      } else {
        // No user, stop loading immediately to show login
        setIsAppLoading(false);
      }
    } catch (e) {
      console.error("Failed to access localStorage in AppContent:", e);
      setIsAppLoading(false);
    }
  }, []); // Empty array - only run once on mount

  // Sync user from localStorage when location changes (e.g. after guest login with navigate() instead of full reload)
  useEffect(() => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const savedUser = localStorage.getItem('furama_user');
      if (!savedUser) return;
      const parsed = JSON.parse(savedUser);
      setUser(prev => (prev ? prev : parsed));
      if (parsed.language) setLanguage(normalizeLanguageCode(parsed.language) as any);
    } catch (e) { /* ignore */ }
  }, [location.pathname]);

  // Handle redirect if on login page and user exists (separate effect)
  useEffect(() => {
    if (location.pathname.includes('/login') && user) {
      switch (user.role) {
        case UserRole.ADMIN:
          navigate('/admin', { replace: true });
          break;
        case UserRole.SUPERVISOR:
          navigate('/supervisor', { replace: true });
          break;
        case UserRole.DRIVER:
          navigate('/driver', { replace: true });
          break;
        case UserRole.STAFF:
          navigate('/staff', { replace: true });
          break;
        case UserRole.RECEPTION:
          navigate('/reception', { replace: true });
          break;
        default:
          navigate('/', { replace: true });
          break;
      }
    }
  }, [location.pathname, user?.role, navigate]); // Only redirect when pathname or role changes for redirect logic

  // Sync Language Context when User logs in or updates profile
  const prevUserLanguageRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (user && user.role === UserRole.GUEST && user.language && user.language !== prevUserLanguageRef.current) {
      const normalizedLang = normalizeLanguageCode(user.language);
      setLanguage(normalizedLang as any);
      prevUserLanguageRef.current = normalizedLang;
    }
  }, [user?.language]); // Only depend on language string, not entire user object

  const handleLogout = () => {
    // Lưu role trước khi xóa user để redirect đúng trang
    const savedUser = localStorage.getItem('furama_user');
    let userRole: UserRole | null = null;

    if (savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        userRole = parsedUser.role;
      } catch (error) {
        console.error('Failed to parse user from localStorage:', error);
      }
    }

    setUser(null);
    setLanguage('vi'); // Reset to Vietnamese default
    localStorage.removeItem('furama_user');

    // Redirect về trang login của role tương ứng
    switch (userRole) {
      case UserRole.RECEPTION:
        navigate('/reception/login');
        break;
      case UserRole.STAFF:
        navigate('/staff/login');
        break;
      case UserRole.DRIVER:
        navigate('/driver/login');
        break;
      case UserRole.SUPERVISOR:
        navigate('/supervisor/login');
        break;
      case UserRole.ADMIN:
        navigate('/admin/login');
        break;
      default:
        navigate('/');
        break;
    }
  };

  const handleServiceSelect = useCallback((serviceId: string) => {
    if (serviceId === 'DINING') setView(AppView.DINING_ORDER);
    else if (serviceId === 'SPA') setView(AppView.SPA_BOOKING);
    else if (serviceId === 'POOL') setView(AppView.POOL_ORDER);
    else if (serviceId === 'BUTLER') setView(AppView.BUTLER_REQUEST);
    else if (serviceId === 'EVENTS') setView(AppView.EVENTS);
    else if (serviceId === 'BUGGY') setView(AppView.BUGGY);
    else if (serviceId === 'CHAT') setView(AppView.CHAT);
  }, []);

  // Helper for Nav Bar Active State
  const isActive = (v: AppView) => view === v;
  const [activeOrderCount, setActiveOrderCount] = useState(0);

  // Load active order count
  useEffect(() => {
    if (user && user.role === UserRole.GUEST && user.roomNumber) {
      // Initial load
      getActiveGuestOrders(user.roomNumber).then(orders => setActiveOrderCount(orders.length)).catch(console.error);

      // Poll every 15 seconds to reduce API calls
      const interval = setInterval(() => {
        getActiveGuestOrders(user.roomNumber).then(orders => setActiveOrderCount(orders.length)).catch(console.error);
      }, 15000);

      return () => clearInterval(interval);
    } else {
      setActiveOrderCount(0);
    }
  }, [user?.roomNumber]); // Only depend on roomNumber, not entire user object

  // Realtime sync language từ DB - poll mỗi 30s để bắt kịp khi lễ tân đổi ngôn ngữ cho khách
  useEffect(() => {
    if (!user || user.role !== UserRole.GUEST || !user.roomNumber) return;

    const syncLang = async () => {
      const dbLang = await fetchUserLanguage(user.roomNumber);
      if (dbLang && dbLang !== prevUserLanguageRef.current) {
        setLanguage(dbLang as any);
        prevUserLanguageRef.current = dbLang;
        setUser(prev => prev ? { ...prev, language: dbLang } : prev);
        try {
          const saved = localStorage.getItem('furama_user');
          if (saved) {
            const parsed = JSON.parse(saved);
            parsed.language = dbLang;
            localStorage.setItem('furama_user', JSON.stringify(parsed));
          }
        } catch { /* ignore */ }
      }
    };

    syncLang();
    const interval = setInterval(syncLang, 30000);
    return () => clearInterval(interval);
  }, [user?.roomNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  // Wrapper Components to load user from localStorage
  const AdminDashboardWrapper: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    useEffect(() => {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const savedUser = localStorage.getItem('furama_user');
          if (savedUser) {
            try {
              setCurrentUser(JSON.parse(savedUser));
            } catch (e) {
              console.error('Failed to parse user:', e);
            }
          }
        }
      } catch (e) {
        console.error('Failed to load user from localStorage:', e);
      }
    }, []);

    if (!currentUser) return null;

    if (currentUser.role === UserRole.SUPERVISOR) {
      return (
        <Suspense fallback={<Loading size="md" message="Loading..." />}>
          <SupervisorShell user={currentUser} onLogout={onLogout} />
        </Suspense>
      );
    }

    return (
      <Suspense fallback={<Loading size="md" message="Loading..." />}>
        <AdminShell user={currentUser} onLogout={onLogout} />
      </Suspense>
    );
  };

  const StaffDashboardWrapper: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    useEffect(() => {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const savedUser = localStorage.getItem('furama_user');
          if (savedUser) {
            try {
              setCurrentUser(JSON.parse(savedUser));
            } catch (e) {
              console.error('Failed to parse user:', e);
            }
          }
        }
      } catch (e) {
        console.error('Failed to load user from localStorage:', e);
      }
    }, []);

    if (!currentUser) return null;
    return (
      <Suspense fallback={<Loading size="md" message="Loading..." />}>
        <StaffPortal user={currentUser} onLogout={onLogout} />
      </Suspense>
    );
  };

  const ReceptionDashboardWrapper: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    useEffect(() => {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const savedUser = localStorage.getItem('furama_user');
          if (savedUser) {
            try {
              setCurrentUser(JSON.parse(savedUser));
            } catch (e) {
              console.error('Failed to parse user:', e);
            }
          }
        }
      } catch (e) {
        console.error('Failed to load user from localStorage:', e);
      }
    }, []);

    if (!currentUser) return null;
    return (
      <Suspense fallback={<Loading size="md" message="Loading..." />}>
        <ReceptionPortal user={currentUser} onLogout={onLogout} />
      </Suspense>
    );
  };

  const GuestHomeWrapper: React.FC = () => {
    // Simply use the user from parent state, don't duplicate it
    // The user is already loaded in the main useEffect above
    if (!user) return null;
    return <GuestHome user={user} />;
  };

  // Guest Home Component - uses buggy status context
  const GuestHome: React.FC<{ user: User }> = ({ user }) => {
    const { buggyStatus, buggyWaitTime } = useBuggyStatus();
    const { t, language, resortConfig } = useTranslation();
    const guestUi = useMemo(() => mergeGuestUi(resortConfig), [resortConfig]);
    const heroFallbackIndex = useRef(0);
    const hero = guestUi.home.hero;
    const heroChain = useMemo(() => {
      return [hero.primaryImageUrl, ...(hero.fallbackImageUrls ?? [])].filter(
        (u): u is string => typeof u === 'string' && u.length > 0
      );
    }, [hero]);

    const handleRefresh = useCallback(async () => {
      try {
        // Refresh promotions
        await getPromotions().then(setPromotions);

        // Refresh active orders if user has room number
        if (user.roomNumber) {
          await getActiveGuestOrders(user.roomNumber).then(orders => setActiveOrderCount(orders.length));
        }
      } catch (error) {
        // Silent error handling
      }
    }, [user.roomNumber]);

    // Memoize promotions rendering to prevent recalculation
    const renderedPromotions = useMemo(() => {
      return promotions
        .filter((promo) => promo && promo.id)
        .map((promo) => {
          const title = getLocalizedValue(promo, 'title', language);
          const desc = getLocalizedValue(promo, 'description', language);
          const discount = getLocalizedValue(promo, 'discount', language);
          const validUntil = getLocalizedValue(promo, 'validUntil', language);
          return {
            ...promo,
            title,
            desc,
            discount,
            validUntil
          };
        });
    }, [promotions, language]);

    return (
      <div className="flex flex-col h-screen max-w-md mx-auto shadow-2xl overflow-hidden relative font-barlow" style={{ height: '100dvh' }}>
        {/* Premium Background — green / light yellow / white palette */}
        <div
          className="absolute inset-0 z-0"
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #fefce8 38%, #f0fdf4 78%, #dcfce7 100%)'
          }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(250,204,21,0.18),transparent_55%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(34,197,94,0.14),transparent_60%)]" />
        </div>

        {/* Floating Header — white card with rounded-[16px] and subtle shadow */}
        <div
          className="z-30 shrink-0 px-3 pb-2"
          style={{ paddingTop: 'max(0.5rem, calc(0.35rem + env(safe-area-inset-top)))' }}
        >
          <div
            className="rounded-[16px] bg-white/95 backdrop-blur-md border border-green-100/80 flex justify-between items-center px-3 py-2"
            style={{ boxShadow: '0 6px 20px -10px rgba(20,83,45,0.25), 0 2px 6px -2px rgba(20,83,45,0.08)' }}
          >
            <div className="flex items-center space-x-2.5 flex-1 min-w-0">
              <div className="relative flex-shrink-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 bg-gradient-to-br from-green-600 to-emerald-700 rounded-xl flex items-center justify-center shadow-sm ring-1 ring-green-900/10">
                  <span className="font-bold text-base sm:text-lg text-yellow-50 font-barlow">{user.fullName?.charAt(0)}</span>
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-yellow-300 rounded-full border-2 border-white shadow-sm"></div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[9px] sm:text-[10px] text-green-700 uppercase tracking-[0.18em] font-semibold leading-tight">{t('welcome_back')}</p>
                <h1 className="font-bold text-[15px] sm:text-base leading-tight truncate text-green-950 font-barlow tracking-tight">{user.fullName}</h1>
                {user.roomNumber && (
                  <p className="text-[10px] sm:text-[11px] text-green-700/80 mt-0.5 font-medium">{t('room')} · {user.roomNumber}</p>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-1.5 flex-shrink-0 ml-2">
              <NotificationBell userId={user.roomNumber} />
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl bg-yellow-50 hover:bg-yellow-100 active:bg-yellow-200 text-green-900 border border-green-100 touch-manipulation transition-colors"
                title={t('logout') || 'Logout'}
                aria-label={t('logout') || 'Logout'}
              >
                <GuestAssetIcon
                  asset={guestUi.header.logout}
                  defaultIconName="LogOut"
                  FallbackIcon={LogOut}
                  size={16}
                  className="text-green-900"
                  strokeWidth={2.5}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col relative">
            <div
              className={`flex-1 relative scrollbar-hide ${(
                view === AppView.BUGGY ||
                view === AppView.CHAT ||
                view === AppView.DINING_ORDER ||
                view === AppView.SPA_BOOKING ||
                view === AppView.POOL_ORDER ||
                view === AppView.BUTLER_REQUEST
              ) ? 'overflow-hidden h-full' : 'overflow-y-auto min-h-0'}`}
            style={(
              view === AppView.BUGGY ||
              view === AppView.CHAT ||
              view === AppView.DINING_ORDER ||
              view === AppView.SPA_BOOKING ||
              view === AppView.POOL_ORDER ||
              view === AppView.BUTLER_REQUEST
            ) ? {
              overflow: 'hidden',
              height: '100%',
              maxHeight: '100%',
              position: 'relative',
              paddingBottom: 'calc(3.5rem + max(0.25rem, env(safe-area-inset-bottom)))'
            } : {
              paddingBottom: 'calc(3.5rem + max(0.25rem, env(safe-area-inset-bottom)))'
            }}
          >
            {view === AppView.HOME && (
              <div className="flex flex-col min-h-full relative">
                {/* Content background overlay for readability - Removed to fix gray divs issue */}
                <div className="relative z-10">
                {/* Premium Hero — full-width image backdrop, split typography, dual CTAs */}
                <div className="mx-3 mt-2 rounded-[28px] overflow-hidden relative mb-5 group" style={{ boxShadow: '0 20px 40px -18px rgba(20,83,45,0.45), 0 4px 12px -4px rgba(20,83,45,0.18)' }}>
                  <img
                    src={heroChain[0] || ''}
                    className="absolute inset-0 w-full h-full object-cover scale-105 transition-transform duration-1000 group-hover:scale-110"
                    alt={resortConfig.resortFullName}
                    loading="eager"
                    decoding="async"
                    style={{
                      transform: 'translateZ(0)',
                      willChange: 'transform',
                      WebkitTransform: 'translateZ(0)'
                    }}
                    onError={(e) => {
                      heroFallbackIndex.current++;
                      const next = heroChain[heroFallbackIndex.current];
                      if (next) (e.target as HTMLImageElement).src = next;
                    }}
                  />
                  {typeof hero.overlayImageUrl === 'string' && hero.overlayImageUrl.length > 0 ? (
                    <div
                      className="absolute inset-0 mix-blend-soft-light opacity-70"
                      style={{
                        backgroundImage: `url(${hero.overlayImageUrl})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    />
                  ) : null}

                  {/* Gradient scrims — deep green fade + warm yellow glow */}
                  <div className="absolute inset-0 bg-gradient-to-t from-green-950/85 via-green-900/35 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-yellow-200/15" />
                  <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black/25 to-transparent" />

                  {/* Top-left eyebrow chip */}
                  <div className="absolute top-4 left-4 z-10">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[10px] font-semibold tracking-[0.2em] uppercase text-yellow-50">
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-300 animate-pulse" />
                      {resortConfig.resortName}
                    </span>
                  </div>

                  {/* Content block */}
                  <div className="relative z-10 flex flex-col justify-end px-5 pt-28 pb-5 min-h-[340px] sm:min-h-[400px]">
                    <p className="text-yellow-100/90 text-[10px] sm:text-[11px] tracking-[0.28em] uppercase font-semibold mb-2 drop-shadow">
                      {t('welcome_back')}
                    </p>
                    <h2 className="leading-[0.92] tracking-tight drop-shadow-xl mb-5">
                      <span className="block font-barlow font-bold text-white text-[26px] sm:text-[30px]" style={{ letterSpacing: '-0.03em' }}>
                        {t('hero_title')}
                      </span>
                      <span className="block font-instrument text-yellow-100 text-[44px] sm:text-[56px] leading-none mt-1" style={{ letterSpacing: '-0.025em' }}>
                        {t('hero_subtitle')}
                      </span>
                    </h2>

                    {/* Dual CTAs */}
                    <div className="flex flex-wrap items-center gap-2.5 mt-1">
                      <button
                        onClick={() => setView(AppView.BUGGY)}
                        className="group/cta inline-flex items-center gap-2 bg-green-950 text-yellow-50 pl-4 pr-1 py-1 rounded-full font-semibold text-[13px] shadow-lg shadow-black/20 active:scale-[0.97] transition-transform font-barlow"
                        aria-label={t('buggy')}
                      >
                        <span className="tracking-tight">{t('buggy')}</span>
                        <span className="inline-flex w-8 h-8 items-center justify-center rounded-full bg-yellow-200 text-green-950 shadow-inner">
                          <ArrowUpRight className="w-4 h-4" strokeWidth={2.75} />
                        </span>
                      </button>
                      <button
                        onClick={() => setView(AppView.CHAT)}
                        className="inline-flex items-center gap-2 bg-white/95 text-green-950 pl-3 pr-4 py-2 rounded-full font-semibold text-[13px] shadow-md active:scale-[0.97] transition-transform font-barlow"
                        aria-label={t('concierge')}
                      >
                        <span className="inline-flex w-6 h-6 items-center justify-center rounded-full bg-green-950 text-yellow-100">
                          <Play className="w-3 h-3 fill-current" strokeWidth={0} />
                        </span>
                        <span className="tracking-tight">{t('concierge')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Subtle inner ring */}
                  <div className="absolute inset-0 rounded-[28px] ring-1 ring-inset ring-white/10 pointer-events-none" aria-hidden />
                </div>

                {/* Services Grid — premium split heading */}
                <div className="px-4">
                  <div className="flex justify-between items-end mb-3 px-1">
                    <div>
                      <p className="text-[10px] tracking-[0.26em] uppercase text-green-700 font-semibold mb-0.5">{t('resort_services')}</p>
                      <h3 className="font-barlow font-bold text-green-950 text-[20px] leading-tight tracking-tight">
                        Curated <span className="font-instrument text-green-700 font-normal">experiences</span>
                      </h3>
                    </div>
                    <span className="h-px flex-1 ml-3 bg-gradient-to-r from-green-200 to-transparent mb-2"></span>
                  </div>
                  <div className="-mx-4">
                    <ServiceMenu onSelect={handleServiceSelect} />
                  </div>
                </div>

                {/* Exclusive Offers — premium heading */}
                <div className="px-4 pt-6 pb-6">
                  <div className="flex items-end justify-between mb-3 px-1">
                    <div>
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <GuestAssetIcon
                          asset={guestUi.home.exclusiveOffers}
                          defaultIconName="Sparkles"
                          FallbackIcon={Sparkles}
                          size={14}
                          className="w-3.5 h-3.5 text-yellow-500"
                          strokeWidth={2.5}
                        />
                        <p className="text-[10px] tracking-[0.26em] uppercase text-green-700 font-semibold">{t('exclusive_offers')}</p>
                      </div>
                      <h3 className="font-barlow font-bold text-green-950 text-[20px] leading-tight tracking-tight">
                        Just for <span className="font-instrument text-green-700 font-normal">you</span>
                      </h3>
                    </div>
                    <span className="h-px flex-1 ml-3 bg-gradient-to-r from-green-200 to-transparent mb-2"></span>
                  </div>

                  {renderedPromotions.length > 0 ? (
                    <div className="relative group/promo">
                      <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide -mx-4 px-4">
                        {renderedPromotions.map((promo, index) => {
                        const formatDate = (dateStr?: string) => {
                          if (!dateStr) return '';
                          try {
                            const date = new Date(dateStr);
                            if (!isNaN(date.getTime())) {
                              return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                            }
                            return dateStr;
                          } catch {
                            return dateStr;
                          }
                        };

                        const gradientColors = [
                          'from-green-900/95 via-green-800/90 to-emerald-900/95',
                          'from-yellow-700/95 via-amber-700/90 to-green-800/95',
                          'from-emerald-800/95 via-green-900/90 to-lime-900/95',
                          'from-green-800/95 via-emerald-900/90 to-green-950/95',
                          'from-amber-800/95 via-yellow-700/90 to-green-900/95',
                        ];
                        const gradient = gradientColors[index % gradientColors.length];

                        return (
                          <div
                            key={promo.id}
                            className={`min-w-[260px] w-[260px] h-[152px] rounded-2xl snap-center shrink-0 overflow-hidden relative flex flex-col border border-white/20 shadow-xl active:scale-[0.98] ${
                              promo.imageUrl ? '' : `bg-gradient-to-br ${gradient}`
                            }`}
                            style={promo.imageUrl ? {
                              backgroundImage: `url(${promo.imageUrl})`,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                              backgroundRepeat: 'no-repeat',
                              boxShadow: '0 8px 24px -4px rgba(0,0,0,0.2), 0 0 0 1px rgba(255,255,255,0.08)'
                            } : undefined}
                          >
                            {promo.imageUrl && (
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                            )}

                            <div className="relative z-10 h-full flex flex-col p-3 justify-between">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="font-bold text-base leading-snug text-white drop-shadow-md line-clamp-2 flex-1 min-w-0">
                                  {promo.title}
                                </h4>
                                {promo.discount && (
                                  <span className="flex-shrink-0 inline-flex items-center gap-1 bg-yellow-200 text-green-950 text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-md">
                                    <GuestAssetIcon
                                      asset={guestUi.home.promoDiscountTag}
                                      defaultIconName="Tag"
                                      FallbackIcon={Tag}
                                      size={10}
                                      className="w-2.5 h-2.5"
                                      strokeWidth={2.5}
                                    />
                                    {promo.discount}
                                  </span>
                                )}
                              </div>

                              {promo.desc && (
                                <p className="text-[11px] text-white/90 line-clamp-2 leading-snug drop-shadow-sm">
                                  {promo.desc}
                                </p>
                              )}

                              {promo.validUntil && (
                                <div className="flex items-center gap-1.5 text-white/80 mt-auto pt-1.5 border-t border-white/15">
                                  <GuestAssetIcon
                                    asset={guestUi.home.promoValidUntil}
                                    defaultIconName="Calendar"
                                    FallbackIcon={Calendar}
                                    size={12}
                                    className="w-3 h-3 flex-shrink-0"
                                    strokeWidth={2.5}
                                  />
                                  <span className="text-[11px] font-medium">
                                    Valid until {formatDate(promo.validUntil) || promo.validUntil}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10 pointer-events-none" aria-hidden />
                          </div>
                        );
                      })}
                    </div>
                    {/* Scroll indicators */}
                    <div className="flex justify-center gap-1.5 mt-2">
                      {renderedPromotions.slice(0, 5).map((_, i) => (
                        <div
                          key={i}
                          className={`h-1.5 rounded-full transition-all duration-300 ${i === 0 ? 'bg-green-700 w-4' : 'bg-green-200 w-1.5'}`}
                        />
                      ))}
                    </div>
                  </div>
                  ) : (
                    <div className="rounded-2xl bg-white/70 border border-green-100 px-6 py-8 text-center shadow-sm">
                      <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-yellow-50 text-green-700 mb-3 border border-yellow-100">
                        <GuestAssetIcon
                          asset={guestUi.home.emptyOffers}
                          defaultIconName="Tag"
                          FallbackIcon={Tag}
                          size={24}
                          className="w-6 h-6"
                          strokeWidth={2}
                        />
                      </div>
                      <p className="text-green-950 text-sm font-semibold mb-0.5 font-barlow">
                        {t('no_offers_available') || 'No offers available at the moment'}
                      </p>
                      <p className="text-green-700/70 text-xs">
                        Check back soon for new deals.
                      </p>
                    </div>
                  )}
                </div>
                </div>
              </div>
            )}

            {/* Sub-Views with Lazy Loading */}
            {view === AppView.BUGGY && user && (
              <Suspense fallback={<Loading size="md" message={t('loading') || 'Loading...'} />}>
                <BuggyBooking user={user} onBack={() => setView(AppView.HOME)} />
              </Suspense>
            )}
            {view === AppView.CHAT && (
              <Suspense fallback={<Loading size="md" message={t('loading') || 'Loading...'} />}>
                <ConciergeChat onClose={() => setView(AppView.HOME)} />
              </Suspense>
            )}
            {view === AppView.ACTIVE_ORDERS && user && (
              <Suspense fallback={<Loading size="md" message={t('loading') || 'Loading...'} />}>
                <ActiveOrders user={user} onBack={() => setView(AppView.HOME)} />
              </Suspense>
            )}
            {view === AppView.ACCOUNT && user && (
              <Suspense fallback={<Loading size="md" message={t('loading') || 'Loading...'} />}>
                <GuestAccount user={user} onBack={() => setView(AppView.HOME)} />
              </Suspense>
            )}

            {view === AppView.DINING_ORDER && user && (
              <Suspense fallback={<Loading size="md" message={t('loading') || 'Loading...'} />}>
                <ServiceBooking type="DINING" user={user} onBack={() => setView(AppView.HOME)} />
              </Suspense>
            )}
            {view === AppView.SPA_BOOKING && user && (
              <Suspense fallback={<Loading size="md" message={t('loading') || 'Loading...'} />}>
                <ServiceBooking type="SPA" user={user} onBack={() => setView(AppView.HOME)} />
              </Suspense>
            )}
            {view === AppView.POOL_ORDER && user && (
              <Suspense fallback={<Loading size="md" message={t('loading') || 'Loading...'} />}>
                <ServiceBooking type="POOL" user={user} onBack={() => setView(AppView.HOME)} />
              </Suspense>
            )}
            {view === AppView.BUTLER_REQUEST && user && (
              <Suspense fallback={<Loading size="md" message={t('loading') || 'Loading...'} />}>
                <ServiceBooking type="BUTLER" user={user} onBack={() => setView(AppView.HOME)} />
              </Suspense>
            )}
            {view === AppView.EVENTS && (
              <Suspense fallback={<Loading size="md" message={t('loading') || 'Loading...'} />}>
                <EventsList onBack={() => setView(AppView.HOME)} />
              </Suspense>
            )}
          </div>
        </div>

        {/* Bottom Navigation - Always visible */}
        <div
          className="backdrop-blur-md bg-white/95 border-t border-green-100/80 h-14 fixed bottom-0 left-0 right-0 max-w-md mx-auto z-50 flex justify-around items-center px-2 safe-area-bottom"
          style={{
            paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))',
            position: 'fixed',
            boxShadow: '0 -6px 24px -6px rgba(20,83,45,0.18)'
          }}
        >
          <NavButton
            active={view === AppView.HOME}
            onClick={() => setView(AppView.HOME)}
            icon={Home}
            defaultIconName="Home"
            asset={guestUi.nav.home}
            label={t('home')}
          />
          <BuggyNavButton
            active={view === AppView.BUGGY}
            onClick={() => setView(AppView.BUGGY)}
            icon={Car}
            defaultIconName="Car"
            asset={guestUi.nav.buggy}
            label={t('buggy')}
          />
          <NavButton
            active={view === AppView.CHAT}
            onClick={() => setView(AppView.CHAT)}
            icon={MessageSquare}
            defaultIconName="MessageSquare"
            asset={guestUi.nav.chat}
            label={t('concierge')}
            special
          />
          <NavButton
            active={view === AppView.ACTIVE_ORDERS}
            onClick={() => setView(AppView.ACTIVE_ORDERS)}
            icon={ShoppingCart}
            defaultIconName="ShoppingCart"
            asset={guestUi.nav.orders}
            label={t('shopping_cart')}
            badge={activeOrderCount}
          />
          <NavButton
            active={view === AppView.ACCOUNT}
            onClick={() => setView(AppView.ACCOUNT)}
            icon={UserIcon}
            defaultIconName="User"
            asset={guestUi.nav.account}
            label={t('account')}
          />
        </div>

        {/* No Internet Overlay */}
        <NoInternetScreen />

        {/* Minimal CSS - Optimized for Performance */}
        <style>{`
          /* Reduce motion for accessibility - no animations by default for better performance */
          @media (prefers-reduced-motion: reduce) {
            * {
              animation-duration: 0.01ms !important;
              animation-iteration-count: 1 !important;
              transition-duration: 0.01ms !important;
            }
          }
        `}        </style>
      </div >
    );
  };

  GuestHome.displayName = 'GuestHome';

  // BuggyNavButton Component - uses buggy status context, only re-renders when buggy status changes
  const BuggyNavButton: React.FC<{
    active: boolean;
    onClick: () => void;
    icon: LucideIcon;
    defaultIconName: string;
    asset?: GuestAssetConfig;
    label: string;
  }> = ({ active, onClick, icon: DefaultIcon, defaultIconName, asset, label }) => {
    const { buggyStatus, buggyWaitTime } = useBuggyStatus();
    const urgentBadge = buggyWaitTime >= 600;
    const statusLabel =
      buggyStatus === BuggyStatus.SEARCHING
        ? t('finding_driver')
        : (buggyStatus === BuggyStatus.ASSIGNED || buggyStatus === BuggyStatus.ARRIVING)
          ? t('driver_arriving')
          : buggyStatus === BuggyStatus.ON_TRIP
            ? t('en_route')
            : undefined;

    return (
      <button
        onClick={onClick}
        className={`group flex flex-col items-center justify-center w-full h-full relative font-barlow ${active ? 'text-green-700' : 'text-gray-400'
          }`}
      >
        <div className="mb-0.5 relative">
          <div className={`p-1.5 rounded-xl transition-colors ${active
            ? 'bg-gradient-to-br from-yellow-100 to-green-50'
            : 'group-hover:bg-yellow-50'
            }`}>
            <GuestAssetIcon
              asset={asset}
              defaultIconName={defaultIconName}
              FallbackIcon={DefaultIcon}
              size={20}
              className={`transition-all ${active ? 'text-green-700' : 'text-gray-500 group-hover:text-green-700'
                }`}
              strokeWidth={active ? 2.5 : 2}
            />
          </div>
          {urgentBadge ? (
            <span className="absolute -top-0.5 -right-0.5 bg-gradient-to-r from-red-500 to-pink-600 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white shadow-lg">
              !
            </span>
          ) : null}
          {active && (
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-green-600 rounded-full"></div>
          )}
        </div>
        <div className="flex flex-col items-center">
          <span className={`text-[10px] font-semibold ${active
            ? 'text-green-700'
            : urgentBadge
              ? 'text-red-600 font-bold'
              : 'text-gray-500 group-hover:text-green-700'
            }`}>
            {label}
          </span>
          {statusLabel && !active && (
            <span className="text-[9px] font-bold text-yellow-700 mt-0.5">
              {statusLabel}
            </span>
          )}
        </div>
      </button>
    );
  };

  // NavButton Component
  const NavButton: React.FC<{
    active: boolean;
    onClick: () => void;
    icon: LucideIcon;
    defaultIconName: string;
    asset?: GuestAssetConfig;
    label: string;
    special?: boolean;
    badge?: number;
    urgentBadge?: boolean;
    statusLabel?: string;
  }> = ({ active, onClick, icon: DefaultIcon, defaultIconName, asset, label, special, badge, urgentBadge, statusLabel }) => (
    <button
      onClick={onClick}
      className={`group flex flex-col items-center justify-center w-full h-full relative font-barlow ${active ? 'text-green-700' : 'text-gray-400'
        }`}
    >
      {special ? (
        <div className="relative mb-0.5">
          <div className={`p-2.5 rounded-2xl shadow-xl transform -translate-y-3 border-2 ${active
            ? 'bg-gradient-to-br from-green-700 to-emerald-900 text-yellow-100 border-yellow-200 shadow-green-900/40'
            : 'bg-gradient-to-br from-green-600 to-emerald-800 text-yellow-100 border-yellow-100 shadow-green-700/30'
            }`}>
            <GuestAssetIcon
              asset={asset}
              defaultIconName={defaultIconName}
              FallbackIcon={DefaultIcon}
              size={20}
              className="text-yellow-100"
              strokeWidth={2.5}
            />
          </div>
          {active && (
            <div className="absolute inset-0 -translate-y-3 rounded-2xl bg-yellow-200/30 -z-10"></div>
          )}
        </div>
      ) : (
        <div className="mb-0.5 relative">
          <div className={`p-1.5 rounded-xl transition-colors ${active
            ? 'bg-gradient-to-br from-yellow-100 to-green-50'
            : 'group-hover:bg-yellow-50'
            }`}>
            <GuestAssetIcon
              asset={asset}
              defaultIconName={defaultIconName}
              FallbackIcon={DefaultIcon}
              size={20}
              className={`transition-all ${active ? 'text-green-700' : 'text-gray-500 group-hover:text-green-700'
                }`}
              strokeWidth={active ? 2.5 : 2}
            />
          </div>
          {urgentBadge ? (
            <span className="absolute -top-0.5 -right-0.5 bg-gradient-to-r from-red-500 to-pink-600 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white shadow-lg">
              !
            </span>
          ) : badge && badge > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 bg-green-800 text-yellow-100 text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white shadow-lg">
              {badge > 9 ? '9+' : badge}
            </span>
          ) : null}
          {active && (
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-green-600 rounded-full"></div>
          )}
        </div>
      )}
      <div className={`flex flex-col items-center ${special ? '-mt-3' : ''}`}>
        <span className={`text-[10px] font-semibold ${active
          ? 'text-green-700'
          : urgentBadge
            ? 'text-red-600 font-bold'
            : 'text-gray-500 group-hover:text-green-700'
          }`}>
          {label}
        </span>
        {statusLabel && !active && (
          <span className="text-[9px] font-bold text-yellow-700 mt-0.5">
            {statusLabel}
          </span>
        )}
      </div>
    </button>
  );

  if (isAppLoading) {
    return <Loading fullScreen={true} message="Loading System..." />;
  }

  return (
    <BuggyStatusProvider user={user} currentView={view}>
      {/* Update Banner - Hiện khi có bản cập nhật mới, auto refresh */}
      <UpdateBanner />
      {/* Network Status Banner - Shows offline notification and auto-reloads */}
      <NetworkStatusBanner autoReload={true} position="top" showWhenOnline={true} />
      
      {/* PWA Install Prompt - Disabled */}
      {/* <PWAInstallPrompt /> */}
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<GuestLoginPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/staff/login" element={<StaffLoginPage />} />
        <Route path="/driver/login" element={<DriverLoginPage />} />
        <Route path="/reception/login" element={<ReceptionLoginPage />} />
        <Route path="/supervisor/login" element={<SupervisorLoginPage />} />
        <Route path="/in25ad/login" element={<CollectionLoginPage />} />

        {/* Protected Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={[UserRole.ADMIN]} redirectTo="/admin/login">
              <AdminDashboardWrapper onLogout={handleLogout} />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="locations" replace />} />
          <Route path="locations" element={<LocationsTab />} />
          <Route path="menu" element={<MenuTab />} />
          <Route path="events" element={<EventsTab />} />
          <Route path="promos" element={<PromosTab />} />
          <Route path="users" element={<AdminRouteGuard><UsersTab /></AdminRouteGuard>} />
          <Route path="guests" element={<GuestsTab />} />
          <Route path="rooms" element={<RoomsTab />} />
          <Route path="history" element={<HistoryTab />} />
          <Route path="fleet" element={<FleetTab />} />
          <Route path="vehicles" element={<AdminRouteGuard><VehiclesTab /></AdminRouteGuard>} />
          <Route path="resort-ui" element={<AdminRouteGuard><ResortUiTab /></AdminRouteGuard>} />
          <Route path="chatbot" element={<AdminRouteGuard><ChatbotModule /></AdminRouteGuard>} />
        </Route>

        <Route
          path="/supervisor"
          element={
            <ProtectedRoute allowedRoles={[UserRole.SUPERVISOR]} redirectTo="/supervisor/login">
              <AdminDashboardWrapper onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/driver"
          element={
            <ErrorBoundary>
              <ProtectedRoute allowedRoles={[UserRole.DRIVER]} redirectTo="/driver/login">
                <Suspense fallback={<Loading fullScreen={true} message="Loading..." />}>
                  <DriverPortal onLogout={handleLogout} />
                </Suspense>
              </ProtectedRoute>
            </ErrorBoundary>
          }
        />

        <Route
          path="/staff"
          element={
            <ProtectedRoute allowedRoles={[UserRole.STAFF]} redirectTo="/staff/login">
              <StaffDashboardWrapper onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/reception"
          element={
            <ProtectedRoute allowedRoles={[UserRole.RECEPTION]} redirectTo="/reception/login">
              <ErrorBoundary>
                <ReceptionDashboardWrapper onLogout={handleLogout} />
              </ErrorBoundary>
            </ProtectedRoute>
          }
        />

        {/* Guest Routes */}
        <Route
          path="/"
          element={
            <ErrorBoundary>
              <ProtectedRoute allowedRoles={[UserRole.GUEST]} redirectTo="/login">
                <GuestHomeWrapper />
              </ProtectedRoute>
            </ErrorBoundary>
          }
        />

        {/* Default redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BuggyStatusProvider>
  );
};

// Main App Wrapper for Providers (LanguageProvider is at index.tsx root)
const App: React.FC = () => {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
};

export default App;
