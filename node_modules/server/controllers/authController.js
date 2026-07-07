import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Profile from '../models/Profile.js';
import { ensureEmployeeForUser, generateEmployeeCode } from '../services/employeeService.js';
import { isEmail, normalizeEmail } from '../utils/validators.js';

const tokenExpiry = (remember) => (remember ? '30d' : '8h');

const createToken = (user, remember = false) => jwt.sign(
  {
    id: user._id,
    role: user.role,
    sessionVersion: user.sessionVersion
  },
  process.env.JWT_SECRET || 'devsecret',
  { expiresIn: tokenExpiry(remember) }
);

const safeUser = (user, employee = null) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  employeeId: employee?._id || user.employeeId || null,
  employeeCode: employee?.employeeCode || null,
  rememberLogin: user.rememberLogin,
  forcePasswordReset: user.forcePasswordReset
});

const createProfileIfMissing = async (user, employee) => {
  await Profile.findOneAndUpdate(
    { userId: user._id },
    {
      $setOnInsert: {
        userId: user._id,
        employeeId: employee?._id || null,
        phone: employee?.phone || employee?.mobile || '',
        mobile: employee?.mobile || employee?.phone || '',
        department: employee?.department || 'General',
        designation: employee?.designation || '',
        address: employee?.address || '',
        emergencyContact: employee?.emergencyContact || {},
        bankDetails: employee?.bankDetails || {},
        aadhaar: employee?.aadhaar || '',
        pan: employee?.pan || ''
      }
    },
    { upsert: true, new: true }
  );
};

export const authController = {
  register: async (req, res) => {
    try {
      const { name, email, password, role = 'employee', remember = false, adminInviteCode } = req.body;
      const normalizedEmail = normalizeEmail(email);

      if (!name?.trim() || !normalizedEmail || !password) {
        return res.status(400).json({ message: 'Name, email and password are required' });
      }

      if (!isEmail(normalizedEmail)) {
        return res.status(400).json({ message: 'Enter a valid email address' });
      }

      if (password.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters' });
      }

      if (!['admin', 'employee'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role' });
      }

      const existingUser = await User.findOne({ email: normalizedEmail });
      const existingEmployee = await Employee.findOne({ email: normalizedEmail });
      if (existingUser || existingEmployee) {
        return res.status(409).json({ message: 'An account already exists for this email' });
      }

      const adminCount = await User.countDocuments({ role: 'admin' });
      const hasAdminInviteKey = Boolean(process.env.ADMIN_REGISTRATION_KEY);
      if (role === 'admin' && adminCount > 0 && (!hasAdminInviteKey || adminInviteCode !== process.env.ADMIN_REGISTRATION_KEY)) {
        return res.status(403).json({ message: 'Admin registration requires a valid invite key' });
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role,
        rememberLogin: Boolean(remember)
      });

      const employee = await Employee.create({
        userId: user._id,
        employeeCode: await generateEmployeeCode(),
        name: user.name,
        email: user.email,
        role: user.role,
        status: 'Active'
      });

      user.employeeId = employee._id;
      await user.save();
      await createProfileIfMissing(user, employee);

      res.status(201).json({
        message: 'User registered successfully',
        token: createToken(user, remember),
        expiresIn: tokenExpiry(remember),
        user: safeUser(user, employee)
      });
    } catch (error) {
      res.status(500).json({ message: 'Registration failed', error: error.message });
    }
  },

  login: async (req, res) => {
    try {
      const { email, password, remember = false } = req.body;
      const normalizedEmail = normalizeEmail(email);

      if (!normalizedEmail || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      const user = await User.findOne({ email: normalizedEmail }).select('+password');
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      if (user.status === 'Disabled') {
        return res.status(403).json({ message: 'This account is disabled' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      user.rememberLogin = Boolean(remember);
      user.lastLoginAt = new Date();
      await user.save();

      const employee = await ensureEmployeeForUser(user);
      await createProfileIfMissing(user, employee);

      res.json({
        message: 'Login successful',
        token: createToken(user, remember),
        expiresIn: tokenExpiry(remember),
        user: safeUser(user, employee)
      });
    } catch (error) {
      res.status(500).json({ message: 'Login failed', error: error.message });
    }
  },

  me: async (req, res) => {
    const employee = await ensureEmployeeForUser(req.user);
    res.json({ user: safeUser(req.user, employee), employee });
  },

  logout: async (req, res) => {
    res.json({ message: 'Logged out successfully' });
  },

  forgotPassword: async (req, res) => {
    res.json({ message: 'If this email exists, password reset instructions will be sent.' });
  },

  resetPassword: async (req, res) => {
    res.status(501).json({ message: 'Password reset email delivery is not configured yet' });
  }
};
