import Leave from '../models/Leave.js';
import User from '../models/User.js';
import { ensureEmployeeForUser } from '../services/employeeService.js';
import { createAndBroadcast } from '../services/notificationService.js';
import { inclusiveDays, startOfDay } from '../utils/dateUtils.js';

const allowedLeaveTypes = ['Casual', 'Sick', 'Earned', 'Maternity', 'Paid', 'Unpaid'];

const populateLeave = (query) => query
  .populate('userId', 'name email')
  .populate('employeeId', 'name employeeCode department designation')
  .populate('approvedBy', 'name email')
  .populate('rejectedBy', 'name email');

export const leaveController = {
  applyLeave: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const { leaveType = 'Casual', startDate, endDate, reason } = req.body;

      if (!startDate || !endDate || !reason?.trim()) {
        return res.status(400).json({ message: 'Leave type, start date, end date and reason are required' });
      }

      if (!allowedLeaveTypes.includes(leaveType)) {
        return res.status(400).json({ message: 'Invalid leave type' });
      }

      const start = startOfDay(startDate);
      const end = startOfDay(endDate);
      const numberOfDays = inclusiveDays(start, end);
      if (!numberOfDays) {
        return res.status(400).json({ message: 'End date must be on or after start date' });
      }

      const leave = await Leave.create({
        userId: req.user._id,
        employeeId: employee._id,
        leaveType,
        startDate: start,
        endDate: end,
        numberOfDays,
        reason: reason.trim(),
        status: 'Pending'
      });

      // Notify all admins in real time
      const admins = await User.find({ role: 'admin' }).select('_id');
      for (const admin of admins) {
        await createAndBroadcast({
          userId: admin._id,
          type: 'Leave Requested',
          title: 'New leave request',
          message: `${req.user.name || req.user.email} applied for ${leaveType} leave (${numberOfDays} day${numberOfDays !== 1 ? 's' : ''}).`,
          metadata: { leaveId: leave._id },
          target: 'user'
        });
      }

      res.status(201).json({ message: 'Leave request submitted', leave });
    } catch (error) {
      res.status(500).json({ message: 'Failed to apply leave', error: error.message });
    }
  },

  getMyLeaves: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const filters = { employeeId: employee._id };
      if (req.query.status && req.query.status !== 'All') filters.status = req.query.status;
      const leaves = await populateLeave(Leave.find(filters)).sort({ createdAt: -1 });
      res.json(leaves);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch leaves', error: error.message });
    }
  },

  getAllLeaves: async (req, res) => {
    try {
      const filters = {};
      if (req.query.status && req.query.status !== 'All') filters.status = req.query.status;
      if (req.query.employeeId) filters.employeeId = req.query.employeeId;
      const leaves = await populateLeave(Leave.find(filters)).sort({ createdAt: -1 });
      res.json(leaves);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch leave requests', error: error.message });
    }
  },

  getPendingLeaves: async (req, res) => {
    try {
      const leaves = await populateLeave(Leave.find({ status: 'Pending' })).sort({ createdAt: -1 });
      res.json(leaves);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch pending leaves', error: error.message });
    }
  },

  approveLeave: async (req, res) => {
    try {
      const leaveId = req.body.leaveId || req.params.id;
      const leave = await Leave.findById(leaveId);
      if (!leave) {
        return res.status(404).json({ message: 'Leave request not found' });
      }

      leave.status = 'Approved';
      leave.approvedBy = req.user._id;
      leave.approvedAt = new Date();
      leave.rejectedBy = null;
      leave.rejectedAt = null;
      leave.rejectionReason = '';
      await leave.save();

      await createAndBroadcast({
        userId: leave.userId,
        employeeId: leave.employeeId,
        type: 'Leave Approved',
        title: 'Leave approved',
        message: `Your ${leave.leaveType} leave from ${leave.startDate.toISOString().slice(0, 10)} to ${leave.endDate.toISOString().slice(0, 10)} was approved.`,
        metadata: { leaveId: leave._id, status: 'Approved' },
        target: 'user'
      });

      res.json({ message: 'Leave approved', leave });
    } catch (error) {
      res.status(500).json({ message: 'Failed to approve leave', error: error.message });
    }
  },

  rejectLeave: async (req, res) => {
    try {
      const leaveId = req.body.leaveId || req.params.id;
      const rejectionReason = req.body.rejectionReason?.trim();

      if (!rejectionReason) {
        return res.status(400).json({ message: 'Reject reason is required' });
      }

      const leave = await Leave.findById(leaveId);
      if (!leave) {
        return res.status(404).json({ message: 'Leave request not found' });
      }

      leave.status = 'Rejected';
      leave.rejectedBy = req.user._id;
      leave.rejectedAt = new Date();
      leave.rejectionReason = rejectionReason;
      leave.approvedBy = null;
      leave.approvedAt = null;
      await leave.save();

      await createAndBroadcast({
        userId: leave.userId,
        employeeId: leave.employeeId,
        type: 'Leave Rejected',
        title: 'Leave rejected',
        message: `Your ${leave.leaveType} leave was rejected: ${rejectionReason}`,
        metadata: { leaveId: leave._id, status: 'Rejected' },
        target: 'user'
      });

      res.json({ message: 'Leave rejected', leave });
    } catch (error) {
      res.status(500).json({ message: 'Failed to reject leave', error: error.message });
    }
  }
};
