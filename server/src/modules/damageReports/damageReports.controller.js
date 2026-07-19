import * as damageReportsService from './damageReports.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const listDamageReports = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.status) {
      filters.status = req.query.status;
    }
    if (req.query.severity) {
      filters.severity = req.query.severity;
    }

    const reports = await damageReportsService.listDamageReports(filters);
    return sendSuccess(res, 200, 'Damage reports fetched successfully', reports);
  } catch (error) {
    next(error);
  }
};

export const getDamageReportById = async (req, res, next) => {
  try {
    const report = await damageReportsService.getDamageReportById(req.params.id);
    return sendSuccess(res, 200, 'Damage report details fetched successfully', report);
  } catch (error) {
    next(error);
  }
};

export const createDamageReport = async (req, res, next) => {
  try {
    const report = await damageReportsService.createDamageReport(req.body, req.user.id);
    return sendSuccess(res, 201, 'Damage report logged successfully', report);
  } catch (error) {
    next(error);
  }
};
