import * as dashboardService from './dashboard.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const getMetrics = async (req, res, next) => {
  try {
    const metrics = await dashboardService.getAggregatedMetrics();
    return sendSuccess(res, 200, 'Dashboard metrics fetched successfully', metrics);
  } catch (error) {
    next(error);
  }
};
