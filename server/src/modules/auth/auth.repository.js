import { prisma } from '../../config/database.js';

export const findUserByEmail = async (email) => {
  return await prisma.user.findFirst({
    where: {
      email: {
        equals: email,
        mode: 'insensitive'
      },
      isDeleted: false
    }
  });
};

export const findUserById = async (id) => {
  return await prisma.user.findUnique({
    where: { id }
  });
};

export const createUser = async (userData) => {
  return await prisma.user.create({
    data: {
      fullName: userData.fullName,
      email: userData.email.toLowerCase(),
      passwordHash: userData.passwordHash,
      phone: userData.phone || null,
      role: userData.role || 'CUSTOMER',
      isActive: true
    }
  });
};

export const updateLastLogin = async (userId) => {
  return await prisma.user.update({
    where: { id: userId },
    data: { lastLoginAt: new Date() }
  });
};
