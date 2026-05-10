import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { getVenueUtilization, getPeakTimes } from '../controllers/reportController.js';

const router = express.Router();

router.use(protect);
router.use(allowRoles('admin'));

router.get('/venue-utilization', getVenueUtilization);
router.get('/peak-times', getPeakTimes);

export default router;
