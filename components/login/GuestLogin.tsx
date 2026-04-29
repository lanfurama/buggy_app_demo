import React, { useState, useCallback, useMemo, memo } from 'react';
import Loading from '../Loading';
import { authenticateUserByCode, authenticateUser } from '../../services/authService';
import { useTranslation } from '../../contexts/LanguageContext';
import { 
  User, 
  Key, 
  Hash, 
  Globe, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  ChevronDown
} from 'lucide-react';

interface GuestLoginProps {
  onLoginSuccess: (user: any) => void;
  setLanguage: (lang: any) => void;
}

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'vi', label: 'Tiếng Việt', flag: '🇻🇳' },
];

export const GuestLogin: React.FC<GuestLoginProps> = memo(({ onLoginSuccess, setLanguage }) => {
  const [loginMethod, setLoginMethod] = useState<'code' | 'room'>('room');
  const [isLangOpen, setIsLangOpen] = useState(false);

  const [checkInCode, setCheckInCode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('guest_check_in_code') || '';
    }
    return '';
  });
  const [rememberCode, setRememberCode] = useState(true);

  const [roomNumber, setRoomNumber] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('guest_room_number') || '';
    }
    return '';
  });
  const [lastName, setLastName] = useState('');

  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [showLoading, setShowLoading] = useState(false);
  const { t, resortConfig, language } = useTranslation();

  const currentLanguage = useMemo(() => 
    LANGUAGES.find(l => l.code === language) || LANGUAGES[0], 
  [language]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    setAuthError('');

    try {
      let foundUser: any = null;

      if (loginMethod === 'code') {
        foundUser = await authenticateUserByCode(checkInCode.trim().toUpperCase());

        if (!foundUser) {
          setAuthError(t('error_invalid_code'));
          setIsAuthLoading(false);
          return;
        }

        if (rememberCode && typeof window !== 'undefined') {
          localStorage.setItem('guest_check_in_code', checkInCode.trim().toUpperCase());
          localStorage.setItem('guest_room_number', foundUser.roomNumber || '');
        } else if (typeof window !== 'undefined') {
          localStorage.removeItem('guest_check_in_code');
          localStorage.removeItem('guest_room_number');
        }
      } else {
        foundUser = await authenticateUser(lastName.trim(), roomNumber.trim());

        if (!foundUser) {
          setAuthError(t('error_invalid_room'));
          setIsAuthLoading(false);
          return;
        }

        if (typeof window !== 'undefined') {
          localStorage.setItem('guest_room_number', roomNumber.trim());
        }
      }

      if (foundUser) {
        setShowLoading(true);
        onLoginSuccess(foundUser);
        if (foundUser.language) {
          setLanguage(foundUser.language);
        }
      }
    } catch (error: any) {
      setAuthError(error.message || t('guest_login_error_generic'));
    } finally {
      setIsAuthLoading(false);
    }
  }, [loginMethod, checkInCode, rememberCode, lastName, roomNumber, onLoginSuccess, setLanguage, t]);

  const themeColors = useMemo(() => {
    const primary = resortConfig.theme?.primary || 'emerald';
    const bgMap: Record<string, string> = {
      emerald: 'bg-green-800',
      blue: 'bg-blue-900',
      slate: 'bg-slate-900',
      stone: 'bg-stone-900',
    };
    const textMap: Record<string, string> = {
      emerald: 'text-green-800',
      blue: 'text-blue-900',
      slate: 'text-slate-900',
      stone: 'text-stone-900',
    };
    const borderMap: Record<string, string> = {
      emerald: 'border-green-800',
      blue: 'border-blue-900',
      slate: 'border-slate-900',
      stone: 'border-stone-900',
    };
    const ringMap: Record<string, string> = {
      emerald: 'focus:ring-green-800/20',
      blue: 'focus:ring-blue-900/20',
      slate: 'focus:ring-slate-900/20',
      stone: 'focus:ring-stone-900/20',
    };

    return {
      bg: bgMap[primary] || bgMap.emerald,
      text: textMap[primary] || textMap.emerald,
      border: borderMap[primary] || borderMap.emerald,
      ring: ringMap[primary] || ringMap.emerald,
    };
  }, [resortConfig.theme?.primary]);

  if (showLoading) {
    return <Loading fullScreen={true} message={t('guest_login_loading_home')} />;
  }

  return (
    <div
      className="guest-login-root min-h-screen flex flex-col items-center justify-center relative font-barlow overflow-x-hidden antialiased [text-rendering:optimizeLegibility]"
      style={{
        background: 'linear-gradient(180deg, #ffffff 0%, #fefce8 35%, #f0fdf4 72%, #bbf7d0 100%)'
      }}
    >
      {/* Decorative radial glows */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(250,204,21,0.18),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(34,197,94,0.18),transparent_60%)]" />

      {/* Language Switcher - Absolute Top Right */}
      <div className="absolute top-4 right-4 z-50" style={{ top: 'max(1rem, env(safe-area-inset-top))' }}>
        <div className="relative">
          <button
            onClick={() => setIsLangOpen(!isLangOpen)}
            className="flex items-center gap-2 px-3 py-2 bg-white/95 backdrop-blur border border-green-100 rounded-full text-green-950 text-sm font-semibold hover:bg-yellow-50 transition-colors duration-200 ease-out shadow-sm"
          >
            <Globe className="w-4 h-4 shrink-0 text-green-700" />
            <span>{currentLanguage.flag} {currentLanguage.code.toUpperCase()}</span>
            <ChevronDown className={`w-3 h-3 shrink-0 transition-transform duration-200 ease-out ${isLangOpen ? 'rotate-180' : ''}`} />
          </button>

          {isLangOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-green-100 py-2 z-[60] guest-login-dropdown-enter">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => {
                    setLanguage(lang.code as any);
                    setIsLangOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                    language === lang.code
                      ? `text-green-800 bg-yellow-50 font-bold`
                      : 'text-gray-700 hover:bg-yellow-50'
                  }`}
                >
                  <span className="text-lg">{lang.flag}</span>
                  <span>{lang.label}</span>
                  {language === lang.code && <CheckCircle2 className="w-4 h-4 ml-auto text-green-700" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md px-4 z-10 py-10 relative">
        <div
          className="bg-white/95 backdrop-blur-sm rounded-[28px] border border-green-100/80 overflow-hidden guest-login-card-enter"
          style={{ boxShadow: '0 24px 48px -20px rgba(20,83,45,0.35), 0 6px 16px -6px rgba(20,83,45,0.12)' }}
        >

          {/* Top Branding Section — split typography */}
          <div className="px-6 pt-8 pb-5 text-center relative">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-100 border border-yellow-200 mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse" />
              <span className="text-[10px] tracking-[0.24em] uppercase font-bold text-green-800">
                {t('login_resort_subtitle')}
              </span>
            </div>

            <h1 className="text-green-950 leading-[0.95] tracking-tight mb-2">
              <span className="block font-barlow font-bold text-[26px]" style={{ letterSpacing: '-0.02em' }}>
                {resortConfig.resortName}
              </span>
              <span className="block font-instrument text-green-700 text-[36px] leading-none mt-1" style={{ letterSpacing: '-0.02em' }}>
                {t('login_guest_title')}
              </span>
            </h1>
            <div className="flex items-center justify-center gap-1.5 mt-4">
              <span className="w-6 h-0.5 bg-green-200 rounded-full" />
              <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full" />
              <span className="w-6 h-0.5 bg-green-200 rounded-full" />
            </div>
          </div>

          {/* Method Selector */}
          <div className="px-6 mb-5">
            <div className="flex bg-yellow-50 p-1 rounded-full relative overflow-hidden h-11 isolate border border-yellow-100">
              <div
                className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full shadow-md bg-green-800 transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] will-change-transform ${
                  loginMethod === 'code' ? 'translate-x-[calc(100%+2px)]' : 'translate-x-0'
                }`}
              />
              <button
                type="button"
                onClick={() => { setLoginMethod('room'); setAuthError(''); }}
                className={`flex-1 relative z-10 text-sm font-bold transition-colors duration-200 ease-out ${
                  loginMethod === 'room' ? 'text-yellow-50' : 'text-green-800 hover:text-green-900'
                }`}
              >
                {t('guest_login_method_room_name')}
              </button>
              <button
                type="button"
                onClick={() => { setLoginMethod('code'); setAuthError(''); }}
                className={`flex-1 relative z-10 text-sm font-bold transition-colors duration-200 ease-out ${
                  loginMethod === 'code' ? 'text-yellow-50' : 'text-green-800 hover:text-green-900'
                }`}
              >
                {t('guest_login_method_access_code')}
              </button>
            </div>
          </div>

          {/* Form Section */}
          <form onSubmit={handleSubmit} className="px-6 pb-7 space-y-4">
            <div className="min-h-[180px]">
              {loginMethod === 'room' ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-green-700 uppercase tracking-[0.2em] ml-1">
                      {t('guest_login_last_name_label')}
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-green-600/60 group-focus-within:text-green-700 transition-colors">
                        <User className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder={t('guest_login_last_name_placeholder')}
                        className="w-full pl-12 pr-4 py-3.5 bg-yellow-50/60 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-green-200 transition-colors duration-150 ease-out text-green-950 placeholder:text-green-900/30 font-medium"
                        required
                        autoFocus
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-green-700 uppercase tracking-[0.2em] ml-1">
                      {t('guest_login_room_label')}
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-green-600/60 group-focus-within:text-green-700 transition-colors">
                        <Hash className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        value={roomNumber}
                        onChange={(e) => setRoomNumber(e.target.value)}
                        placeholder={t('guest_login_room_placeholder')}
                        className="w-full pl-12 pr-4 py-3.5 bg-yellow-50/60 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-green-200 transition-colors duration-150 ease-out text-green-950 placeholder:text-green-900/30 font-medium"
                        required
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-green-700 uppercase tracking-[0.2em] ml-1">
                      {t('guest_login_checkin_code_label')}
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-green-600/60 group-focus-within:text-green-700 transition-colors">
                        <Key className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        value={checkInCode}
                        onChange={(e) => setCheckInCode(e.target.value.toUpperCase())}
                        placeholder={t('guest_login_checkin_code_placeholder')}
                        className="w-full pl-12 pr-4 py-4 bg-yellow-50/60 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-green-200 transition-colors duration-150 ease-out text-green-950 text-center text-2xl font-black tracking-[0.3em] placeholder:text-green-900/20"
                        maxLength={8}
                        required
                        autoFocus
                      />
                    </div>
                    <p className="text-[11px] text-green-700/70 text-center mt-2 italic font-instrument">
                      {t('guest_login_code_hint')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setRememberCode(!rememberCode)}
                    className="flex items-center gap-3 w-full p-3 bg-yellow-50/60 hover:bg-yellow-50 rounded-2xl transition-colors text-left border border-yellow-100"
                  >
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors duration-150 ease-out ${
                      rememberCode ? `bg-green-700 border-transparent` : 'border-green-200 bg-white'
                    }`}>
                      {rememberCode && <CheckCircle2 className="w-4 h-4 text-yellow-50" />}
                    </div>
                    <span className="text-sm font-semibold text-green-900">
                      {t('guest_login_remember_device')}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {authError && (
              <div className="bg-red-50 border border-red-100 text-red-600 px-3 py-2.5 rounded-2xl text-sm font-medium flex items-center gap-3 animate-shake">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {/* Premium submit CTA — pill with circular arrow housing */}
            <button
              type="submit"
              disabled={isAuthLoading}
              className="group w-full bg-green-950 text-yellow-50 font-bold pl-6 pr-1.5 py-1.5 rounded-full shadow-lg shadow-green-900/30 hover:shadow-xl hover:-translate-y-px active:translate-y-0 transition-[transform,box-shadow,opacity] duration-200 ease-out disabled:opacity-70 disabled:translate-y-0 flex justify-between items-center gap-3 motion-reduce:transition-none motion-reduce:hover:translate-y-0 font-barlow"
            >
              {isAuthLoading ? (
                <>
                  <span className="flex-1 text-center tracking-wide text-base">
                    {t('guest_login_authenticating')}
                  </span>
                  <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-yellow-200 text-green-950">
                    <div className="w-5 h-5 border-2 border-green-950/30 border-t-green-950 rounded-full animate-spin" />
                  </span>
                </>
              ) : (
                <>
                  <span className="flex-1 text-center text-base tracking-tight">
                    {t('guest_login_submit')}
                  </span>
                  <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-yellow-200 text-green-950 shadow-inner transition-transform group-hover:rotate-[15deg]">
                    <ArrowRight className="w-5 h-5 -rotate-45" strokeWidth={2.5} />
                  </span>
                </>
              )}
            </button>

            {/* Demo hint */}
            <div className="mt-3 text-center text-xs text-gray-500 bg-yellow-50 border border-yellow-200 rounded-md py-2 px-3">
              <strong>Demo:</strong> Room <code>101</code> · Last name <code>Smith</code>
            </div>
          </form>
        </div>

        {/* Footer Text */}
        <div className="mt-6 text-center text-green-800/70">
          <p className="text-[10px] uppercase tracking-[0.24em] font-semibold">
            {t('login_copyright')}
          </p>
        </div>
      </div>

      <style>{`
        @keyframes guest-login-fade-up {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes guest-login-fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .guest-login-card-enter {
          animation: guest-login-fade-up 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .guest-login-dropdown-enter {
          animation: guest-login-fade-in 160ms ease-out both;
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        .animate-shake {
          animation: shake 0.3s cubic-bezier(.36,.07,.19,.97) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .guest-login-card-enter,
          .guest-login-dropdown-enter {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
});

GuestLogin.displayName = 'GuestLogin';

