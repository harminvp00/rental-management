import { prisma } from '../../config/database.js';

export const findById = async (id) => {
  return await prisma.user.findUnique({
    where: { id }
  });
};

export const updateProfile = async (id, profileData) => {
  return await prisma.user.update({
    where: { id },
    data: {
      fullName: profileData.fullName,
      phone: profileData.phone
    }
  });
};

export const updatePassword = async (id, newPasswordHash) => {
  return await prisma.user.update({
    where: { id },
    data: { passwordHash: newPasswordHash }
  });
};

export const findCustomers = async () => {
  return await prisma.user.findMany({
    where: { role: 'CUSTOMER', isActive: true, isDeleted: false },
    select: { id: true, fullName: true, email: true }
  });
};
