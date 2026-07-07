import Attendance from '../models/Attendance.js';
import Leave from '../models/Leave.js';
import Salary from '../models/Salary.js';
import { formatMonth, overlapDays, parseMonthRange, roundMoney, weekdaysInMonth } from '../utils/dateUtils.js';
import { salaryComponentTotal } from './employeeService.js';

const PAID_LEAVES_PER_MONTH = 4;
const STANDARD_HOURS_PER_DAY = 8;

const getComponents = (employee) => {
  const components = employee?.salaryComponents || {};
  return {
    basicSalary: Number(components.basicSalary || 0),
    hra: Number(components.hra || 0),
    da: Number(components.da || 0),
    bonus: Number(components.bonus || 0),
    incentives: Number(components.incentives || 0),
    otherAllowances: Number(components.otherAllowances || 0)
  };
};

export const calculateSalary = async (employee, month = formatMonth()) => {
  const { start, end } = parseMonthRange(month);
  const components = getComponents(employee);
  const statutory = employee?.salaryComponents || {};
  const grossSalary = roundMoney(salaryComponentTotal(components));
  const workingDays = weekdaysInMonth(month, false);
  const dailyRate = workingDays ? grossSalary / workingDays : 0;
  const hourlyRate = dailyRate / STANDARD_HOURS_PER_DAY;

  const attendance = await Attendance.find({
    employeeId: employee._id,
    date: { $gte: start, $lt: end }
  });

  const approvedLeaves = await Leave.find({
    employeeId: employee._id,
    status: 'Approved',
    startDate: { $lt: end },
    endDate: { $gte: start }
  });

  const leaveDays = approvedLeaves.reduce((sum, leave) => (
    sum + overlapDays(leave.startDate, leave.endDate, start, end)
  ), 0);

  const checkedInRecords = attendance.filter((record) => record.checkInTime);
  const presentDays = checkedInRecords.filter((record) => record.status !== 'Half Day').length;
  const halfDays = attendance.filter((record) => record.status === 'Half Day').length;
  const lateEntries = attendance.filter((record) => record.isLate || record.status === 'Late').length;
  const overtimeHours = attendance.reduce((sum, record) => sum + Math.max(Number(record.hoursWorked || 0) - STANDARD_HOURS_PER_DAY, 0), 0);
  const shortHours = attendance.reduce((sum, record) => {
    if (!record.checkInTime || !record.checkOutTime) return sum;
    return sum + Math.max(STANDARD_HOURS_PER_DAY - Number(record.hoursWorked || 0), 0);
  }, 0);

  const absentDays = Math.max(workingDays - checkedInRecords.length - leaveDays, 0);
  const unpaidLeaveDays = Math.max(leaveDays - PAID_LEAVES_PER_MONTH, 0);
  const billableLateEntries = Math.max(lateEntries - 3, 0);

  const deductionBreakdown = {
    leaveDeduction: roundMoney(unpaidLeaveDays * dailyRate),
    halfDayDeduction: roundMoney(halfDays * dailyRate * 0.5),
    lateEntryDeduction: roundMoney(billableLateEntries * dailyRate * 0.25),
    absentDeduction: roundMoney(absentDays * dailyRate),
    shortHoursDeduction: roundMoney(shortHours * hourlyRate),
    pf: roundMoney(Number(statutory.pf || 0)),
    esi: roundMoney(Number(statutory.esi || 0)),
    professionalTax: roundMoney(Number(statutory.professionalTax || 0))
  };

  const deductions = roundMoney(Object.values(deductionBreakdown).reduce((sum, value) => sum + value, 0));
  const netSalary = roundMoney(Math.max(grossSalary - deductions, 0));

  const calculationNotes = [
    `Paid leave allowance: ${PAID_LEAVES_PER_MONTH} day(s) per month.`,
    `Approved leave: ${leaveDays} day(s); unpaid leave deduction applies to ${unpaidLeaveDays} day(s).`,
    `Standard working hours: ${STANDARD_HOURS_PER_DAY} hour(s) per day.`,
    `Short working time this month: ${roundMoney(shortHours)} hour(s).`,
    `Late entry deduction starts after 3 late entries; chargeable late entries: ${billableLateEntries}.`
  ];

  return {
    userId: employee.userId,
    employeeId: employee._id,
    month,
    basicPay: components.basicSalary,
    allowances: roundMoney(components.hra + components.da + components.bonus + components.incentives + components.otherAllowances),
    components,
    grossSalary,
    monthlySalary: grossSalary,
    yearlySalary: roundMoney(grossSalary * 12),
    workingDays,
    presentDays,
    absentDays,
    leaveDays,
    paidLeaveAllowance: PAID_LEAVES_PER_MONTH,
    unpaidLeaveDays,
    halfDays,
    lateEntries,
    overtimeHours: roundMoney(overtimeHours),
    shortHours: roundMoney(shortHours),
    deductions,
    deductionBreakdown,
    netSalary,
    calculationNotes
  };
};

export const upsertSalary = async ({ employee, month = formatMonth(), generatedBy = null, status = 'Processed' }) => {
  const calculation = await calculateSalary(employee, month);
  return Salary.findOneAndUpdate(
    { employeeId: employee._id, month },
    { ...calculation, generatedBy, generatedAt: new Date(), status },
    { new: true, upsert: true, runValidators: true }
  );
};
