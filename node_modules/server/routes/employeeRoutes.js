import express from 'express';
import { employeeController } from '../controllers/employeeController.js';
import { authMiddleware, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware, requireAdmin);

router.get('/filters', employeeController.getEmployeeFilters);
router.get('/', employeeController.getAllEmployees);
router.get('/:id', employeeController.getEmployee);
router.post('/', employeeController.createEmployee);
router.put('/:id', employeeController.updateEmployee);
router.patch('/:id/disable', employeeController.disableEmployee);
router.patch('/:id/enable', employeeController.enableEmployee);
router.patch('/:id/reset-password', employeeController.resetPassword);
router.delete('/:id', employeeController.deleteEmployee);

export default router;
