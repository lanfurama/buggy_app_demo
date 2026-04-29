import React from 'react';
import { useNavigate } from 'react-router-dom';
import { StaffLoginPremium } from '../components/login/StaffLoginPremium';
import { useTranslation } from '../contexts/LanguageContext';

const StaffLoginPage: React.FC = () => {
  const { setLanguage } = useTranslation();
  const navigate = useNavigate();

  const handleLoginSuccess = (user: any) => {
    localStorage.setItem('furama_user', JSON.stringify(user));
    if (user.language) {
      setLanguage(user.language as any);
    }
    navigate('/staff');
  };

  return (
    <StaffLoginPremium
      onLoginSuccess={handleLoginSuccess}
      setLanguage={setLanguage}
    />
  );
};

export default StaffLoginPage;
