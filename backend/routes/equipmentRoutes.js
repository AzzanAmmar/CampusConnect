import express from 'express';
import { createEquipmentRequest, getAllEquipmentRequests, updateEquipmentStatus } from '../controllers/equipmentController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

// The user must be logged in (protected) to request equipment
router.post('/', protect, createEquipmentRequest);

// Admin-only: view all equipment requests and approve/reject
router.get('/', protect, allowRoles('admin'), getAllEquipmentRequests);
router.put('/:id/status', protect, allowRoles('admin'), updateEquipmentStatus);

export default router;
