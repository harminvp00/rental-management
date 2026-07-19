import * as paymentsService from './payments.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const listPayments = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.rentalOrderId) {
      filters.rentalOrderId = req.query.rentalOrderId;
    }
    if (req.query.status) {
      filters.status = req.query.status;
    }

    const payments = await paymentsService.listPayments(filters);
    return sendSuccess(res, 200, 'Payments list fetched successfully', payments);
  } catch (error) {
    next(error);
  }
};

export const listSecurityDeposits = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.rentalOrderId) {
      filters.rentalOrderId = req.query.rentalOrderId;
    }
    if (req.query.status) {
      filters.status = req.query.status;
    }

    const deposits = await paymentsService.listSecurityDeposits(filters);
    return sendSuccess(res, 200, 'Security deposits list fetched successfully', deposits);
  } catch (error) {
    next(error);
  }
};
