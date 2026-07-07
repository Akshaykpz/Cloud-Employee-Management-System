import crypto from 'node:crypto';
import Employee from '../models/Employee.js';

export const generateTemporaryPassword = () => `Emp@${crypto.randomBytes(5).toString('hex')}`;

export const generateEmployeeCode = async () => {
  const count = await Employee.countDocuments();
  for (let offset = 1; offset < 10000; offset += 1) {
    const code = `EMP${String(count + offset).padStart(4, '0')}`;
    const exists = await Employee.exists({ employeeCode: code });
    if (!exists) return code;
  }
  return `EMP${Date.now()}`;
};

export const ensureEmployeeForUser = async (user) => {
  let employee = null;

  if (user.employeeId) {
    employee = await Employee.findById(user.employeeId);
  }

  if (!employee) {
    employee = await Employee.findOne({ $or: [{ userId: user._id }, { email: user.email }] });
  }

  if (!employee) {
    employee = await Employee.create({
      userId: user._id,
      employeeCode: await generateEmployeeCode(),
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status || 'Active'
    });
  } else {
    let changed = false;
    if (!employee.userId) {
      employee.userId = user._id;
      changed = true;
    }
    if (!employee.employeeCode) {
      employee.employeeCode = await generateEmployeeCode();
      changed = true;
    }
    if (changed) await employee.save();
  }

  if (!user.employeeId || String(user.employeeId) !== String(employee._id)) {
    user.employeeId = employee._id;
    await user.save();
  }

  return employee;
};

export const salaryComponentTotal = (components = {}) => {
  const values = [
    components.basicSalary,
    components.hra,
    components.da,
    components.bonus,
    components.incentives,
    components.otherAllowances
  ];
  return values.reduce((sum, value) => sum + Number(value || 0), 0);
};
