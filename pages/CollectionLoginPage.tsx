import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StaffLogin } from '../components/login/StaffLogin';
import { UserRole } from '../types';
import { useTranslation } from '../contexts/LanguageContext';
import { setDriverOnlineFor10Hours } from '../services/dataService';
import {
  Briefcase,
  Car,
  UserCheck,
  ArrowLeft,
  Shield,
  ChevronRight,
} from 'lucide-react';

const SERIF: React.CSSProperties = { fontFamily: "'Playfair Display', serif" };

const CollectionLoginPage: React.FC = () => {
  const { setLanguage, t, resortConfig } = useTranslation();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  const roleToRouteMap: Record<UserRole, string> = {
    [UserRole.RECEPTION]: '/reception/login',
    [UserRole.STAFF]: '/staff/login',
    [UserRole.DRIVER]: '/driver/login',
    [UserRole.SUPERVISOR]: '/supervisor/login',
    [UserRole.ADMIN]: '/admin/login',
    [UserRole.GUEST]: '/login',
  };

  const roles = [
    {
      role: UserRole.STAFF,
      label: 'Staff',
      description: 'Dining · Spa · Housekeeping',
      icon: Briefcase,
      color: '#b45309',
      tint: '#fef3c7',
    },
    {
      role: UserRole.DRIVER,
      label: 'Driver',
      description: 'Buggy fleet & dispatch',
      icon: Car,
      color: '#047857',
      tint: '#d1fae5',
    },
    {
      role: UserRole.SUPERVISOR,
      label: 'Supervisor',
      description: 'Shift oversight & approvals',
      icon: UserCheck,
      color: '#1e40af',
      tint: '#dbeafe',
    },
    {
      role: UserRole.ADMIN,
      label: 'Admin',
      description: 'System control & users',
      icon: Shield,
      color: '#9f1239',
      tint: '#ffe4e6',
    },
  ];

  const handleLoginSuccess = async (user: any) => {
    localStorage.setItem('furama_user', JSON.stringify(user));
    if (user.language) {
      setLanguage(user.language as any);
    }

    if (user.id && user.role === UserRole.DRIVER) {
      try {
        await setDriverOnlineFor10Hours(user.id);
      } catch (error) {
        console.error('Failed to set driver online for 10 hours:', error);
      }
    }

    switch (user.role) {
      case UserRole.SUPERVISOR:
      case UserRole.ADMIN:
        window.location.href = '/admin';
        break;
      case UserRole.DRIVER:
        window.location.href = '/driver';
        break;
      case UserRole.STAFF:
        window.location.href = '/staff';
        break;
      case UserRole.RECEPTION:
        window.location.href = '/reception';
        break;
      default:
        window.location.href = '/';
    }
  };

  if (selectedRole) {
    return (
      <div className="relative">
        <button
          onClick={() => setSelectedRole(null)}
          className="absolute top-4 left-4 z-20 flex items-center gap-2 rounded-full border border-stone-300 bg-white/90 px-4 py-2 text-stone-700 shadow-sm active:scale-95"
          style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}
        >
          <ArrowLeft size={18} />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Back
          </span>
        </button>
        <StaffLogin
          role={selectedRole}
          onLoginSuccess={handleLoginSuccess}
          setLanguage={setLanguage}
        />
      </div>
    );
  }

  return (
    <div
      className="min-h-[100svh] bg-white text-stone-900"
      style={{ fontFamily: "'Lato', sans-serif" }}
    >
      <div
        className="flex min-h-[100svh] flex-col"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* Header */}
        <header className="flex items-center justify-between px-5 py-4 md:px-8">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="" className="h-7 w-7 object-contain" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-700">
              Concierge Ops
            </span>
          </div>
          <button
            onClick={() => navigate('/login')}
            className="text-[11px] uppercase tracking-[0.15em] text-stone-500 active:text-stone-900"
          >
            Guest →
          </button>
        </header>

        {/* Main */}
        <main className="flex flex-1 flex-col px-5 py-8 md:px-8 md:py-12">
          <div className="mx-auto w-full max-w-md">
            {/* Hero */}
            <h1
              className="mb-3 leading-tight text-stone-900"
              style={{
                ...SERIF,
                fontSize: 'clamp(2rem, 8vw, 2.75rem)',
                fontWeight: 700,
              }}
            >
              Staff Portal
            </h1>
            <p className="mb-8 text-sm text-stone-500 md:mb-10">
              Select your role to sign in — {resortConfig.resortName}
            </p>

            {/* Role list */}
            <div className="space-y-2.5">
              {roles.map(
                ({ role, label, description, icon: Icon, color, tint }) => (
                  <button
                    key={role}
                    onClick={() => navigate(roleToRouteMap[role])}
                    className="flex w-full items-center gap-4 rounded-xl border border-stone-200 bg-white px-4 py-4 text-left transition-transform active:scale-[0.99]"
                    style={{
                      minHeight: '72px',
                      borderLeftWidth: '3px',
                      borderLeftColor: color,
                    }}
                  >
                    <div
                      className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: tint, color }}
                    >
                      <Icon size={20} strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-stone-900">
                        {label}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-stone-500">
                        {description}
                      </p>
                    </div>
                    <ChevronRight
                      size={18}
                      className="flex-shrink-0 text-stone-400"
                    />
                  </button>
                )
              )}
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="px-5 pb-2 md:px-8">
          <p className="text-center text-[10px] uppercase tracking-[0.15em] text-stone-400">
            {t('login_copyright')}
          </p>
        </footer>
      </div>
    </div>
  );
};

export default CollectionLoginPage;
