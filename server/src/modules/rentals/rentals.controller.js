import * as rentalsService from './rentals.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const listRentals = async (req, res, next) => {
  try {
    const filters = {};
    if (req.user && req.user.role === 'CUSTOMER') {
      filters.customerId = req.user.id;
    } else if (req.query.customerId) {
      filters.customerId = req.query.customerId;
    }
    
    if (req.query.status) {
      filters.status = req.query.status;
    }

    const rentals = await rentalsService.listRentals(filters);
    return sendSuccess(res, 200, 'Rental orders fetched successfully', rentals);
  } catch (error) {
    next(error);
  }
};

export const getRentalById = async (req, res, next) => {
  try {
    const rental = await rentalsService.getRentalById(req.params.id);
    return sendSuccess(res, 200, 'Rental order details fetched successfully', rental);
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const updated = await rentalsService.updateOrderStatus(
      req.params.id,
      req.body.status,
      req.user.id
    );
    return sendSuccess(res, 200, 'Rental order status updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

export const cancelOrder = async (req, res, next) => {
  try {
    const cancelled = await rentalsService.cancelOrder(req.params.id, req.user.id);
    return sendSuccess(res, 200, 'Rental order cancelled successfully', cancelled);
  } catch (error) {
    next(error);
  }
};
