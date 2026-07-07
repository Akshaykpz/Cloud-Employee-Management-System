import express from 'express';
import { profileController } from '../controllers/profileController.js';
import { authMiddleware, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', profileController.getProfile);
router.put('/', profileController.updateProfile);
router.get('/employee/:employeeId', requireAdmin, profileController.getEmployeeProfile);
router.put('/employee/:employeeId', requireAdmin, profileController.updateEmployeeProfile);

export default router;
