import { Router } from 'express';
import * as rentalPeriodsController from './rentalPeriods.controller.js';

const router = Router();

router.get('/', rentalPeriodsController.getRentalPeriodsList);

export default router;
