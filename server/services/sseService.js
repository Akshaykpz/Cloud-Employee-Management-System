import User from '../models/User.js';

/**
 * Map<userId (string), Set<express.Response>>
 * Tracks every active SSE connection keyed by the user's MongoDB _id string.
 */
const clients = new Map();

/**
 * Register a new SSE response object for a user.
 * @param {string} userId
 * @param {import('express').Response} res
 */
export const addClient = (userId, res) => {
  const key = String(userId);
  if (!clients.has(key)) clients.set(key, new Set());
  clients.get(key).add(res);
};

/**
 * Remove an SSE response object (called when the connection closes).
 * @param {string} userId
 * @param {import('express').Response} res
 */
export const removeClient = (userId, res) => {
  const key = String(userId);
  const set = clients.get(key);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) clients.delete(key);
};

/**
 * Send an SSE event to all active connections for a specific user.
 * @param {string|object} userId  - Mongo ObjectId or its string representation
 * @param {{ type: string, data: object }} payload
 */
export const sendToUser = (userId, payload) => {
  const key = String(userId);
  const set = clients.get(key);
  if (!set || set.size === 0) return;

  const message = `event: ${payload.type}\ndata: ${JSON.stringify(payload.data)}\n\n`;
  for (const res of set) {
    try {
      res.write(message);
    } catch {
      // Connection already dropped; ignore
    }
  }
};

/**
 * Send an SSE event to all currently-connected admin users.
 * @param {{ type: string, data: object }} payload
 */
export const sendToAdmins = async (payload) => {
  try {
    // Find all admin user IDs that currently have open connections
    const connectedUserIds = [...clients.keys()];
    if (connectedUserIds.length === 0) return;

    const admins = await User.find({ _id: { $in: connectedUserIds }, role: 'admin' }).select('_id');
    for (const admin of admins) {
      sendToUser(admin._id, payload);
    }
  } catch (err) {
    console.error('[SSE] sendToAdmins error:', err.message);
  }
};

/**
 * Return the number of active SSE connections (for diagnostics).
 */
export const connectionCount = () => {
  let total = 0;
  for (const set of clients.values()) total += set.size;
  return total;
};
