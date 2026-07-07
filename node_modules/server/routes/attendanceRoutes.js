import express from 'express';
import { attendanceController } from '../controllers/attendanceController.js';
import { authMiddleware, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/check-in', attendanceController.checkIn);
router.post('/check-out', attendanceController.checkOut);
router.get('/today', attendanceController.getTodayAttendance);
router.get('/my', attendanceController.getAttendance);
router.get('/team', requireAdmin, attendanceController.getTeamAttendance);
router.get('/monthly', requireAdmin, attendanceController.getMonthlyAttendance);
router.get('/working-hours', requireAdmin, attendanceController.getWorkingHours);

export default router;
