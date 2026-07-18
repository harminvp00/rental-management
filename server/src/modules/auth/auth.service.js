
import * as authRepo from './auth.repository.js';
import { hashPassword, comparePassword, generateAccessToken, generateRefreshToken, verifyRefreshToken } from './auth.utils.js';
import { toUserResponseDTO } from './auth.mapper.js';
import { ConflictError, UnauthorizedError } from '../../common/errors/AppError.js';
import { AUTH_MESSAGES } from './auth.constants.js';

export const registerCustomer = async ({ fullName, email, password, phone }) => {
  const existingUser = await authRepo.findUserByEmail(email);
  if (existingUser) {
    throw new ConflictError(AUTH_MESSAGES.EMAIL_ALREADY_EXISTS);
  }

  const hashedPassword = await hashPassword(password);
  const newUser = await authRepo.createUser({
    fullName,
    email,
    passwordHash: hashedPassword,
    phone,
    role: 'CUSTOMER'
  });

  const payload = { id: newUser.id, role: newUser.role, email: newUser.email };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  return {
    user: toUserResponseDTO(newUser),
    accessToken,
    refreshToken
  };
};

export const loginUser = async ({ email, password }) => {
  const user = await authRepo.findUserByEmail(email);
  if (!user) {
    throw new UnauthorizedError(AUTH_MESSAGES.INVALID_CREDENTIALS);
  }

  if (!user.isActive || user.isDeleted) {
    throw new UnauthorizedError(AUTH_MESSAGES.ACCOUNT_DISABLED);
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new UnauthorizedError(AUTH_MESSAGES.INVALID_CREDENTIALS);
  }

  await authRepo.updateLastLogin(user.id);

  const payload = { id: user.id, role: user.role, email: user.email };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  return {
    user: toUserResponseDTO(user),
    accessToken,
    refreshToken
  };
};

export const refreshAccessToken = async (refreshToken) => {
  if (!refreshToken) {
    throw new UnauthorizedError('Refresh token missing');
  }

  const decoded = verifyRefreshToken(refreshToken);
  const user = await authRepo.findUserById(decoded.id);

  if (!user || user.isDeleted || !user.isActive) {
    throw new UnauthorizedError(AUTH_MESSAGES.ACCOUNT_DISABLED);
  }

  const payload = { id: user.id, role: user.role, email: user.email };
  const newAccessToken = generateAccessToken(payload);

  return {
    user: toUserResponseDTO(user),
    accessToken: newAccessToken
  };
};
