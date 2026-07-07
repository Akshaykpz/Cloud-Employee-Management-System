import Notification from '../models/Notification.js';
import { sendToUser, sendToAdmins } from './sseService.js';

/**
 * Persist a notification to the database.
 * (Kept for backward compat with existing callers.)
 */
export const createNotification = async ({ userId, employeeId = null, type, title, message, metadata = null }) => {
  if (!userId || !type || !title || !message) return null;
  return Notification.create({ userId, employeeId, type, title, message, metadata });
};

/**
 * Persist a notification AND push it in real time via SSE.
 *
 * @param {object} opts
 * @param {string|object} opts.userId       – recipient user _id
 * @param {string|object} [opts.employeeId] – recipient employee _id (optional)
 * @param {string}        opts.type         – Notification type enum value
 * @param {string}        opts.title
 * @param {string}        opts.message
 * @param {object}        [opts.metadata]   – any extra data (e.g. { leaveId })
 * @param {'user'|'admins'} [opts.target]   – who to SSE-push: 'user' (default) or 'admins'
 */
export const createAndBroadcast = async ({
  userId,
  employeeId = null,
  type,
  title,
  message,
  metadata = null,
  target = 'user'
}) => {
  if (!userId || !type || !title || !message) return null;

  const notification = await Notification.create({ userId, employeeId, type, title, message, metadata });

  const ssePayload = {
    type: 'notification',
    data: {
      _id: notification._id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      metadata: notification.metadata,
      readAt: notification.readAt,
      createdAt: notification.createdAt
    }
  };

  if (target === 'admins') {
    // Fire-and-forget; don't block the HTTP response
    sendToAdmins(ssePayload).catch((err) => console.error('[SSE] broadcast to admins failed:', err.message));
  } else {
    sendToUser(userId, ssePayload);
  }

  return notification;
};
