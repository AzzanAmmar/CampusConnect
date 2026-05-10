import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { getAllUsers, updateUserRole, deleteUser, updateProfile, deleteProfile, getNotifications, dismissNotification } from '../controllers/userController.js';

const router = express.Router();

router.use(protect);

// Profile endpoints (available to any logged-in user)
router.put('/profile', updateProfile);
router.delete('/profile', deleteProfile);

router.get('/me/notifications', getNotifications);
router.post('/me/notifications/dismiss', dismissNotification);

// Admin-only endpoints
router.use(allowRoles('admin'));
router.get('/', getAllUsers);
router.put('/:id/role', updateUserRole);
router.delete('/:id', deleteUser);

export default router;
