import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authenticateStaff } from '../../services/authService';
import { UserRole } from '../../types';
import { Eye, EyeOff, ArrowUpRight, User, Lock, AlertCircle, Play, ChevronLeft } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';

interface DriverLoginProps {
  onLoginSuccess: (user: any) => void;
  setLanguage: (lang: string) => void;
}

export const DriverLogin: React.FC<DriverLoginProps> = ({ onLoginSuccess, setLanguage }) => {
  const navigate = useNavigate();
  const { t, resortName } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    setAuthError('');

    try {
      const foundUser = await authenticateStaff(username, password);

      if (!foundUser) {
        setAuthError(t('driver_login_error_invalid'));
        setIsAuthLoading(false);
        return;
      }

      if (foundUser.role !== UserRole.DRIVER) {
        setAuthError(
          t('driver_login_error_wrong_role').replace(/\{\{ROLE\}\}/g, String(foundUser.role)),
        );
        setIsAuthLoading(false);
        return;
      }

      if (foundUser) {
        onLoginSuccess(foundUser);
        if (foundUser.language) {
          setLanguage(foundUser.language);
        }
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setAuthError(error.message || t('driver_login_error_failed'));
    } finally {
      setIsAuthLoading(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#0a0a0a]">
      {/* Ambient gradient + noise backdrop (minimal, premium, zero-asset) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.25)_0%,transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(5,150,105,0.18)_0%,transparent_50%),linear-gradient(180deg,#022c22_0%,#0a0a0a_100%)]" />
      <div className="absolute inset-0 opacity-[0.07] mix-blend-overlay"
           style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.8) 1px, transparent 1px)', backgroundSize: '3px 3px' }} />

      {/* Floating nav bar — rounded-[16px], white with subtle shadow */}
      <nav className="fixed top-4 left-4 right-4 z-30 flex items-center justify-between rounded-[16px] bg-white/95 backdrop-blur-md px-3 py-2 shadow-[0_8px_32px_rgba(0,0,0,0.12)] sm:top-5 sm:px-5 sm:py-2.5"
           style={{ marginTop: 'max(0px, env(safe-area-inset-top))' }}>
        <button
          type="button"
          onClick={() => navigate('/in25ad/login')}
          className="flex items-center gap-2 min-h-10 pl-1 pr-2 -ml-1 rounded-full hover:bg-black/[0.04] active:bg-black/[0.06] touch-manipulation transition-colors"
          aria-label={t('driver_login_back')}
        >
          <span className="w-8 h-8 rounded-full bg-[#0a0a0a] flex items-center justify-center shrink-0">
            <ChevronLeft className="w-5 h-5 text-white" strokeWidth={2.25} aria-hidden />
          </span>
          <span className="font-barlow font-semibold text-[13px] text-[#0a0a0a]">
            {t('driver_login_back')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="group flex items-center gap-1.5 rounded-full bg-[#0a0a0a] pl-3.5 pr-1 py-1 text-white touch-manipulation active:scale-[0.97] transition-transform"
        >
          <span className="font-barlow font-medium text-[12px] sm:text-[13px] tracking-tight">
            {t('driver_login_submit')}
          </span>
          <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center">
            <ArrowUpRight size={14} className="text-[#0a0a0a]" strokeWidth={2.5} />
          </span>
        </button>
      </nav>

      {/* Hero content — Agency-style centered headline */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-[100dvh] px-5 py-24 text-center">
        {/* Eyebrow */}
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-barlow text-[11px] uppercase tracking-[0.2em] text-emerald-200/90 backdrop-blur-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          {resortName || 'Resort'}
        </span>

        {/* Primary Headline */}
        <h1 className="font-barlow font-medium text-white text-[40px] sm:text-[56px] md:text-[72px] leading-[0.95] tracking-[-0.04em] max-w-[14ch]">
          {t('driver_login_brand_title')}
        </h1>
        <h2 className="font-instrument italic text-white text-[56px] sm:text-[76px] md:text-[96px] leading-[0.95] tracking-[-0.02em] -mt-1 sm:-mt-2">
          at your service
        </h2>

        {/* Subtext */}
        <p className="mt-6 max-w-[38ch] font-barlow font-medium text-[15px] sm:text-[18px] leading-relaxed text-white/70 tracking-tight">
          {t('driver_login_welcome')} · {t('driver_login_sign_in_title')}
        </p>

        {/* Secondary CTA — white pill button with play icon */}
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="mt-9 inline-flex items-center gap-2.5 rounded-full bg-white pl-3 pr-6 py-2.5 font-barlow font-semibold text-[15px] text-[#0a0a0a] shadow-[0_10px_40px_rgba(255,255,255,0.12)] touch-manipulation active:scale-[0.98] transition-transform min-h-[52px]"
        >
          <span className="w-9 h-9 rounded-full bg-[#0a0a0a] flex items-center justify-center">
            <Play size={14} fill="#fff" className="text-white ml-0.5" />
          </span>
          {t('driver_login_sign_in_title')}
        </button>

        {/* Meta footer at bottom */}
        <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-5 pb-6 font-barlow text-[10px] uppercase tracking-[0.2em] text-white/40"
             style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
          <span>{t('login_copyright')}</span>
          <span className="hidden sm:inline">Driver Portal</span>
        </div>
      </main>

      {/* Login form — slide-up sheet on all devices (premium minimal) */}
      {showForm && (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
             onClick={() => !isAuthLoading && setShowForm(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl p-6 sm:p-7 animate-in slide-in-from-bottom duration-300"
            style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
          >
            {/* Drag handle */}
            <div className="sm:hidden flex justify-center -mt-2 mb-4">
              <div className="w-10 h-1 bg-gray-300 rounded-full" />
            </div>

            <div className="mb-6">
              <span className="font-barlow text-[11px] uppercase tracking-[0.2em] text-emerald-600 font-semibold">
                {t('driver_login_welcome')}
              </span>
              <h3 className="mt-1 font-instrument italic text-[36px] leading-[0.95] tracking-[-0.02em] text-[#0a0a0a]">
                {t('driver_login_sign_in_title')}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Staff ID */}
              <div>
                <label className="block font-barlow text-[11px] uppercase tracking-[0.15em] font-semibold text-gray-500 mb-2">
                  {t('driver_login_staff_id_label')}
                </label>
                <div className="relative">
                  <User size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-gray-200 bg-gray-50 font-barlow text-[15px] text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-[#0a0a0a] focus:ring-2 focus:ring-[#0a0a0a]/10 outline-none transition-colors min-h-[52px]"
                    placeholder={t('driver_login_staff_id_placeholder')}
                    required
                    disabled={isAuthLoading}
                    autoComplete="username"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block font-barlow text-[11px] uppercase tracking-[0.15em] font-semibold text-gray-500 mb-2">
                  {t('driver_login_password_label')}
                </label>
                <div className="relative">
                  <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-12 py-3.5 rounded-2xl border border-gray-200 bg-gray-50 font-barlow text-[15px] text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-[#0a0a0a] focus:ring-2 focus:ring-[#0a0a0a]/10 outline-none transition-colors min-h-[52px]"
                    placeholder={t('driver_login_password_placeholder')}
                    required
                    disabled={isAuthLoading}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-full touch-manipulation"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {authError && (
                <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-3 font-barlow text-[13px] font-medium text-red-800">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              {/* Submit — dark pill with circular 45° arrow */}
              <button
                type="submit"
                disabled={isAuthLoading}
                className="group w-full flex items-center justify-between gap-2 rounded-full bg-[#0a0a0a] pl-6 pr-1.5 py-1.5 font-barlow font-semibold text-[15px] text-white disabled:opacity-60 active:scale-[0.98] transition-transform min-h-[56px] mt-2"
              >
                <span className="pl-1">
                  {isAuthLoading ? t('driver_login_signing_in') : t('driver_login_submit')}
                </span>
                <span className="w-11 h-11 rounded-full bg-white flex items-center justify-center flex-shrink-0">
                  {isAuthLoading ? (
                    <span className="w-4 h-4 rounded-full border-2 border-[#0a0a0a]/30 border-t-[#0a0a0a] animate-spin" />
                  ) : (
                    <ArrowUpRight size={16} className="text-[#0a0a0a]" strokeWidth={2.5} />
                  )}
                </span>
              </button>

              {/* Demo hint */}
              <div className="mt-3 text-center text-xs text-gray-500 bg-yellow-50 border border-yellow-200 rounded-md py-2 px-3">
                <strong>Demo:</strong> Username <code>mike</code> · Password <code>123</code>
              </div>

              <p className="pt-2 text-center font-barlow text-[11px] text-gray-400 tracking-wide">
                {t('login_copyright')}
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
