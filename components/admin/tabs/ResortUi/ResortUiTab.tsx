import React, { useState } from 'react';
import { Loader2, Navigation, LayoutGrid, ShoppingBag, ToggleLeft } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { useResortUi } from './hooks/useResortUi';
import { ResortFilters } from './components/ResortFilters';
import { AddResortModal } from './components/AddResortModal';
import { BrandingSection } from './components/BrandingSection';
import { HeroSection } from './components/HeroSection';
import { IconSection } from './components/IconSection';
import { OtherUiSection } from './components/OtherUiSection';
import { resortUiService } from './services/resortUiService';
import { NAV_KEYS, NAV_LABELS, SERVICE_KEYS, SERVICE_LABELS, ORDER_KEYS } from './constants';

export const ResortUiTab: React.FC = () => {
    const { t } = useTranslation();
    const [showAddModal, setShowAddModal] = useState(false);
    const {
        configs, setConfigs, selectedId, setSelectedId, config, isLoading, openSection, setOpenSection, activating,
        branding, setBranding, theme, setTheme, hero, setHero, nav, setNav, serviceMenu, setServiceMenu,
        activeOrders, setActiveOrders, otherUI, setOtherUI, saving, loadConfigs, handleSelectResort, handleSave
    } = useResortUi();

    if (isLoading) return <div className="flex items-center justify-center py-24"><Loader2 size={32} className="animate-spin text-emerald-600" /></div>;
    if (!configs.length && !isLoading) return <div className="flex flex-col items-center justify-center py-24 text-gray-500"><p className="font-semibold">{t('admin_no_resort_configs') || 'No resort configurations found.'}</p><button onClick={loadConfigs} className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold">{t('retry') || 'Retry'}</button></div>;

    const toggle = (s: string) => setOpenSection(p => p === s ? '' : s);

    return (
        <>
            <ResortFilters configs={configs} selectedId={selectedId} onSelect={handleSelectResort} onAddClick={() => setShowAddModal(true)} onRefresh={loadConfigs} activating={activating} />
            {showAddModal && <AddResortModal onClose={() => setShowAddModal(false)} onCreated={cfg => { setConfigs(p => [...p, cfg]); setSelectedId(cfg.resort_id); setShowAddModal(false); }} />}
            
            <BrandingSection open={openSection === 'branding'} onToggle={() => toggle('branding')} branding={branding} setBranding={setBranding} theme={theme} setTheme={setTheme} onSave={() => handleSave('branding', { ...branding, theme }, resortUiService.update)} saving={!!saving.branding} />
            <HeroSection open={openSection === 'hero'} onToggle={() => toggle('hero')} hero={hero} setHero={setHero} onSave={() => handleSave('hero', { home: { hero: { ...hero, fallbackImageUrls: hero.fallbackImageUrls.filter(Boolean) } } }, resortUiService.patchGuestUi)} saving={!!saving.hero} />
            <IconSection icon={Navigation} title="Navigation Bar Icons" open={openSection === 'nav'} onToggle={() => toggle('nav')} keys={NAV_KEYS} labels={NAV_LABELS} values={nav} onChange={(k, v) => setNav(p => ({ ...p, [k]: v }))} onSave={() => handleSave('nav', { nav }, resortUiService.patchGuestUi)} saving={!!saving.nav} />
            <IconSection icon={LayoutGrid} title="Service Menu Icons" open={openSection === 'serviceMenu'} onToggle={() => toggle('serviceMenu')} keys={SERVICE_KEYS} labels={SERVICE_LABELS} values={serviceMenu} onChange={(k, v) => setServiceMenu(p => ({ ...p, [k]: v }))} onSave={() => handleSave('serviceMenu', { items: serviceMenu }, resortUiService.patchServiceMenu)} saving={!!saving.serviceMenu} />
            <IconSection icon={ShoppingBag} title="Active Orders Icons" open={openSection === 'activeOrders'} onToggle={() => toggle('activeOrders')} keys={ORDER_KEYS} labels={{}} values={activeOrders} onChange={(k, v) => setActiveOrders(p => ({ ...p, [k]: v }))} onSave={() => handleSave('activeOrders', { activeOrders }, resortUiService.patchGuestUi)} saving={!!saving.activeOrders} />
            <OtherUiSection open={openSection === 'other'} onToggle={() => toggle('other')} data={otherUI} onChange={(k, v) => setOtherUI(p => ({ ...p, [k]: v }))} onSave={() => handleSave('other', { header: { logout: otherUI.headerLogout }, buggy: { car: otherUI.buggycar, navigation: otherUI.buggyNav }, notification: { bell: otherUI.notifBell } }, resortUiService.patchGuestUi)} saving={!!saving.other} />

            {config && (
                <div className={`rounded-2xl shadow border px-5 py-4 flex items-center gap-3 ${config.is_active ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-gray-200'}`}>
                    <ToggleLeft size={18} className={config.is_active ? 'text-emerald-600' : 'text-gray-400'} />
                    <div className="flex-1"><span className="text-sm font-semibold text-gray-700">{t('admin_guest_status') || 'Guest status'}:&nbsp;<span className={config.is_active ? 'text-emerald-600' : 'text-gray-400'}>{config.is_active ? `● ${t('admin_resort_active') || 'Active — guests are seeing this resort'}` : `○ ${t('admin_resort_inactive') || 'Inactive — select this resort to activate'}`}</span></span></div>
                </div>
            )}
        </>
    );
};
