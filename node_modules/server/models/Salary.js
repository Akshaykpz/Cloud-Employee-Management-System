import mongoose from 'mongoose';

const componentSchema = new mongoose.Schema({
  basicSalary: { type: Number, default: 0, min: 0 },
  hra: { type: Number, default: 0, min: 0 },
  da: { type: Number, default: 0, min: 0 },
  bonus: { type: Number, default: 0, min: 0 },
  incentives: { type: Number, default: 0, min: 0 },
  otherAllowances: { type: Number, default: 0, min: 0 }
}, { _id: false });

const deductionSchema = new mongoose.Schema({
  leaveDeduction: { type: Number, default: 0, min: 0 },
  halfDayDeduction: { type: Number, default: 0, min: 0 },
  lateEntryDeduction: { type: Number, default: 0, min: 0 },
  absentDeduction: { type: Number, default: 0, min: 0 },
  shortHoursDeduction: { type: Number, default: 0, min: 0 },
  pf: { type: Number, default: 0, min: 0 },
  esi: { type: Number, default: 0, min: 0 },
  professionalTax: { type: Number, default: 0, min: 0 }
}, { _id: false });

const salarySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
  month: { type: String, required: true, match: /^\d{4}-\d{2}$/, index: true },
  basicPay: { type: Number, default: 0, min: 0 },
  allowances: { type: Number, default: 0, min: 0 },
  components: { type: componentSchema, default: () => ({}) },
  grossSalary: { type: Number, default: 0, min: 0 },
  monthlySalary: { type: Number, default: 0, min: 0 },
  yearlySalary: { type: Number, default: 0, min: 0 },
  workingDays: { type: Number, default: 0, min: 0 },
  presentDays: { type: Number, default: 0, min: 0 },
  absentDays: { type: Number, default: 0, min: 0 },
  leaveDays: { type: Number, default: 0, min: 0 },
  paidLeaveAllowance: { type: Number, default: 4, min: 0 },
  unpaidLeaveDays: { type: Number, default: 0, min: 0 },
  halfDays: { type: Number, default: 0, min: 0 },
  lateEntries: { type: Number, default: 0, min: 0 },
  overtimeHours: { type: Number, default: 0, min: 0 },
  shortHours: { type: Number, default: 0, min: 0 },
  deductions: { type: Number, default: 0, min: 0 },
  deductionBreakdown: { type: deductionSchema, default: () => ({}) },
  netSalary: { type: Number, default: 0, min: 0 },
  paymentDate: { type: Date, default: null },
  remarks: { type: String, default: '', trim: true },
  calculationNotes: [{ type: String }],
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  generatedAt: { type: Date, default: null },
  status: { type: String, enum: ['Draft', 'Pending', 'Processed', 'Paid'], default: 'Pending' }
}, { timestamps: true });

salarySchema.index({ employeeId: 1, month: 1 }, { unique: true });

export default mongoose.model('Salary', salarySchema);
