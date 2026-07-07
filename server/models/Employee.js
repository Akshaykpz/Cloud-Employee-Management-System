import mongoose from 'mongoose';

const bankDetailsSchema = new mongoose.Schema({
  accountHolderName: { type: String, default: '' },
  accountNumber: { type: String, default: '' },
  bankName: { type: String, default: '' },
  ifsc: { type: String, default: '' },
  branch: { type: String, default: '' }
}, { _id: false });

const emergencyContactSchema = new mongoose.Schema({
  name: { type: String, default: '' },
  relation: { type: String, default: '' },
  mobile: { type: String, default: '' }
}, { _id: false });

const salaryComponentsSchema = new mongoose.Schema({
  basicSalary: { type: Number, default: 0, min: 0 },
  hra: { type: Number, default: 0, min: 0 },
  da: { type: Number, default: 0, min: 0 },
  bonus: { type: Number, default: 0, min: 0 },
  incentives: { type: Number, default: 0, min: 0 },
  pf: { type: Number, default: 0, min: 0 },
  esi: { type: Number, default: 0, min: 0 },
  otherAllowances: { type: Number, default: 0, min: 0 },
  professionalTax: { type: Number, default: 0, min: 0 }
}, { _id: false });

const employeeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  employeeCode: { type: String, unique: true, sparse: true, trim: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  role: { type: String, enum: ['admin', 'employee'], default: 'employee' },
  department: { type: String, default: 'General', trim: true },
  designation: { type: String, default: '', trim: true },
  phone: { type: String, default: '', trim: true },
  mobile: { type: String, default: '', trim: true },
  address: { type: String, default: '', trim: true },
  emergencyContact: { type: emergencyContactSchema, default: () => ({}) },
  bankDetails: { type: bankDetailsSchema, default: () => ({}) },
  aadhaar: { type: String, default: '', trim: true },
  pan: { type: String, default: '', uppercase: true, trim: true },
  profilePhoto: { type: String, default: '' },
  salaryComponents: { type: salaryComponentsSchema, default: () => ({}) },
  status: { type: String, enum: ['Active', 'Disabled', 'Deleted'], default: 'Active' },
  disabledAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null }
}, { timestamps: true });

employeeSchema.index({ name: 'text', email: 'text', department: 'text', designation: 'text', employeeCode: 'text' });

export default mongoose.model('Employee', employeeSchema);
