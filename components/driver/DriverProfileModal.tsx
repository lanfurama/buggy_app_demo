import React, { useState, useEffect } from 'react';
import { X, Eye, EyeOff, ArrowUpRight } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { updateUser } from '../../services/dataService';
import { useToast } from '../../hooks/useToast';
import { VehicleSelector, DriverVehicleAssignment } from './VehicleSelector';

interface DriverProfileModalProps {
    driverId: string;
    currentLastName: string;
    vehicleAssignment?: DriverVehicleAssignment | null;
    onVehicleAssignmentChange?: (assignment: DriverVehicleAssignment | null) => void;
    onClose: () => void;
    onSuccess: () => void;
}

export const DriverProfileModal: React.FC<DriverProfileModalProps> = ({
    driverId,
    currentLastName,
    vehicleAssignment,
    onVehicleAssignmentChange,
    onClose,
    onSuccess
}) => {
    const { t } = useTranslation();
    const toast = useToast();
    const [name, setName] = useState(currentLastName || '');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setName(currentLastName || '');
    }, [currentLastName]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const nameTrim = name.trim();
        if (!nameTrim) {
            toast.warning(t('profile_name_required'));
            return;
        }
        if (newPassword) {
            if (newPassword.length < 4) {
                toast.warning(t('driver_password_min_length'));
                return;
            }
            if (newPassword !== confirmPassword) {
                toast.warning(t('profile_passwords_no_match'));
                return;
            }
        }

        setSaving(true);
        try {
            const updateData: { lastName: string; password?: string } = { lastName: nameTrim };
            if (newPassword) updateData.password = newPassword;
            await updateUser(driverId, updateData);

            const saved = localStorage.getItem('furama_user');
            if (saved) {
                try {
                    const user = JSON.parse(saved);
                    if (user) {
                        user.lastName = nameTrim;
                        localStorage.setItem('furama_user', JSON.stringify(user));
                    }
                } catch {
                    // localStorage data corrupted, skip local update
                }
            }

            onSuccess();
            toast.success(t('profile_update_success_msg'));
            onClose();
        } catch (err: any) {
            console.error('Driver profile update failed:', err);
            toast.error(t('profile_update_failed_msg') + (err?.message ? ` (${err.message})` : ''));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <div
                className="bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto"
                style={{ paddingBottom: 'max(0px, env(safe-area-inset-bottom))' }}
                onClick={e => e.stopPropagation()}
            >
                {/* Drag handle */}
                <div className="sm:hidden flex justify-center pt-3 pb-1">
                    <div className="w-10 h-1 bg-gray-300 rounded-full" />
                </div>

                <div className="flex items-center justify-between px-5 pt-4 pb-3">
                    <div>
                        <span className="font-barlow text-[10px] font-semibold text-emerald-600 uppercase tracking-[0.2em]">
                            Driver
                        </span>
                        <h2 className="font-instrument italic text-[28px] leading-tight tracking-[-0.02em] text-[#0a0a0a]">
                            {t('driver_profile_title')}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center touch-manipulation"
                        aria-label={t('close_button')}
                    >
                        <X size={18} strokeWidth={2.5} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-5 pb-5 space-y-4">
                    <div>
                        <label className="block font-barlow text-[11px] uppercase tracking-[0.15em] font-semibold text-gray-500 mb-2">
                            {t('driver_profile_name')}
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            onFocus={e => setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)}
                            className="w-full px-4 py-3.5 rounded-2xl border border-gray-200 bg-gray-50 font-barlow text-[15px] text-gray-900 focus:bg-white focus:border-[#0a0a0a] focus:ring-2 focus:ring-[#0a0a0a]/10 outline-none transition-colors min-h-[52px]"
                            placeholder={t('name_placeholder')}
                            autoComplete="name"
                        />
                    </div>

                    <div>
                        <label className="block font-barlow text-[11px] uppercase tracking-[0.15em] font-semibold text-gray-500 mb-2">
                            {t('driver_new_password')}
                        </label>
                        <div className="relative">
                            <input
                                type={showNewPassword ? 'text' : 'password'}
                                value={newPassword}
                                onChange={e => setNewPassword(e.target.value)}
                                onFocus={e => setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)}
                                className="w-full px-4 pr-12 py-3.5 rounded-2xl border border-gray-200 bg-gray-50 font-barlow text-[15px] text-gray-900 focus:bg-white focus:border-[#0a0a0a] focus:ring-2 focus:ring-[#0a0a0a]/10 outline-none transition-colors min-h-[52px]"
                                placeholder="••••••••"
                                autoComplete="new-password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowNewPassword(v => !v)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-full touch-manipulation"
                            >
                                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                        <p className="font-barlow text-[11px] text-gray-500 mt-1.5 tracking-tight">
                            {t('driver_profile_password_hint')}
                        </p>
                    </div>

                    {newPassword ? (
                        <div>
                            <label className="block font-barlow text-[11px] uppercase tracking-[0.15em] font-semibold text-gray-500 mb-2">
                                {t('driver_confirm_password')}
                            </label>
                            <div className="relative">
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={e => setConfirmPassword(e.target.value)}
                                    onFocus={e => setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)}
                                    className="w-full px-4 pr-12 py-3.5 rounded-2xl border border-gray-200 bg-gray-50 font-barlow text-[15px] text-gray-900 focus:bg-white focus:border-[#0a0a0a] focus:ring-2 focus:ring-[#0a0a0a]/10 outline-none transition-colors min-h-[52px]"
                                    placeholder="••••••••"
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(v => !v)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-full touch-manipulation"
                                >
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>
                    ) : null}

                    {/* Vehicle Assignment Section */}
                    <div className="border-t border-gray-100 pt-4">
                        <h3 className="font-barlow text-[11px] uppercase tracking-[0.15em] font-semibold text-gray-500 mb-3">
                            {t('driver_vehicle_assignment_section')}
                        </h3>
                        <VehicleSelector
                            driverId={driverId}
                            currentAssignment={vehicleAssignment}
                            onAssignmentChange={onVehicleAssignmentChange}
                        />
                    </div>

                    <div className="flex gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 min-h-[52px] px-4 py-2 rounded-full bg-gray-100 hover:bg-gray-200 font-barlow font-semibold text-[14px] text-gray-700 touch-manipulation tracking-tight"
                        >
                            {t('cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex-1 flex items-center justify-between gap-2 rounded-full bg-[#0a0a0a] hover:bg-gray-900 pl-5 pr-1.5 py-1.5 font-barlow font-semibold text-[14px] text-white disabled:opacity-60 active:scale-[0.98] transition-transform min-h-[52px] touch-manipulation"
                        >
                            <span className="tracking-tight">{saving ? t('saving') : t('save')}</span>
                            <span className="w-10 h-10 rounded-full bg-emerald-400 flex items-center justify-center flex-shrink-0">
                                <ArrowUpRight size={14} className="text-[#0a0a0a]" strokeWidth={2.5} />
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
