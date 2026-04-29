import { useState, useEffect, useCallback } from 'react';
import { ResortUiConfigRow } from '../../../../../types';
import { resortUiService } from '../services/resortUiService';
import { useToast } from '../../../../../hooks/useToast';
import { BrandingDraft, ThemeDraft, HeroDraft, OtherUiDraft } from '../types';
import { NAV_KEYS, SERVICE_KEYS, ORDER_KEYS } from '../constants';

export const useResortUi = () => {
    const toast = useToast();
    const [configs, setConfigs] = useState<ResortUiConfigRow[]>([]);
    const [selectedId, setSelectedId] = useState<string>('');
    const [config, setConfig] = useState<ResortUiConfigRow | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [openSection, setOpenSection] = useState<string>('branding');
    const [activating, setActivating] = useState(false);

    const [branding, setBranding] = useState<BrandingDraft>({ resort_name: '', resort_full_name: '', location_name: '', logo_url: '', favicon_url: '', app_id: '', app_name: '', coordinates: { lat: 0, lng: 0 } });
    const [theme, setTheme] = useState<ThemeDraft>({ primary: 'emerald', secondary: 'amber', accent: 'stone' });
    const [hero, setHero] = useState<HeroDraft>({ primaryImageUrl: '', overlayImageUrl: '', overlayScrimClass: 'bg-black/35', fallbackImageUrls: [] });
    const [nav, setNav] = useState<Record<string, any>>({});
    const [serviceMenu, setServiceMenu] = useState<Record<string, any>>({});
    const [activeOrders, setActiveOrders] = useState<Record<string, any>>({});
    const [otherUI, setOtherUI] = useState<OtherUiDraft>({ headerLogout: {}, buggycar: {}, buggyNav: {}, notifBell: {} });
    
    const [saving, setSaving] = useState<Record<string, boolean>>({});
    const setSavingKey = (k: string, v: boolean) => setSaving(p => ({ ...p, [k]: v }));

    const loadConfigs = useCallback(async () => {
        setIsLoading(true);
        try {
            const list = await resortUiService.getAll();
            setConfigs(list);
            if (list.length > 0) {
                const active = list.find(c => c.is_active) || list[0];
                setSelectedId(active.resort_id);
            }
        } catch (e: any) { toast.error('Failed to load configs.'); }
        finally { setIsLoading(false); }
    }, []);

    useEffect(() => { loadConfigs(); }, [loadConfigs]);

    const populate = useCallback((cfg: ResortUiConfigRow) => {
        setConfig(cfg);
        setBranding({ resort_name: cfg.resort_name, resort_full_name: cfg.resort_full_name, location_name: cfg.location_name, logo_url: cfg.logo_url || '', favicon_url: cfg.favicon_url || '', app_id: cfg.app_id || '', app_name: cfg.app_name || '', coordinates: cfg.coordinates || { lat: 0, lng: 0 } });
        setTheme(cfg.theme || { primary: 'emerald', secondary: 'amber', accent: 'stone' });
        const g = cfg.guest_ui || {};
        setHero({ primaryImageUrl: g.home?.hero?.primaryImageUrl || '', overlayImageUrl: g.home?.hero?.overlayImageUrl || '', overlayScrimClass: g.home?.hero?.overlayScrimClass || 'bg-black/35', fallbackImageUrls: g.home?.hero?.fallbackImageUrls || [] });
        const nD: any = {}; for (const k of NAV_KEYS) nD[k] = g.nav?.[k] || {}; setNav(nD);
        const sD: any = {}; for (const k of SERVICE_KEYS) sD[k] = cfg.service_menu?.items?.[k] || {}; setServiceMenu(sD);
        const aD: any = {}; for (const k of ORDER_KEYS) aD[k] = g.activeOrders?.[k] || {}; setActiveOrders(aD);
        setOtherUI({ headerLogout: g.header?.logout || {}, buggycar: g.buggy?.car || {}, buggyNav: g.buggy?.navigation || {}, notifBell: g.notification?.bell || {} });
    }, []);

    useEffect(() => {
        if (!selectedId) return;
        const found = configs.find(c => c.resort_id === selectedId);
        if (found) populate(found);
    }, [selectedId, configs, populate]);

    const handleSelectResort = async (id: string) => {
        if (id === selectedId) return;
        if (!window.confirm('Activate this resort?')) return;
        setActivating(true);
        try { await resortUiService.activate(id); await loadConfigs(); setSelectedId(id); toast.success('Resort activated!'); }
        catch (e: any) { toast.error('Failed to activate resort.'); }
        finally { setActivating(false); }
    };

    const handleSave = async (section: string, data: any, patchFn: (id: string, d: any) => Promise<any>) => {
        if (!config) return;
        setSavingKey(section, true);
        try { const updated = await patchFn(config.resort_id, data); populate(updated); toast.success('Saved successfully!'); }
        catch (e: any) { toast.error('Failed to save.'); }
        finally { setSavingKey(section, false); }
    };

    return {
        configs, setConfigs, selectedId, setSelectedId, config, isLoading, openSection, setOpenSection, activating,
        branding, setBranding, theme, setTheme, hero, setHero, nav, setNav, serviceMenu, setServiceMenu,
        activeOrders, setActiveOrders, otherUI, setOtherUI, saving, setSavingKey,
        loadConfigs, populate, handleSelectResort, handleSave
    };
};
