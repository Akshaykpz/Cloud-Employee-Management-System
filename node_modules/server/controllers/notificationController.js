import Notification from '../models/Notification.js';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { addClient, removeClient } from '../services/sseService.js';

export const notificationController = {
  /**
   * SSE streaming endpoint.
   * EventSource cannot send custom headers, so we accept the JWT via query param.
   * GET /api/notifications/stream?token=<jwt>
   */
  streamNotifications: async (req, res) => {
    const token = req.query.token;
    if (!token) {
      return res.status(401).json({ message: 'Authentication token is required' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
    } catch {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    const user = await User.findById(decoded.id);
    if (!user || user.status === 'Disabled') {
      return res.status(401).json({ message: 'User not found or disabled' });
    }

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable proxy buffering (nginx)
    res.flushHeaders();

    // Register this connection
    const userId = String(user._id);
    addClient(userId, res);

    // Send initial "connected" ping so the client knows the stream is alive
    res.write(`event: connected\ndata: ${JSON.stringify({ userId, role: user.role })}\n\n`);

    // Heartbeat every 25s to prevent proxy timeouts
    const heartbeat = setInterval(() => {
      try {
        res.write(`: heartbeat\n\n`);
      } catch {
        clearInterval(heartbeat);
      }
    }, 25000);

    // Clean up on disconnect
    req.on('close', () => {
      clearInterval(heartbeat);
      removeClient(userId, res);
    });
  },

  getMyNotifications: async (req, res) => {
    try {
      const notifications = await Notification.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(Number(req.query.limit) || 30);
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch notifications', error: error.message });
    }
  },

  getUnreadCount: async (req, res) => {
    try {
      const count = await Notification.countDocuments({ userId: req.user._id, readAt: null });
      res.json({ count });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch unread count', error: error.message });
    }
  },

  markRead: async (req, res) => {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { readAt: new Date() },
        { new: true }
      );

      if (!notification) {
        return res.status(404).json({ message: 'Notification not found' });
      }

      res.json(notification);
    } catch (error) {
      res.status(500).json({ message: 'Failed to update notification', error: error.message });
    }
  },

  markAllRead: async (req, res) => {
    try {
      await Notification.updateMany({ userId: req.user._id, readAt: null }, { readAt: new Date() });
      res.json({ message: 'Notifications marked as read' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to update notifications', error: error.message });
    }
  }
};
