import express from 'express';
import { notificationController } from '../controllers/notificationController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// SSE stream — auth is handled inside the handler via ?token= query param
// because EventSource does not support custom request headers.
router.get('/stream', notificationController.streamNotifications);

// All other notification routes require standard Bearer token auth
router.use(authMiddleware);

router.get('/', notificationController.getMyNotifications);
router.get('/unread-count', notificationController.getUnreadCount);
router.patch('/read-all', notificationController.markAllRead);
router.patch('/:id/read', notificationController.markRead);

export default router;
