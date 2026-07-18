import * as rentalPeriodsRepo from './rentalPeriods.repository.js';

export const getRentalPeriodsList = async () => {
  return await rentalPeriodsRepo.findManyActive();
};
