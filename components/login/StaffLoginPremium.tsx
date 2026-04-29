import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '../../types';
import { authenticateStaff } from '../../services/authService';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';

interface StaffLoginPremiumProps {
  onLoginSuccess: (user: any) => void;
  setLanguage: (lang: string) => void;
}

export const StaffLoginPremium: React.FC<StaffLoginPremiumProps> = ({ onLoginSuccess, setLanguage }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    setAuthError('');

    try {
      const foundUser = await authenticateStaff(username, password);

      if (!foundUser) {
        setAuthError('Invalid credentials. Please check Username and Password.');
        setIsAuthLoading(false);
        return;
      }

      if (foundUser.role !== UserRole.STAFF) {
        setAuthError(`This account is for ${foundUser.role} role. Please use the correct login page.`);
        setIsAuthLoading(false);
        return;
      }

      onLoginSuccess(foundUser);
      if (foundUser.language) {
        setLanguage(foundUser.language);
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setAuthError(error.message || 'Login failed. Please try again.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-center items-center p-6 relative overflow-hidden">
      {/* Decorative orange circles */}
      <div className="absolute -top-[100px] -right-[80px] w-[350px] h-[350px] rounded-full bg-gradient-to-br from-orange-400 to-orange-500 opacity-90" />
      <div className="absolute -bottom-[60px] -left-[60px] w-[200px] h-[200px] rounded-full bg-gradient-to-br from-orange-200 to-orange-300 opacity-50" />

      {/* Back Button */}
      <button
        onClick={() => navigate('/in25ad/login')}
        className="absolute top-5 left-5 z-20 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black/5 border border-black/[0.08] text-orange-900 font-['Barlow'] text-[13px] font-medium hover:bg-black/10 transition-colors"
      >
        <ArrowLeft size={16} />
        <span>Back</span>
      </button>

      {/* Login Card */}
      <div className="w-full max-w-md bg-white/75 backdrop-blur-[20px] border border-white/50 rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.08)] p-7 z-10 relative">
        {/* Branding */}
        <div className="text-center mb-10">
          <h1 className="font-serif text-[26px] font-bold text-orange-900 tracking-[2px] uppercase mb-1.5">
            {t('login_resort_name')}
          </h1>
          <p className="font-['Barlow'] text-[11px] text-orange-700/70 tracking-[3px] uppercase">
            {t('login_resort_subtitle')}
          </p>
          <div className="w-[50px] h-[2px] bg-gradient-to-r from-transparent via-orange-500 to-transparent mx-auto my-5" />
          <p className="font-['Barlow'] text-[13px] font-semibold text-orange-600 tracking-[3px] uppercase">
            {t('login_staff_title')} Login
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-['Barlow'] text-[11px] font-semibold text-orange-900/70 tracking-[2px] uppercase mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl bg-orange-50 border-[1.5px] border-orange-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none text-gray-900 font-['Barlow'] text-[15px] placeholder:text-orange-300"
              placeholder="Staff ID"
              required
            />
          </div>
          <div>
            <label className="block font-['Barlow'] text-[11px] font-semibold text-orange-900/70 tracking-[2px] uppercase mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3.5 rounded-xl bg-orange-50 border-[1.5px] border-orange-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none text-gray-900 font-['Barlow'] text-[15px] placeholder:text-orange-300"
                placeholder="Enter password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-orange-400 hover:text-orange-600"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {authError && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-['Barlow'] flex items-center gap-2">
              <span className="w-2 h-2 bg-red-600 rounded-full shrink-0" />
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={isAuthLoading}
            className="w-full bg-gradient-to-r from-orange-600 to-orange-500 text-white font-['Barlow'] text-[15px] font-semibold tracking-[1px] py-4 rounded-xl shadow-[0_8px_25px_rgba(234,88,12,0.3)] hover:from-orange-700 hover:to-orange-600 disabled:opacity-70 flex justify-center items-center transition-all"
          >
            {isAuthLoading ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>Sign In →</span>
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="font-['Barlow'] text-[11px] text-orange-900/35">
            {t('login_copyright')}
          </p>
        </div>
      </div>
    </div>
  );
};
