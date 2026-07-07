import Employee from '../models/Employee.js';
import Profile from '../models/Profile.js';
import User from '../models/User.js';
import { ensureEmployeeForUser } from '../services/employeeService.js';
import { createNotification } from '../services/notificationService.js';
import { isEmail, normalizeEmail, pickDefined } from '../utils/validators.js';

const editableFields = [
  'phone',
  'mobile',
  'department',
  'designation',
  'profileImage',
  'bio',
  'address',
  'city',
  'country',
  'dateOfBirth',
  'emergencyContact',
  'bankDetails',
  'aadhaar',
  'pan'
];

const buildProfile = async (user, employee) => {
  const profile = await Profile.findOneAndUpdate(
    { userId: user._id },
    {
      $setOnInsert: {
        userId: user._id,
        employeeId: employee?._id || null,
        phone: employee?.phone || '',
        mobile: employee?.mobile || '',
        department: employee?.department || 'General',
        designation: employee?.designation || '',
        address: employee?.address || '',
        emergencyContact: employee?.emergencyContact || {},
        bankDetails: employee?.bankDetails || {},
        aadhaar: employee?.aadhaar || '',
        pan: employee?.pan || '',
        profileImage: employee?.profilePhoto || ''
      }
    },
    { upsert: true, new: true }
  );

  return profile;
};

const syncProfileToEmployee = async (user, employee, body, isAdmin = false) => {
  const payload = pickDefined(body, editableFields);
  if (body.name !== undefined) payload.name = body.name?.trim();

  if (body.email !== undefined) {
    const email = normalizeEmail(body.email);
    if (!isEmail(email)) throw new Error('Enter a valid email address');

    const [existingUser, existingEmployee] = await Promise.all([
      User.findOne({ email, _id: { $ne: user._id } }),
      Employee.findOne({ email, _id: { $ne: employee._id }, status: { $ne: 'Deleted' } })
    ]);

    if (existingUser || existingEmployee) throw new Error('Another account already uses this email');
    payload.email = email;
  }

  const profileData = pickDefined(body, editableFields);
  if (profileData.profileImage) profileData.profileImage = profileData.profileImage;

  const profile = await Profile.findOneAndUpdate(
    { userId: user._id },
    {
      ...profileData,
      userId: user._id,
      employeeId: employee._id
    },
    { upsert: true, new: true, runValidators: true }
  );

  const employeeUpdate = {};
  ['name', 'email', 'phone', 'mobile', 'department', 'designation', 'address', 'emergencyContact', 'bankDetails', 'aadhaar', 'pan'].forEach((field) => {
    if (payload[field] !== undefined) employeeUpdate[field] = payload[field];
  });
  if (payload.profileImage !== undefined) employeeUpdate.profilePhoto = payload.profileImage;

  if (Object.keys(employeeUpdate).length) {
    Object.assign(employee, employeeUpdate);
    if (!isAdmin) {
      employee.role = employee.role;
    }
    await employee.save();
  }

  const userUpdate = {};
  if (payload.name !== undefined) userUpdate.name = payload.name;
  if (payload.email !== undefined) userUpdate.email = payload.email;
  if (Object.keys(userUpdate).length) await User.findByIdAndUpdate(user._id, userUpdate);

  return profile;
};

export const profileController = {
  getProfile: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const profile = await buildProfile(req.user, employee);
      res.json({ profile, employee });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch profile', error: error.message });
    }
  },

  updateProfile: async (req, res) => {
    try {
      const employee = await ensureEmployeeForUser(req.user);
      const profile = await syncProfileToEmployee(req.user, employee, req.body, false);

      await createNotification({
        userId: req.user._id,
        employeeId: employee._id,
        type: 'Profile Updated',
        title: 'Profile updated',
        message: 'Your profile details were updated successfully.'
      });

      res.json({ message: 'Profile updated successfully', profile });
    } catch (error) {
      const status = error.message.includes('email') || error.message.includes('account') ? 400 : 500;
      res.status(status).json({ message: error.message || 'Failed to update profile' });
    }
  },

  getEmployeeProfile: async (req, res) => {
    try {
      const employee = await Employee.findById(req.params.employeeId);
      if (!employee || employee.status === 'Deleted') {
        return res.status(404).json({ message: 'Employee not found' });
      }

      const user = employee.userId ? await User.findById(employee.userId) : null;
      const profile = user ? await buildProfile(user, employee) : null;
      res.json({ employee, profile });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch employee profile', error: error.message });
    }
  },

  updateEmployeeProfile: async (req, res) => {
    try {
      const employee = await Employee.findById(req.params.employeeId);
      if (!employee || employee.status === 'Deleted' || !employee.userId) {
        return res.status(404).json({ message: 'Employee not found' });
      }

      const user = await User.findById(employee.userId);
      const profile = await syncProfileToEmployee(user, employee, req.body, true);
      res.json({ message: 'Employee profile updated successfully', profile });
    } catch (error) {
      const status = error.message.includes('email') || error.message.includes('account') ? 400 : 500;
      res.status(status).json({ message: error.message || 'Failed to update employee profile' });
    }
  }
};
