import express from 'express';
import { dashboardController } from '../controllers/dashboardController.js';
import { authMiddleware, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/admin', requireAdmin, dashboardController.getAdminDashboard);
router.get('/employee', dashboardController.getEmployeeDashboard);

export default router;
