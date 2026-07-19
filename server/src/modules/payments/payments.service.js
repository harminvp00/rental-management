import * as paymentsRepo from './payments.repository.js';

export const listPayments = async (filters = {}) => {
  return await paymentsRepo.findManyPayments(filters);
};

export const listSecurityDeposits = async (filters = {}) => {
  return await paymentsRepo.findManySecurityDeposits(filters);
};
