import * as userService from './users.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const getProfile = async (req, res, next) => {
  try {
    const profile = await userService.getUserProfile(req.user.id);
    return sendSuccess(res, 200, 'Profile retrieved successfully', profile);
  } catch (error) {
    return next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const updated = await userService.updateUserProfile(req.user.id, req.body);
    return sendSuccess(res, 200, 'Profile updated successfully', updated);
  } catch (error) {
    return next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const result = await userService.changeUserPassword(req.user.id, req.body);
    return sendSuccess(res, 200, result.message, null);
  } catch (error) {
    return next(error);
  }
};

export const getCustomersList = async (req, res, next) => {
  try {
    const customers = await userService.listActiveCustomers();
    return sendSuccess(res, 200, 'Customers list retrieved successfully', customers);
  } catch (error) {
    return next(error);
  }
};
