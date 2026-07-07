import express from 'express';
import { salaryController } from '../controllers/salaryController.js';
import { authMiddleware, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/my', salaryController.getMySalary);
router.get('/history', salaryController.getMySalaryHistory);
router.get('/slip/:id', salaryController.getSalarySlip);
router.get('/team', requireAdmin, salaryController.getTeamSalary);
router.post('/', requireAdmin, salaryController.saveManualSalary);
router.put('/assign/:employeeId', requireAdmin, salaryController.assignSalary);
router.post('/generate', requireAdmin, salaryController.generateSalary);
router.put('/process', requireAdmin, salaryController.processSalary);
router.delete('/:id', requireAdmin, salaryController.deleteSalary);

export default router;
