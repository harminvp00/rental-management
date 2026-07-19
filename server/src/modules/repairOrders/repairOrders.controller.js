import * as repairOrdersService from './repairOrders.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const listRepairOrders = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.status) {
      filters.status = req.query.status;
    }

    const orders = await repairOrdersService.listRepairOrders(filters);
    return sendSuccess(res, 200, 'Repair orders fetched successfully', orders);
  } catch (error) {
    next(error);
  }
};

export const getRepairOrderById = async (req, res, next) => {
  try {
    const order = await repairOrdersService.getRepairOrderById(req.params.id);
    return sendSuccess(res, 200, 'Repair order details fetched successfully', order);
  } catch (error) {
    next(error);
  }
};

export const createRepairOrder = async (req, res, next) => {
  try {
    const order = await repairOrdersService.createRepairOrder(req.body, req.user.id);
    return sendSuccess(res, 201, 'Repair order created successfully', order);
  } catch (error) {
    next(error);
  }
};

export const updateRepairStatus = async (req, res, next) => {
  try {
    const { status, notes, cost } = req.body;
    const updated = await repairOrdersService.updateRepairStatus(
      req.params.id,
      status,
      notes,
      cost,
      req.user.id
    );
    return sendSuccess(res, 200, 'Repair order status updated successfully', updated);
  } catch (error) {
    next(error);
  }
};
