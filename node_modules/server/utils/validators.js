import mongoose from 'mongoose';

export const isEmail = (value = '') => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const normalizeEmail = (value = '') => value.trim().toLowerCase();

export const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

export const pickDefined = (source, fields) => fields.reduce((acc, field) => {
  if (source[field] !== undefined) acc[field] = source[field];
  return acc;
}, {});

export const sendValidationError = (res, message, details = null) => {
  const payload = details ? { message, details } : { message };
  return res.status(400).json(payload);
};

export const parseNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
};
