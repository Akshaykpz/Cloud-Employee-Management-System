import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null, index: true },
  type: {
    type: String,
    enum: [
      'Leave Requested',
      'Leave Approved',
      'Leave Rejected',
      'Salary Generated',
      'Profile Updated',
      'Attendance Reminder',
      'Document Verified',
      'Document Rejected'
    ],
    required: true
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: null },
  readAt: { type: Date, default: null }
}, { timestamps: true });

export default mongoose.model('Notification', notificationSchema);
