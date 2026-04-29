import { Router } from 'express';
import chatbotConfigRoutes from './chatbotConfigRoutes';
import knowledgeRoutes from './knowledgeRoutes';
import chatbotTestRoutes from './chatbotTestRoutes';
import chatbotGuestRoutes from './chatbotGuestRoutes';
import embeddingRoutes from './embeddingRoutes';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import locationRoutes from './locationRoutes';
import menuItemRoutes from './menuItemRoutes';
import promotionRoutes from './promotionRoutes';
import knowledgeItemRoutes from './knowledgeItemRoutes';
import resortEventRoutes from './resortEventRoutes';
import rideRequestRoutes from './rideRequestRoutes';
import serviceRequestRoutes from './serviceRequestRoutes';
import chatMessageRoutes from './chatMessageRoutes';
import roomTypeRoutes from './roomTypeRoutes';
import roomRoutes from './roomRoutes';
import notificationRoutes from './notificationRoutes';
import hotelReviewRoutes from './hotelReviewRoutes';
import driverScheduleRoutes from './driverScheduleRoutes';
import driverRoutes from './driverRoutes';
import locationMatchRoutes from './locationMatchRoutes';
import vehicleRoutes from './vehicleRoutes';
import resortUiConfigRoutes from './resortUiConfigRoutes';
import rideLockRoutes from './rideLockRoutes';
import reportRoutes from './reportRoutes';
import sseRoutes from './sseRoutes.js';
import { authMiddleware } from '../_middleware/authMiddleware.js';

const router = Router();

// === Public routes (no auth) ===
// Login/superadmin verify — must be reachable before user has credentials
router.use('/auth', authRoutes);
// Guest-facing UI config & chatbot — loaded on login screens before auth
router.use('/resort-ui-config', resortUiConfigRoutes);
router.use('/chatbot/guest', chatbotGuestRoutes);
// Locations list — read-only, shown on guest login page
router.use('/locations', locationRoutes);
// SSE real-time events — before auth wall because EventSource can't send custom headers
router.use('/events', sseRoutes);

// === Auth wall: everything below requires x-user-id + x-user-role headers ===
router.use(authMiddleware);

router.use('/users', userRoutes);
router.use('/menu-items', menuItemRoutes);
router.use('/promotions', promotionRoutes);
router.use('/knowledge-items', knowledgeItemRoutes);
router.use('/resort-events', resortEventRoutes);
router.use('/ride-requests', rideRequestRoutes);
router.use('/service-requests', serviceRequestRoutes);
router.use('/chat-messages', chatMessageRoutes);
router.use('/room-types', roomTypeRoutes);
router.use('/rooms', roomRoutes);
router.use('/notifications', notificationRoutes);
router.use('/hotel-reviews', hotelReviewRoutes);
router.use('/driver-schedules', driverScheduleRoutes);
router.use('/drivers', driverRoutes);
router.use('/vehicles', vehicleRoutes);
router.use('/locations/match', locationMatchRoutes); // Conversational AI location matching
router.use('/rides', rideLockRoutes); // Atomic ride assignment and locking
router.use('/reports', reportRoutes); // Fleet control charts & stats
router.use('/chatbot/config', chatbotConfigRoutes);
router.use('/chatbot/test', chatbotTestRoutes);
router.use('/chatbot/embeddings', embeddingRoutes);
router.use('/knowledge', knowledgeRoutes);

export default router;

