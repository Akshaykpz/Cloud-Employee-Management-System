import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'employee'], default: 'employee' },
  status: { type: String, enum: ['Active', 'Disabled'], default: 'Active' },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  rememberLogin: { type: Boolean, default: false },
  sessionVersion: { type: Number, default: 0 },
  forcePasswordReset: { type: Boolean, default: false },
  lastLoginAt: { type: Date, default: null },
  passwordChangedAt: { type: Date, default: null }
}, { timestamps: true });

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    status: this.status,
    employeeId: this.employeeId,
    rememberLogin: this.rememberLogin,
    forcePasswordReset: this.forcePasswordReset
  };
};

export default mongoose.model('User', userSchema);
