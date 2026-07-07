import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import { ensureEmployeeForUser } from '../services/employeeService.js';
import { endOfDay, formatMonth, isLateCheckIn, parseMonthRange, roundMoney, startOfDay } from '../utils/dateUtils.js';

const getDevice = (req, fallback = '') => fallback || req.headers['user-agent'] || 'Unknown device';

const getIpAddress = (req) => (
  req.headers['x-forwarded-for']?.split(',')[0]?.trim()
  || req.socket?.remoteAddress
  || ''
);

const getLocation = (body = {}) => ({
  latitude: Number.isFinite(Number(body.latitude)) ? Number(body.latitude) : null,
  longitude: Number.isFinite(Number(body.longitude)) ? Number(body.longitude) : null,
  accuracy: Number.isFinite(Number(body.accuracy)) ? Number(body.accuracy) : null,
  address: body.address || ''
});

const getAttendanceQuery = (query = {}) => {
  if (query.month) {
    const { start, end } = parseMonthRange(query.month);
    return { date: { $gte: start, $lt: end } };
  }

  if (query.date) {
    return { date: { $gte: startOfDay(query.date), $lte: endOfDay(query.date) } };
  }

  if (query.startDate || query.endDate) {
    return {
      date: {
        $gte: query.startDate ? startOfDay(query.startDate) : new Date(0),
        $lte: query.endDate ? endOfDay(query.endDate) : new Date()
      }
    };
  }

  const { start, end } = parseMonthRange(formatMonth());
  return { date: { $gte: start, $lt: end } };
};

const buildTeamSummary = (records) => {
  const totalHours = records.reduce((sum, record) => sum + Number(record.hoursWorked || 0), 0);
  return {
    totalRecords: records.length,
    present: records.filter((record) => record.checkInTime).length,
    lateEmployees: records.filter((record) => record.isLate || record.status === 'Late'),
    overtimeEmployees: records.filter((record) => record.isOvertime || record.status === 'Overtime'),
    halfDays: records.filter((record) => record.status === 'Half Day').length,
    totalHours: roundMoney(totalHours)
  };
};

export const attendanceController = {
  checkIn: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      if (employee.status !== 'Active') {
        return res.status(403).json({ message: 'Only active employees can check in' });
      }

      const today = startOfDay();
      const existing = await Attendance.findOne({ employeeId: employee._id, date: today });
      if (existing?.checkInTime) {
        return res.status(409).json({ message: 'You have already checked in today', attendance: existing });
      }

      const now = new Date();
      const isLate = isLateCheckIn(now);
      const attendance = existing || new Attendance({
        userId: req.user._id,
        employeeId: employee._id,
        date: today
      });

      attendance.checkInTime = now;
      attendance.status = isLate ? 'Late' : 'Present';
      attendance.isLate = isLate;
      attendance.checkInDevice = getDevice(req, req.body.device);
      attendance.checkInLocation = getLocation(req.body.location || req.body);
      attendance.ipAddress = getIpAddress(req);
      attendance.userAgent = req.headers['user-agent'] || '';

      await attendance.save();
      res.json({ message: 'Checked in successfully', attendance });
    } catch (error) {
      res.status(500).json({ message: 'Check-in failed', error: error.message });
    }
  },

  checkOut: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const today = startOfDay();
      const attendance = await Attendance.findOne({ employeeId: employee._id, date: today });

      if (!attendance || !attendance.checkInTime) {
        return res.status(400).json({ message: 'No check-in found for today' });
      }

      if (attendance.checkOutTime) {
        return res.status(409).json({ message: 'You have already checked out today', attendance });
      }

      const checkOutTime = new Date();
      const hoursWorked = roundMoney((checkOutTime - attendance.checkInTime) / (1000 * 60 * 60));
      const earlyCheckOutReason = req.body.earlyCheckOutReason?.trim() || '';

      if (hoursWorked < 8 && !earlyCheckOutReason) {
        return res.status(400).json({ message: 'Early check-out reason is required before completing 8 working hours.' });
      }

      attendance.checkOutTime = checkOutTime;
      attendance.hoursWorked = hoursWorked;
      attendance.isShortDay = attendance.hoursWorked < 8;
      attendance.isOvertime = attendance.hoursWorked > 9;
      attendance.isEarlyCheckOut = attendance.hoursWorked < 8;
      attendance.earlyCheckOutReason = attendance.isEarlyCheckOut ? earlyCheckOutReason : '';
      attendance.checkOutDevice = getDevice(req, req.body.device);
      attendance.checkOutLocation = getLocation(req.body.location || req.body);

      if (attendance.hoursWorked < 4) {
        attendance.status = 'Half Day';
      } else if (attendance.isOvertime) {
        attendance.status = 'Overtime';
      } else if (!attendance.isLate) {
        attendance.status = 'Present';
      }

      await attendance.save();
      res.json({ message: 'Checked out successfully', attendance });
    } catch (error) {
      res.status(500).json({ message: 'Check-out failed', error: error.message });
    }
  },

  getAttendance: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const dateQuery = getAttendanceQuery(req.query);
      const attendance = await Attendance.find({ employeeId: employee._id, ...dateQuery }).sort({ date: -1 });
      res.json(attendance);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch attendance', error: error.message });
    }
  },

  getTodayAttendance: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const attendance = await Attendance.findOne({ employeeId: employee._id, date: startOfDay() });
      res.json(attendance || null);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch today attendance', error: error.message });
    }
  },

  getTeamAttendance: async (req, res) => {
    try {
      const dateQuery = getAttendanceQuery(req.query);
      const filters = { ...dateQuery };
      if (req.query.employeeId) filters.employeeId = req.query.employeeId;

      const attendance = await Attendance.find(filters)
        .populate('userId', 'name email')
        .populate('employeeId', 'name employeeCode department designation')
        .sort({ date: -1, checkInTime: -1 })
        .limit(Number(req.query.limit) || 500);

      res.json({ records: attendance, summary: buildTeamSummary(attendance) });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch team attendance', error: error.message });
    }
  },

  getMonthlyAttendance: async (req, res) => {
    try {
      const month = req.query.month || formatMonth();
      const { start, end } = parseMonthRange(month);
      const records = await Attendance.find({ date: { $gte: start, $lt: end } })
        .populate('employeeId', 'name employeeCode department')
        .sort({ date: -1 });

      res.json({ month, records, summary: buildTeamSummary(records) });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch monthly attendance', error: error.message });
    }
  },

  getWorkingHours: async (req, res) => {
    try {
      const month = req.query.month || formatMonth();
      const { start, end } = parseMonthRange(month);
      const employees = await Employee.find({ status: 'Active' }).select('name employeeCode department designation');
      const records = await Attendance.find({ date: { $gte: start, $lt: end } });

      const rows = employees.map((employee) => {
        const employeeRecords = records.filter((record) => String(record.employeeId) === String(employee._id));
        return {
          employee,
          totalHours: roundMoney(employeeRecords.reduce((sum, record) => sum + Number(record.hoursWorked || 0), 0)),
          lateEntries: employeeRecords.filter((record) => record.isLate || record.status === 'Late').length,
          overtimeHours: roundMoney(employeeRecords.reduce((sum, record) => sum + Math.max(Number(record.hoursWorked || 0) - 8, 0), 0))
        };
      });

      res.json({ month, rows });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch working hours', error: error.message });
    }
  }
};
