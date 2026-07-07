import bcrypt from 'bcryptjs';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import { generateEmployeeCode, generateTemporaryPassword } from '../services/employeeService.js';
import { isEmail, normalizeEmail, parseNumber, pickDefined } from '../utils/validators.js';

const profileFields = [
  'name',
  'department',
  'designation',
  'phone',
  'mobile',
  'address',
  'aadhaar',
  'pan',
  'profilePhoto',
  'emergencyContact',
  'bankDetails'
];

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

const buildEmployeeQuery = (query) => {
  const filters = { status: { $ne: 'Deleted' } };

  if (query.status && query.status !== 'All') filters.status = query.status;
  if (query.department && query.department !== 'All') filters.department = query.department;
  if (query.designation && query.designation !== 'All') filters.designation = query.designation;

  if (query.search) {
    const search = new RegExp(query.search.trim(), 'i');
    filters.$or = [
      { name: search },
      { email: search },
      { department: search },
      { designation: search },
      { employeeCode: search },
      { mobile: search },
      { phone: search }
    ];
  }

  return filters;
};

const sanitizeEmployeePayload = (body) => {
  const payload = pickDefined(body, profileFields);
  if (body.role && ['admin', 'employee'].includes(body.role)) payload.role = body.role;
  if (body.status && ['Active', 'Disabled'].includes(body.status)) payload.status = body.status;
  if (body.email !== undefined) payload.email = normalizeEmail(body.email);

  if (body.salaryComponents) {
    payload.salaryComponents = salaryFields.reduce((acc, field) => {
      acc[field] = parseNumber(body.salaryComponents[field], 0);
      return acc;
    }, {});
  }

  return payload;
};

const syncUserFromEmployee = async (employee) => {
  if (!employee.userId) return null;

  return User.findByIdAndUpdate(
    employee.userId,
    {
      name: employee.name,
      email: employee.email,
      role: employee.role,
      status: employee.status === 'Disabled' ? 'Disabled' : 'Active',
      employeeId: employee._id
    },
    { new: true }
  );
};

export const employeeController = {
  getAllEmployees: async (req, res) => {
    try {
      const employees = await Employee.find(buildEmployeeQuery(req.query)).sort({ createdAt: -1 });
      res.json(employees);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch employees', error: error.message });
    }
  },

  getEmployee: async (req, res) => {
    try {
      const employee = await Employee.findById(req.params.id);
      if (!employee || employee.status === 'Deleted') {
        return res.status(404).json({ message: 'Employee not found' });
      }
      res.json(employee);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch employee', error: error.message });
    }
  },

  getEmployeeFilters: async (req, res) => {
    try {
      const [departments, designations] = await Promise.all([
        Employee.distinct('department', { status: { $ne: 'Deleted' } }),
        Employee.distinct('designation', { status: { $ne: 'Deleted' } })
      ]);

      res.json({
        departments: departments.filter(Boolean).sort(),
        designations: designations.filter(Boolean).sort(),
        statuses: ['Active', 'Disabled']
      });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch filters', error: error.message });
    }
  },

  createEmployee: async (req, res) => {
    try {
      const { name, password } = req.body;
      const email = normalizeEmail(req.body.email);
      const role = ['admin', 'employee'].includes(req.body.role) ? req.body.role : 'employee';

      if (!name?.trim() || !email) {
        return res.status(400).json({ message: 'Name and email are required' });
      }

      if (!isEmail(email)) {
        return res.status(400).json({ message: 'Enter a valid email address' });
      }

      const existingUser = await User.findOne({ email });
      const existingEmployee = await Employee.findOne({ email, status: { $ne: 'Deleted' } });
      if (existingUser || existingEmployee) {
        return res.status(409).json({ message: 'Employee with this email already exists' });
      }

      const temporaryPassword = password?.trim() || generateTemporaryPassword();
      const hashedPassword = await bcrypt.hash(temporaryPassword, 12);
      const user = await User.create({
        name: name.trim(),
        email,
        password: hashedPassword,
        role,
        forcePasswordReset: !password
      });

      const payload = sanitizeEmployeePayload(req.body);
      const employee = await Employee.create({
        ...payload,
        userId: user._id,
        employeeCode: req.body.employeeCode?.trim() || await generateEmployeeCode(),
        name: name.trim(),
        email,
        role,
        status: 'Active'
      });

      user.employeeId = employee._id;
      await user.save();

      res.status(201).json({
        employee,
        message: password ? 'Employee created successfully' : 'Employee created successfully. Share the temporary password securely.',
        temporaryPassword: password ? undefined : temporaryPassword
      });
    } catch (error) {
      res.status(500).json({ message: 'Failed to create employee', error: error.message });
    }
  },

  updateEmployee: async (req, res) => {
    try {
      const employee = await Employee.findById(req.params.id);
      if (!employee || employee.status === 'Deleted') {
        return res.status(404).json({ message: 'Employee not found' });
      }

      const payload = sanitizeEmployeePayload(req.body);
      if (payload.email && payload.email !== employee.email) {
        if (!isEmail(payload.email)) {
          return res.status(400).json({ message: 'Enter a valid email address' });
        }

        const [existingUser, existingEmployee] = await Promise.all([
          User.findOne({ email: payload.email, _id: { $ne: employee.userId } }),
          Employee.findOne({ email: payload.email, _id: { $ne: employee._id }, status: { $ne: 'Deleted' } })
        ]);

        if (existingUser || existingEmployee) {
          return res.status(409).json({ message: 'Another account already uses this email' });
        }
      }

      Object.assign(employee, payload);
      await employee.save();
      await syncUserFromEmployee(employee);

      res.json({ message: 'Employee updated successfully', employee });
    } catch (error) {
      res.status(500).json({ message: 'Failed to update employee', error: error.message });
    }
  },

  disableEmployee: async (req, res) => {
    try {
      const employee = await Employee.findById(req.params.id);
      if (!employee || employee.status === 'Deleted') {
        return res.status(404).json({ message: 'Employee not found' });
      }

      employee.status = 'Disabled';
      employee.disabledAt = new Date();
      await employee.save();
      await syncUserFromEmployee(employee);
      res.json({ message: 'Employee disabled successfully', employee });
    } catch (error) {
      res.status(500).json({ message: 'Failed to disable employee', error: error.message });
    }
  },

  enableEmployee: async (req, res) => {
    try {
      const employee = await Employee.findById(req.params.id);
      if (!employee || employee.status === 'Deleted') {
        return res.status(404).json({ message: 'Employee not found' });
      }

      employee.status = 'Active';
      employee.disabledAt = null;
      await employee.save();
      await syncUserFromEmployee(employee);
      res.json({ message: 'Employee enabled successfully', employee });
    } catch (error) {
      res.status(500).json({ message: 'Failed to enable employee', error: error.message });
    }
  },

  resetPassword: async (req, res) => {
    try {
      const employee = await Employee.findById(req.params.id);
      if (!employee || employee.status === 'Deleted' || !employee.userId) {
        return res.status(404).json({ message: 'Employee account not found' });
      }

      const temporaryPassword = req.body.password?.trim() || generateTemporaryPassword();
      const hashedPassword = await bcrypt.hash(temporaryPassword, 12);
      await User.findByIdAndUpdate(employee.userId, {
        $set: {
          password: hashedPassword,
          passwordChangedAt: new Date(),
          forcePasswordReset: !req.body.password
        },
        $inc: { sessionVersion: 1 }
      });

      res.json({
        message: 'Password reset successfully',
        temporaryPassword: req.body.password ? undefined : temporaryPassword
      });
    } catch (error) {
      res.status(500).json({ message: 'Failed to reset password', error: error.message });
    }
  },

  deleteEmployee: async (req, res) => {
    try {
      const employee = await Employee.findByIdAndUpdate(
        req.params.id,
        { status: 'Deleted', deletedAt: new Date() },
        { new: true }
      );

      if (!employee) {
        return res.status(404).json({ message: 'Employee not found' });
      }

      if (employee.userId) {
        await User.findByIdAndUpdate(employee.userId, {
          $set: { status: 'Disabled' },
          $inc: { sessionVersion: 1 }
        });
      }

      res.json({ message: 'Employee deleted successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to delete employee', error: error.message });
    }
  }
};
