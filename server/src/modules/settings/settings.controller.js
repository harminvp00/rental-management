import * as settingsService from './settings.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const listSettings = async (req, res, next) => {
  try {
    const settings = await settingsService.listSettings();
    return sendSuccess(res, 200, 'Settings retrieved successfully', settings);
  } catch (error) {
    next(error);
  }
};

export const updateSetting = async (req, res, next) => {
  try {
    const { key, value } = req.body;
    const updated = await settingsService.updateSetting(key, String(value), req.user.id);
    return sendSuccess(res, 200, 'Setting updated successfully', updated);
  } catch (error) {
    next(error);
  }
};
