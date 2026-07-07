import Attendance from '../models/Attendance.js';
import Document from '../models/Document.js';
import Employee from '../models/Employee.js';
import Leave from '../models/Leave.js';
import Salary from '../models/Salary.js';
import { ensureEmployeeForUser } from '../services/employeeService.js';
import { calculateSalary } from '../services/salaryService.js';
import { addDays, endOfDay, formatMonth, overlapDays, parseMonthRange, roundMoney, startOfDay, weekdaysInMonth } from '../utils/dateUtils.js';

const statusCount = (items, status) => items.filter((item) => item.status === status).length;

const monthLabels = (count = 6) => {
  const labels = [];
  const now = new Date();
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    labels.push(formatMonth(date));
  }
  return labels;
};

const averageTimeLabel = (dates = []) => {
  const validDates = dates.filter(Boolean).map((date) => new Date(date));
  if (!validDates.length) return null;
  const averageMinutes = Math.round(validDates.reduce((sum, date) => (
    sum + date.getHours() * 60 + date.getMinutes()
  ), 0) / validDates.length);
  const hours = Math.floor(averageMinutes / 60);
  const minutes = averageMinutes % 60;
  const marker = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${String(hour12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${marker}`;
};

export const dashboardController = {
  getAdminDashboard: async (req, res) => {
    try {
      const today = startOfDay();
      const tomorrow = addDays(today, 1);
      const month = req.query.month || formatMonth();
      const { start: monthStart, end: monthEnd } = parseMonthRange(month);
      const weekStart = addDays(today, -6);
      const previousWeekStart = addDays(today, -13);

      const [
        employees,
        todayAttendance,
        leaves,
        monthlySalaries,
        weeklyAttendance,
        previousWeekAttendance,
        documents
      ] = await Promise.all([
        Employee.find({ status: { $ne: 'Deleted' } }),
        Attendance.find({ date: { $gte: today, $lt: tomorrow } }),
        Leave.find({}),
        Salary.find({ month }),
        Attendance.find({ date: { $gte: weekStart, $lte: endOfDay(today) } }),
        Attendance.find({ date: { $gte: previousWeekStart, $lt: weekStart } }),
        Document.find({})
      ]);

      const activeEmployees = employees.filter((employee) => employee.status === 'Active');
      const activeEmployeeIds = new Set(activeEmployees.map((employee) => String(employee._id)));
      const presentEmployeeIds = new Set(todayAttendance
        .filter((record) => record.checkInTime && activeEmployeeIds.has(String(record.employeeId)))
        .map((record) => String(record.employeeId)));
      const lateEmployeeIds = new Set(todayAttendance
        .filter((record) => (
          record.checkInTime
          && activeEmployeeIds.has(String(record.employeeId))
          && (record.isLate || record.status === 'Late')
        ))
        .map((record) => String(record.employeeId)));
      const approvedLeaveToday = leaves.filter((leave) => (
        leave.status === 'Approved'
        && startOfDay(leave.startDate) <= today
        && startOfDay(leave.endDate) >= today
      ));
      const approvedLeaveEmployeeIds = new Set(approvedLeaveToday
        .filter((leave) => activeEmployeeIds.has(String(leave.employeeId)))
        .map((leave) => String(leave.employeeId)));
      const absentToday = activeEmployees.filter((employee) => (
        !presentEmployeeIds.has(String(employee._id))
        && !approvedLeaveEmployeeIds.has(String(employee._id))
      )).length;
      const onTimeToday = Math.max(presentEmployeeIds.size - lateEmployeeIds.size, 0);
      const attendanceRate = activeEmployees.length
        ? Math.round((presentEmployeeIds.size / activeEmployees.length) * 100)
        : 0;

      const weeklyHours = weeklyAttendance.reduce((sum, record) => sum + Number(record.hoursWorked || 0), 0);
      const previousWeeklyHours = previousWeekAttendance.reduce((sum, record) => sum + Number(record.hoursWorked || 0), 0);
      const avgWeeklyHours = activeEmployees.length ? roundMoney(weeklyHours / activeEmployees.length) : 0;
      const previousAvgWeeklyHours = activeEmployees.length ? roundMoney(previousWeeklyHours / activeEmployees.length) : 0;
      const weeklyHoursChange = previousAvgWeeklyHours
        ? roundMoney(((avgWeeklyHours - previousAvgWeeklyHours) / previousAvgWeeklyHours) * 100)
        : 0;

      const previousHeadcount = activeEmployees.filter((employee) => employee.createdAt < monthStart).length;
      const headcountChange = previousHeadcount
        ? roundMoney(((activeEmployees.length - previousHeadcount) / previousHeadcount) * 100)
        : 0;

      const attendanceGraph = Array.from({ length: 7 }, (_, index) => {
        const date = addDays(today, index - 6);
        const dayRecords = weeklyAttendance.filter((record) => startOfDay(record.date).getTime() === date.getTime());
        return {
          date: date.toISOString().slice(0, 10),
          present: dayRecords.filter((record) => record.checkInTime).length,
          late: dayRecords.filter((record) => record.isLate || record.status === 'Late').length,
          overtime: dayRecords.filter((record) => record.isOvertime || record.status === 'Overtime').length
        };
      });

      const departmentTotals = activeEmployees.reduce((groups, employee) => {
        const department = employee.department || 'General';
        groups[department] = (groups[department] || 0) + 1;
        return groups;
      }, {});
      const departmentStats = Object.entries(departmentTotals)
        .map(([name, count]) => ({
          name,
          count,
          percentage: activeEmployees.length ? Math.round((count / activeEmployees.length) * 100) : 0
        }))
        .sort((a, b) => b.count - a.count);

      const employeeGrowthChart = monthLabels(6).map((label) => {
        const { end } = parseMonthRange(label);
        return {
          month: label,
          employees: employees.filter((employee) => employee.createdAt < end).length
        };
      });

      const monthlySalaryExpense = monthlySalaries.reduce((sum, salary) => sum + Number(salary.netSalary || 0), 0);
      const salaryEmployeeIds = new Set(monthlySalaries.map((salary) => String(salary.employeeId)));
      const salaryPending = activeEmployees.filter((employee) => !salaryEmployeeIds.has(String(employee._id))).length;
      const pendingDocuments = statusCount(documents, 'Pending');
      const recentEmployees = employees
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 5);
      const addedThisMonth = activeEmployees.filter((employee) => (
        employee.createdAt >= monthStart && employee.createdAt < monthEnd
      )).length;

      res.json({
        month,
        totalEmployees: activeEmployees.length,
        presentToday: presentEmployeeIds.size,
        absentToday,
        attendanceRate,
        avgWeeklyHours,
        previousAvgWeeklyHours,
        weeklyHoursChange,
        headcountChange,
        pendingLeaveRequests: statusCount(leaves, 'Pending'),
        approvedLeaves: statusCount(leaves, 'Approved'),
        rejectedLeaves: statusCount(leaves, 'Rejected'),
        salaryGenerated: monthlySalaries.length,
        salaryPending,
        pendingDocuments,
        monthlySalaryExpense: roundMoney(monthlySalaryExpense),
        attendanceSummary: {
          onTime: onTimeToday,
          late: lateEmployeeIds.size,
          onLeave: approvedLeaveEmployeeIds.size,
          absent: absentToday
        },
        attendanceGraph,
        departmentStats,
        leaveAnalytics: {
          pending: statusCount(leaves, 'Pending'),
          approved: statusCount(leaves, 'Approved'),
          rejected: statusCount(leaves, 'Rejected')
        },
        employeeGrowthChart,
        actionItems: [
          {
            title: 'Process leave requests',
            detail: `${statusCount(leaves, 'Pending')} pending request${statusCount(leaves, 'Pending') === 1 ? '' : 's'}`,
            due: 'Review'
          },
          {
            title: 'Generate salary records',
            detail: `${salaryPending} employee${salaryPending === 1 ? '' : 's'} pending for ${month}`,
            due: 'Payroll'
          },
          {
            title: 'Verify employee documents',
            detail: `${pendingDocuments} document${pendingDocuments === 1 ? '' : 's'} pending verification`,
            due: 'Compliance'
          },
          {
            title: 'Review new employees',
            detail: `${addedThisMonth} employee${addedThisMonth === 1 ? '' : 's'} added this month`,
            due: 'People'
          }
        ],
        recentEmployees
      });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch admin dashboard', error: error.message });
    }
  },

  getEmployeeDashboard: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const month = req.query.month || formatMonth();
      const { start, end } = parseMonthRange(month);
      const today = startOfDay();

      const [todayAttendance, attendance, leaves, salaryRecord] = await Promise.all([
        Attendance.findOne({ employeeId: employee._id, date: today }),
        Attendance.find({ employeeId: employee._id, date: { $gte: start, $lt: end } }).sort({ date: 1 }),
        Leave.find({ employeeId: employee._id }).sort({ createdAt: -1 }),
        Salary.findOne({ employeeId: employee._id, month })
      ]);

      const salary = salaryRecord || { ...(await calculateSalary(employee, month)), status: 'Draft', isGenerated: false };
      const presentRecords = attendance.filter((record) => record.checkInTime);
      const lateRecords = presentRecords.filter((record) => record.isLate || record.status === 'Late');
      const onTimeRecords = presentRecords.filter((record) => !(record.isLate || record.status === 'Late'));
      const expectedWorkDays = weekdaysInMonth(month, true);
      const monthProgressEnd = end > addDays(today, 1) ? addDays(today, 1) : end;
      const approvedLeaveDays = leaves
        .filter((leave) => leave.status === 'Approved' && startOfDay(leave.endDate) >= start && startOfDay(leave.startDate) < monthProgressEnd)
        .reduce((sum, leave) => sum + overlapDays(leave.startDate, leave.endDate, start, monthProgressEnd), 0);
      const absentDays = Math.max(expectedWorkDays - presentRecords.length - approvedLeaveDays, 0);
      const totalHours = presentRecords.reduce((sum, record) => sum + Number(record.hoursWorked || 0), 0);

      res.json({
        employee,
        month,
        todayAttendance,
        checkInTime: todayAttendance?.checkInTime || null,
        checkOutTime: todayAttendance?.checkOutTime || null,
        workingHours: todayAttendance?.hoursWorked || 0,
        monthlySalary: salary.netSalary || 0,
        salary,
        attendanceSummary: {
          expectedWorkDays,
          presentDays: presentRecords.length,
          onTimeDays: onTimeRecords.length,
          lateDays: lateRecords.length,
          approvedLeaveDays,
          absentDays,
          attendanceRate: expectedWorkDays ? Math.round((presentRecords.length / expectedWorkDays) * 100) : 0,
          averageHours: presentRecords.length ? roundMoney(totalHours / presentRecords.length) : 0,
          averageCheckInTime: averageTimeLabel(presentRecords.map((record) => record.checkInTime)),
          averageCheckOutTime: averageTimeLabel(presentRecords.map((record) => record.checkOutTime))
        },
        pendingLeaves: statusCount(leaves, 'Pending'),
        approvedLeaves: statusCount(leaves, 'Approved'),
        rejectedLeaves: statusCount(leaves, 'Rejected'),
        personalAttendanceCalendar: attendance.map((record) => ({
          date: record.date,
          status: record.status,
          checkInTime: record.checkInTime,
          checkOutTime: record.checkOutTime,
          hoursWorked: record.hoursWorked
        })),
        recentLeaves: leaves.slice(0, 5)
      });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch employee dashboard', error: error.message });
    }
  }
};
