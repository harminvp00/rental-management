

import * as rentalPeriodsService from './rentalPeriods.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const toRentalPeriodDTO = (period) => {
  if (!period) return null;
  return {
    id: period.id,
    code: period.code,
    name: period.name,
    durationHours: Number(period.durationHours),
    isActive: period.isActive
  };
};

export const getRentalPeriodsList = async (req, res, next) => {
  try {
    const periods = await rentalPeriodsService.getRentalPeriodsList();
    const mapped = periods.map(toRentalPeriodDTO);
    return sendSuccess(res, 200, 'Rental periods retrieved successfully', mapped);
  } catch (error) {
    return next(error);
  }
};
