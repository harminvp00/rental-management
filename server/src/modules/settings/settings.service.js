import * as settingsRepo from './settings.repository.js';

import { prisma } from '../../config/database.js';

export const listSettings = async () => {
  let settings = await settingsRepo.findMany();
  if (settings.length === 0) {
    const defaults = [
      { key: 'temporary_hold_duration_minutes', value: '15', module: 'SYSTEM', description: 'Temporary Hold Reservation Duration (Minutes)' },
      { key: 'return_grace_period_hours', value: '2', module: 'SYSTEM', description: 'Return Grace Period (Hours)' },
      { key: 'default_hourly_late_penalty_rate', value: '150', module: 'SYSTEM', description: 'Default Hourly Late Penalty Rate (₹)' }
    ];
    for (const item of defaults) {
      await prisma.setting.create({ data: item });
    }
    settings = await settingsRepo.findMany();
  }
  return settings;
};

export const updateSetting = async (key, value, userId) => {
  return await settingsRepo.update(key, value, userId);
};

export const getSettingValue = async (key, defaultValue = null) => {
  const setting = await settingsRepo.findByKey(key);
  if (!setting || setting.value === null) {
    return defaultValue;
  }
  return setting.value;
};
