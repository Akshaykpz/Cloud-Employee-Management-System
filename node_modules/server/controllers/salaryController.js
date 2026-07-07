import Employee from '../models/Employee.js';
import Salary from '../models/Salary.js';
import { ensureEmployeeForUser } from '../services/employeeService.js';
import { createNotification } from '../services/notificationService.js';
import { calculateSalary, upsertSalary } from '../services/salaryService.js';
import { formatMonth } from '../utils/dateUtils.js';
import { parseNumber } from '../utils/validators.js';

const salaryFields = [
  'basicSalary',
  'hra',
  'da',
  'bonus',
  'incentives',
  'pf',
  'esi',
  'otherAllowances',
  'professionalTax'
];

const normalizeComponents = (body = {}) => salaryFields.reduce((acc, field) => {
  acc[field] = parseNumber(body[field], 0);
  return acc;
}, {});

const buildManualSalaryPayload = (body = {}, employee, adminId) => {
  const basicSalary = parseNumber(body.basicSalary, 0);
  const bonus = parseNumber(body.bonus, 0);
  const deduction = parseNumber(body.deduction, 0);
  const netSalary = Math.max(basicSalary + bonus - deduction, 0);
  const status = body.status === 'Paid' ? 'Paid' : 'Pending';

  return {
    userId: employee.userId,
    employeeId: employee._id,
    month: body.month,
    basicPay: basicSalary,
    allowances: bonus,
    components: {
      basicSalary,
      bonus
    },
    grossSalary: basicSalary + bonus,
    monthlySalary: basicSalary,
    yearlySalary: basicSalary * 12,
    deductions: deduction,
    deductionBreakdown: {
      professionalTax: deduction
    },
    netSalary,
    paymentDate: body.paymentDate || null,
    remarks: body.remarks || '',
    generatedBy: adminId,
    generatedAt: new Date(),
    status
  };
};

export const salaryController = {
  getMySalary: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const month = req.query.month || formatMonth();
      const existing = await Salary.findOne({ employeeId: employee._id, month });

      if (existing) {
        return res.json(existing);
      }

      const preview = await calculateSalary(employee, month);
      return res.json({ ...preview, status: 'Draft', isGenerated: false });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch salary', error: error.message });
    }
  },

  getMySalaryHistory: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const salary = await Salary.find({ employeeId: employee._id }).sort({ month: -1 });
      res.json(salary);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch salary history', error: error.message });
    }
  },

  getTeamSalary: async (req, res) => {
    try {
      const filters = {};
      if (req.query.month) filters.month = req.query.month;
      if (req.query.employeeId) filters.employeeId = req.query.employeeId;

      const salary = await Salary.find(filters)
        .populate('userId', 'name email')
        .populate('employeeId', 'name employeeCode department designation salaryComponents')
        .sort({ month: -1, createdAt: -1 });

      res.json(salary);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch salary records', error: error.message });
    }
  },

  saveManualSalary: async (req, res) => {
    try {
      const employee = await Employee.findById(req.body.employeeId);
      if (!employee || employee.status === 'Deleted') {
        return res.status(404).json({ message: 'Employee not found' });
      }

      if (!employee.userId) {
        return res.status(400).json({ message: 'Employee account is not linked to a user' });
      }

      if (!req.body.month) {
        return res.status(400).json({ message: 'Salary month is required' });
      }

      const payload = buildManualSalaryPayload(req.body, employee, req.user._id);
      const salary = await Salary.findOneAndUpdate(
        { employeeId: employee._id, month: req.body.month },
        payload,
        { upsert: true, new: true, runValidators: true }
      )
        .populate('userId', 'name email')
        .populate('employeeId', 'name employeeCode department designation salaryComponents');

      await createNotification({
        userId: employee.userId,
        employeeId: employee._id,
        type: 'Salary Generated',
        title: 'Salary updated',
        message: `Your salary for ${salary.month} is ${salary.status}. Net salary: INR ${salary.netSalary}.`
      });

      res.json({ message: 'Salary saved successfully', salary });
    } catch (error) {
      res.status(500).json({ message: 'Failed to save salary', error: error.message });
    }
  },

  assignSalary: async (req, res) => {
    try {
      const employee = await Employee.findById(req.params.employeeId || req.body.employeeId);
      if (!employee || employee.status === 'Deleted') {
        return res.status(404).json({ message: 'Employee not found' });
      }

      employee.salaryComponents = normalizeComponents(req.body);
      await employee.save();

      res.json({ message: 'Salary components assigned successfully', employee });
    } catch (error) {
      res.status(500).json({ message: 'Failed to assign salary', error: error.message });
    }
  },

  generateSalary: async (req, res) => {
    try {
      const employee = await Employee.findById(req.body.employeeId);
      if (!employee || employee.status === 'Deleted') {
        return res.status(404).json({ message: 'Employee not found' });
      }

      const month = req.body.month || formatMonth();
      const salary = await upsertSalary({
        employee,
        month,
        generatedBy: req.user._id,
        status: req.body.status || 'Processed'
      });

      await createNotification({
        userId: employee.userId,
        employeeId: employee._id,
        type: 'Salary Generated',
        title: 'Salary generated',
        message: `Your salary slip for ${month} is ready. Net salary: INR ${salary.netSalary}.`
      });

      res.json({ message: 'Salary generated successfully', salary });
    } catch (error) {
      res.status(500).json({ message: 'Failed to generate salary', error: error.message });
    }
  },

  processSalary: async (req, res) => {
    try {
      const { salaryId } = req.body;
      const salary = await Salary.findByIdAndUpdate(
        salaryId,
        { status: 'Paid', paymentDate: req.body.paymentDate || new Date(), generatedBy: req.user._id, generatedAt: new Date() },
        { new: true }
      );

      if (!salary) {
        return res.status(404).json({ message: 'Salary record not found' });
      }

      res.json({ message: 'Salary marked as paid', salary });
    } catch (error) {
      res.status(500).json({ message: 'Failed to process salary', error: error.message });
    }
  },

  deleteSalary: async (req, res) => {
    try {
      const salary = await Salary.findByIdAndDelete(req.params.id);
      if (!salary) {
        return res.status(404).json({ message: 'Salary record not found' });
      }

      res.json({ message: 'Salary deleted successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to delete salary', error: error.message });
    }
  },

  getSalarySlip: async (req, res) => {
    try {
      const salary = await Salary.findById(req.params.id)
        .populate('employeeId', 'name employeeCode department designation bankDetails')
        .populate('userId', 'email');

      if (!salary) {
        return res.status(404).json({ message: 'Salary slip not found' });
      }

      const isOwner = String(salary.userId?._id || salary.userId) === String(req.user._id);
      if (req.user.role !== 'admin' && !isOwner) {
        return res.status(403).json({ message: 'You do not have access to this salary slip' });
      }

      res.json(salary);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch salary slip', error: error.message });
    }
  }
};
