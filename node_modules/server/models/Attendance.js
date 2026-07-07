import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },
  accuracy: { type: Number, default: null },
  address: { type: String, default: '' }
}, { _id: false });

const attendanceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
  checkInTime: { type: Date, default: null },
  checkOutTime: { type: Date, default: null },
  hoursWorked: { type: Number, default: 0, min: 0 },
  date: { type: Date, default: () => new Date(new Date().setHours(0, 0, 0, 0)), index: true },
  status: {
    type: String,
    enum: ['Present', 'Absent', 'Half Day', 'Leave', 'Late', 'Overtime'],
    default: 'Absent'
  },
  checkInDevice: { type: String, default: '' },
  checkOutDevice: { type: String, default: '' },
  checkInLocation: { type: locationSchema, default: () => ({}) },
  checkOutLocation: { type: locationSchema, default: () => ({}) },
  earlyCheckOutReason: { type: String, default: '', trim: true },
  ipAddress: { type: String, default: '' },
  userAgent: { type: String, default: '' },
  isLate: { type: Boolean, default: false },
  isOvertime: { type: Boolean, default: false },
  isEarlyCheckOut: { type: Boolean, default: false },
  isShortDay: { type: Boolean, default: false }
}, { timestamps: true });

attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

export default mongoose.model('Attendance', attendanceSchema);
