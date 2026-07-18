import * as addressRepo from './addresses.repository.js';
import { toAddressDTO } from './addresses.mapper.js';
import { NotFoundError } from '../../common/errors/AppError.js';

export const getUserAddresses = async (userId) => {
  const addresses = await addressRepo.findByUserId(userId);
  return addresses.map(toAddressDTO);
};

export const createAddress = async (userId, data) => {
  const newAddress = await addressRepo.createAddress(userId, data);
  return toAddressDTO(newAddress);
};

export const updateAddress = async (id, userId, data) => {
  const existing = await addressRepo.findByIdAndUserId(id, userId);
  if (!existing) {
    throw new NotFoundError('Address not found');
  }

  const updated = await addressRepo.updateAddress(id, userId, data);
  return toAddressDTO(updated);
};

export const deleteAddress = async (id, userId) => {
  const existing = await addressRepo.findByIdAndUserId(id, userId);
  if (!existing) {
    throw new NotFoundError('Address not found');
  }

  await addressRepo.softDeleteAddress(id, userId);
  return { message: 'Address deleted successfully' };
};
