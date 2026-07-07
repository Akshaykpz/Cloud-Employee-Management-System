import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null, index: true },
  phone: { type: String, default: '' },
  mobile: { type: String, default: '' },
  department: { type: String, default: 'General' },
  designation: { type: String, default: '' },
  profileImage: { type: String, default: '' },
  bio: { type: String, default: '' },
  address: { type: String, default: '' },
  city: { type: String, default: '' },
  country: { type: String, default: '' },
  dateOfBirth: { type: Date, default: null },
  emergencyContact: {
    name: { type: String, default: '' },
    relation: { type: String, default: '' },
    mobile: { type: String, default: '' }
  },
  bankDetails: {
    accountHolderName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    bankName: { type: String, default: '' },
    ifsc: { type: String, default: '' },
    branch: { type: String, default: '' }
  },
  aadhaar: { type: String, default: '' },
  pan: { type: String, default: '' }
}, { timestamps: true });

export default mongoose.model('Profile', profileSchema);
