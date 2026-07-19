import * as pickupsService from './pickups.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const listPickups = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.status) {
      filters.status = req.query.status;
    }
    if (req.query.assignedEmployeeId) {
      filters.assignedEmployeeId = req.query.assignedEmployeeId;
    }

    const tasks = await pickupsService.listPickups(filters);
    return sendSuccess(res, 200, 'Pickup tasks fetched successfully', tasks);
  } catch (error) {
    next(error);
  }
};

export const getPickupById = async (req, res, next) => {
  try {
    const task = await pickupsService.getPickupById(req.params.id);
    return sendSuccess(res, 200, 'Pickup task details fetched successfully', task);
  } catch (error) {
    next(error);
  }
};

export const assignPickup = async (req, res, next) => {
  try {
    const updated = await pickupsService.assignPickup(
      req.params.id,
      req.body.assignedEmployeeId,
      req.user.id
    );
    return sendSuccess(res, 200, 'Pickup task assigned successfully', updated);
  } catch (error) {
    next(error);
  }
};

export const completePickup = async (req, res, next) => {
  try {
    const completed = await pickupsService.completePickup(
      req.params.id,
      req.body.notes,
      req.user.id
    );
    return sendSuccess(res, 200, 'Pickup task completed successfully', completed);
  } catch (error) {
    next(error);
  }
};
