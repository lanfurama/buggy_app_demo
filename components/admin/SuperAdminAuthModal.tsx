import React, { useState } from 'react';
import { ShieldCheck, X, Eye, EyeOff } from 'lucide-react';
import { verifySuperAdmin } from '../../services/authService';

interface SuperAdminAuthModalProps {
    onSuccess: () => void;
    onCancel: () => void;
}

export const SuperAdminAuthModal: React.FC<SuperAdminAuthModalProps> = ({ onSuccess, onCancel }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);

    const handleVerify = async () => {
        if (!username.trim() || !password.trim()) {
            setError('Please enter superadmin username and password.');
            return;
        }
        setIsVerifying(true);
        setError('');
        const ok = await verifySuperAdmin(username.trim(), password);
        setIsVerifying(false);
        if (ok) {
            onSuccess();
        } else {
            setError('Invalid superadmin credentials. Access denied.');
            setPassword('');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleVerify();
        if (e.key === 'Escape') onCancel();
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onCancel}>
            <div
                className="bg-white rounded-xl shadow-2xl border border-gray-200 w-[95vw] max-w-sm p-6 relative"
                onClick={e => e.stopPropagation()}
                onKeyDown={handleKeyDown}
            >
                <button onClick={onCancel} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                    <X size={18} />
                </button>

                <div className="flex items-center gap-2 mb-1">
                    <ShieldCheck size={20} className="text-amber-600" />
                    <h3 className="text-base font-bold text-gray-800">Superadmin Required</h3>
                </div>
                <p className="text-xs text-gray-500 mb-4">This action requires superadmin authorization.</p>

                <div className="space-y-3 mb-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Username</label>
                        <input
                            type="text"
                            autoFocus
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-900 focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            placeholder="Superadmin username"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Password</label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-9 text-sm bg-gray-50 text-gray-900 focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="Superadmin password"
                            />
                            <button
                                type="button"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                onClick={() => setShowPassword(p => !p)}
                            >
                                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                        </div>
                    </div>
                </div>

                {error && (
                    <p className="text-xs text-red-600 font-medium mb-3">{error}</p>
                )}

                <div className="flex justify-end gap-2">
                    <button
                        onClick={onCancel}
                        className="px-4 py-2 rounded-lg text-sm font-semibold text-gray-600 border border-gray-300 hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleVerify}
                        disabled={isVerifying || !username || !password}
                        className="px-4 py-2 rounded-lg text-sm font-bold bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 transition-colors"
                    >
                        {isVerifying ? 'Verifying...' : 'Confirm'}
                    </button>
                </div>
            </div>
        </div>
    );
};
