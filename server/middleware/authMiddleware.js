import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Employee from '../models/Employee.js';

const getToken = (req) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return null;
};

export const authMiddleware = async (req, res, next) => {
  try {
    const token = getToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Authentication token is required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'Session user no longer exists' });
    }

    if (user.status === 'Disabled') {
      return res.status(403).json({ message: 'Account is disabled' });
    }

    if (decoded.sessionVersion !== undefined && decoded.sessionVersion !== user.sessionVersion) {
      return res.status(401).json({ message: 'Session has expired. Please login again.' });
    }

    const employee = await Employee.findOne({ $or: [{ userId: user._id }, { email: user.email }] });

    req.user = user;
    req.employee = employee;
    req.auth = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication is required' });
  }

  if (roles.length && !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'You do not have permission to perform this action' });
  }

  return next();
};

export const requireAdmin = requireRole('admin');
