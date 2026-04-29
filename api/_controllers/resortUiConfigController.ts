import { Request, Response } from 'express';
import { resortUiConfigModel } from '../_models/resortUiConfigModel.js';
import { getUserFriendlyError } from '../_utils/errorUtils.js';

export const resortUiConfigController = {

  /** GET /resort-ui-config — Lấy tất cả config (admin) */
  async getAll(req: Request, res: Response) {
    try {
      const configs = await resortUiConfigModel.getAll();
      res.json(configs);
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error, 'resort_ui_config') });
    }
  },

  /** GET /resort-ui-config/active — Config đang active (guest frontend dùng) */
  async getActive(req: Request, res: Response) {
    try {
      const config = await resortUiConfigModel.getActive();
      if (!config) return res.status(404).json({ error: 'No active resort UI config found' });
      res.json(config);
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error, 'resort_ui_config') });
    }
  },

  /** GET /resort-ui-config/:resortId */
  async getByResortId(req: Request, res: Response) {
    try {
      const config = await resortUiConfigModel.getByResortId(req.params.resortId);
      if (!config) return res.status(404).json({ error: 'Resort UI config not found' });
      res.json(config);
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error, 'resort_ui_config') });
    }
  },

  /** POST /resort-ui-config */
  async create(req: Request, res: Response) {
    try {
      if (!req.body.resort_id)   return res.status(400).json({ error: 'resort_id is required' });
      if (!req.body.resort_name) return res.status(400).json({ error: 'resort_name is required' });
      const config = await resortUiConfigModel.create(req.body);
      res.status(201).json(config);
    } catch (error: any) {
      res.status(400).json({ error: getUserFriendlyError(error, 'resort_ui_config', 'create') });
    }
  },

  /** PUT /resort-ui-config/:resortId — Cập nhật toàn bộ config */
  async update(req: Request, res: Response) {
    try {
      const config = await resortUiConfigModel.update(req.params.resortId, req.body);
      if (!config) return res.status(404).json({ error: 'Resort UI config not found' });
      res.json(config);
    } catch (error: any) {
      res.status(400).json({ error: getUserFriendlyError(error, 'resort_ui_config', 'update') });
    }
  },

  /** PATCH /resort-ui-config/:resortId/guest-ui — Cập nhật một phần guest_ui */
  async patchGuestUi(req: Request, res: Response) {
    try {
      const config = await resortUiConfigModel.patchGuestUi(req.params.resortId, req.body);
      if (!config) return res.status(404).json({ error: 'Resort UI config not found' });
      res.json(config);
    } catch (error: any) {
      res.status(400).json({ error: getUserFriendlyError(error, 'resort_ui_config', 'update') });
    }
  },

  /** PATCH /resort-ui-config/:resortId/service-menu — Cập nhật một phần service_menu */
  async patchServiceMenu(req: Request, res: Response) {
    try {
      const config = await resortUiConfigModel.patchServiceMenu(req.params.resortId, req.body);
      if (!config) return res.status(404).json({ error: 'Resort UI config not found' });
      res.json(config);
    } catch (error: any) {
      res.status(400).json({ error: getUserFriendlyError(error, 'resort_ui_config', 'update') });
    }
  },

  /** POST /resort-ui-config/:resortId/activate — Kích hoạt resort này, tắt tất cả resort khác */
  async activate(req: Request, res: Response) {
    try {
      const config = await resortUiConfigModel.activate(req.params.resortId);
      if (!config) return res.status(404).json({ error: 'Resort UI config not found' });
      res.json(config);
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error, 'resort_ui_config') });
    }
  },

  /** DELETE /resort-ui-config/:resortId */
  async delete(req: Request, res: Response) {
    try {
      const deleted = await resortUiConfigModel.delete(req.params.resortId);
      if (!deleted) return res.status(404).json({ error: 'Resort UI config not found' });
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error, 'resort_ui_config', 'delete') });
    }
  },
};
