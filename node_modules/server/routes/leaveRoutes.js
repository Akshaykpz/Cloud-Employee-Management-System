import express from 'express';
import { leaveController } from '../controllers/leaveController.js';
import { authMiddleware, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/apply', leaveController.applyLeave);
router.get('/my', leaveController.getMyLeaves);
router.get('/all', requireAdmin, leaveController.getAllLeaves);
router.get('/pending', requireAdmin, leaveController.getPendingLeaves);
router.put('/approve', requireAdmin, leaveController.approveLeave);
router.put('/reject', requireAdmin, leaveController.rejectLeave);
router.patch('/:id/approve', requireAdmin, leaveController.approveLeave);
router.patch('/:id/reject', requireAdmin, leaveController.rejectLeave);

export default router;
