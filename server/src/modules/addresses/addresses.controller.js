import * as addressService from './addresses.service.js';
import { sendSuccess } from '../../common/utils/response.js';

export const getAddresses = async (req, res, next) => {
  try {
    const list = await addressService.getUserAddresses(req.user.id);
    return sendSuccess(res, 200, 'Addresses retrieved successfully', list);
  } catch (error) {
    return next(error);
  }
};

export const createAddress = async (req, res, next) => {
  try {
    const created = await addressService.createAddress(req.user.id, req.body);
    return sendSuccess(res, 201, 'Address created successfully', created);
  } catch (error) {
    return next(error);
  }
};

export const updateAddress = async (req, res, next) => {
  try {
    const updated = await addressService.updateAddress(req.params.id, req.user.id, req.body);
    return sendSuccess(res, 200, 'Address updated successfully', updated);
  } catch (error) {
    return next(error);
  }
};

export const deleteAddress = async (req, res, next) => {
  try {
    const result = await addressService.deleteAddress(req.params.id, req.user.id);
    return sendSuccess(res, 200, result.message, null);
  } catch (error) {
    return next(error);
  }
};
