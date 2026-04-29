import React from 'react';
import { StaffLogin } from '../components/login/StaffLogin';
import { UserRole } from '../types';
import { useTranslation } from '../contexts/LanguageContext';

const ReceptionLoginPage: React.FC = () => {
  const { setLanguage } = useTranslation();

  const handleLoginSuccess = (user: any) => {
    localStorage.setItem('furama_user', JSON.stringify(user));
    // Default reception language to Vietnamese if no preference saved
    setLanguage((user.language as any) || 'vi');
    window.location.href = '/reception';
  };

  return (
    <StaffLogin
      role={UserRole.RECEPTION}
      onLoginSuccess={handleLoginSuccess}
      setLanguage={setLanguage}
    />
  );
};

export default ReceptionLoginPage;

