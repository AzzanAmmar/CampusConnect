import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { getDashboardStats } from '../controllers/adminController.js';

const router = express.Router();

router.use(protect);
router.use(allowRoles('admin'));

router.get('/stats', getDashboardStats);

export default router;
