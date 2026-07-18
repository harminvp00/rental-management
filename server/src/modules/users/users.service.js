import * as userRepo from './users.repository.js';
import { toUserProfileDTO } from './users.mapper.js';
import { NotFoundError, UnauthorizedError } from '../../common/errors/AppError.js';
import { hashPassword, comparePassword } from '../auth/auth.utils.js';

export const getUserProfile = async (userId) => {
  const user = await userRepo.findById(userId);
  if (!user || user.isDeleted) {
    throw new NotFoundError('User profile not found');
  }
  return toUserProfileDTO(user);
};

export const updateUserProfile = async (userId, { fullName, phone }) => {
  const user = await userRepo.findById(userId);
  if (!user || user.isDeleted) {
    throw new NotFoundError('User profile not found');
  }

  const updatedUser = await userRepo.updateProfile(userId, { fullName, phone });
  return toUserProfileDTO(updatedUser);
};

export const changeUserPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await userRepo.findById(userId);
  if (!user || user.isDeleted) {
    throw new NotFoundError('User profile not found');
  }

  const isValidPassword = await comparePassword(currentPassword, user.passwordHash);
  if (!isValidPassword) {
    throw new UnauthorizedError('Current password is incorrect');
  }

  const newHashedPassword = await hashPassword(newPassword);
  await userRepo.updatePassword(userId, newHashedPassword);
  return { message: 'Password updated successfully' };
};

export const listActiveCustomers = async () => {
  return await userRepo.findCustomers();
};
