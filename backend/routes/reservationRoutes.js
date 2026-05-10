import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { createReservation, getMyBookings, cancelReservation, getVenueReservations, approveReservation, rejectReservation, getAllReservations, updateReservation } from '../controllers/reservationController.js';

const router = express.Router();

router.post('/', protect, createReservation);
router.get('/my-bookings', protect, getMyBookings);
router.get('/venue/:venueId', protect, getVenueReservations);
router.put('/:id/cancel', protect, cancelReservation);
router.put('/:id/update', protect, updateReservation);

// Admin only routes
router.get('/', protect, allowRoles('admin'), getAllReservations);
router.put('/:id/approve', protect, allowRoles('admin'), approveReservation);
router.put('/:id/reject', protect, allowRoles('admin'), rejectReservation);

export default router;
