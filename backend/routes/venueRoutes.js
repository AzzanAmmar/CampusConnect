import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { createVenue, getVenues, updateVenue, deleteVenue, toggleVenueActive } from '../controllers/venueController.js';

const router = express.Router();

router.get('/', getVenues);
// Only admin can create venues as per user story
router.post('/', protect, allowRoles('admin'), createVenue);
router.put('/:id', protect, allowRoles('admin'), updateVenue);
router.put('/:id/toggle-active', protect, allowRoles('admin'), toggleVenueActive);
router.delete('/:id', protect, allowRoles('admin'), deleteVenue);

export default router;
