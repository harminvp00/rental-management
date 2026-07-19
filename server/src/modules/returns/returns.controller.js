import * as returnsService from './returns.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const listReturns = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.status) {
      filters.status = req.query.status;
    }
    if (req.query.assignedEmployeeId) {
      filters.assignedEmployeeId = req.query.assignedEmployeeId;
    }

    const tasks = await returnsService.listReturns(filters);
    return sendSuccess(res, 200, 'Return tasks fetched successfully', tasks);
  } catch (error) {
    next(error);
  }
};

export const getReturnById = async (req, res, next) => {
  try {
    const task = await returnsService.getReturnById(req.params.id);
    return sendSuccess(res, 200, 'Return task details fetched successfully', task);
  } catch (error) {
    next(error);
  }
};

export const assignReturn = async (req, res, next) => {
  try {
    const updated = await returnsService.assignReturn(
      req.params.id,
      req.body.assignedEmployeeId,
      req.user.id
    );
    return sendSuccess(res, 200, 'Return task assigned successfully', updated);
  } catch (error) {
    next(error);
  }
};

export const completeReturn = async (req, res, next) => {
  try {
    const completed = await returnsService.completeReturn(
      req.params.id,
      req.body.notes,
      req.user.id
    );
    return sendSuccess(res, 200, 'Return task completed successfully', completed);
  } catch (error) {
    next(error);
  }
};
