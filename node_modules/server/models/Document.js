import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
  documentType: {
    type: String,
    enum: ['Aadhaar', 'Passport', 'PAN Card', 'Driving License', 'Other', 'Resume', 'PAN', 'Certificates', 'Experience Letter', 'Voter ID'],
    required: true
  },
  fileName: { type: String, required: true },
  originalName: { type: String, default: '' },
  fileUrl: { type: String, required: true },
  filePath: { type: String, default: '' },
  mimeType: { type: String, default: '' },
  size: { type: Number, default: 0 },
  status: { type: String, enum: ['Pending', 'Verified', 'Rejected'], default: 'Pending', index: true },
  verificationNotes: { type: String, default: '' },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  verifiedAt: { type: Date, default: null }
}, { timestamps: true });

export default mongoose.model('Document', documentSchema);
