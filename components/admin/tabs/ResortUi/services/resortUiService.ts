import { 
    getAllResortUiConfigs, 
    updateResortUiConfig, 
    patchResortUiGuestUi, 
    patchResortUiServiceMenu, 
    activateResortUiConfig, 
    createResortUiConfig 
} from '../../../../../services/dataService';

export const resortUiService = {
    getAll: getAllResortUiConfigs,
    update: updateResortUiConfig,
    patchGuestUi: patchResortUiGuestUi,
    patchServiceMenu: patchResortUiServiceMenu,
    activate: activateResortUiConfig,
    create: createResortUiConfig
};
