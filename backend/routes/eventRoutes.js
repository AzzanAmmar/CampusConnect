import express from 'express';
import { getAvailableEvents, rsvpEvent, getAttendeeList, getEventHistory, getMyTickets } from '../controllers/eventController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getAvailableEvents);
router.get('/history', getEventHistory);
router.get('/my-tickets', getMyTickets);
router.get('/:id/attendees', getAttendeeList);
router.post('/:id/rsvp', rsvpEvent);

export default router;
