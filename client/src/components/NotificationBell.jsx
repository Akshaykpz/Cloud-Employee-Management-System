import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../services/notificationService.jsx';
import { getStoredUser } from '../services/auth';


/** Returns a short relative time string, e.g. "2m ago", "3h ago", "Yesterday" */
function relativeTime(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

/** Map notification type → accent color class */
function typeColor(type) {
  switch (type) {
    case 'Leave Approved': return '#16a34a';
    case 'Leave Rejected': return '#dc2626';
    case 'Leave Requested': return '#2563eb';
    case 'Salary Generated': return '#9333ea';
    case 'Document Verified': return '#0891b2';
    case 'Document Rejected': return '#ea580c';
    default: return '#6b7280';
  }
}

/** Icon paths for each notification type */
function TypeIcon({ type }) {
  const color = typeColor(type);
  const paths = {
    'Leave Approved': (
      <>
        <path d="M20 6 9 17l-5-5" />
      </>
    ),
    'Leave Rejected': (
      <>
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </>
    ),
    'Leave Requested': (
      <>
        <rect x="3" y="4" width="18" height="17" rx="3" />
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <path d="M3 10h18" />
      </>
    ),
    'Salary Generated': (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M3 10h18" />
        <path d="M7 15h3" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ width: 14, height: 14, flexShrink: 0 }}
      aria-hidden="true"
    >
      {paths[type] || (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4" />
          <path d="M12 16h.01" />
        </>
      )}
    </svg>
  );
}

/**
 * NotificationBell
 *
 * A bell icon button with an unread badge.
 * Clicking opens a dropdown panel listing recent notifications.
 * Clicking a leave notification navigates to /leaves.
 */
export default function NotificationBell({ variant = 'light' }) {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const buttonRef = useRef(null);
  const navigate = useNavigate();

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (!panelRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  const handleNotificationClick = async (notification) => {
    // Mark as read immediately (fire-and-forget)
    if (!notification.readAt) {
      markRead(notification._id);
    }
    setOpen(false);

    const role = getStoredUser()?.role;
    const { type } = notification;

    // Admin: 'Leave Requested' → admin leave list
    if (type === 'Leave Requested' && role === 'admin') {
      navigate('/leaves');
      return;
    }

    // Employee: approval/rejection status → employee leave list
    if ((type === 'Leave Approved' || type === 'Leave Rejected') && role === 'employee') {
      navigate('/leaves');
      return;
    }

    // Salary notification → salary page
    if (type === 'Salary Generated') {
      navigate('/salary');
      return;
    }

    // Document notifications → documents page
    if (type === 'Document Verified' || type === 'Document Rejected') {
      navigate('/documents');
      return;
    }

    // Profile → settings/profile
    if (type === 'Profile Updated') {
      navigate('/settings/profile');
    }
  };

  // Styling based on parent layout variant
  const isDark = variant === 'dark';

  const btnStyle = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 38,
    height: 38,
    borderRadius: 10,
    border: isDark ? '1px solid rgba(255,255,255,0.15)' : '1px solid #e2e8f0',
    background: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
    cursor: 'pointer',
    transition: 'background 0.15s, border-color 0.15s, transform 0.1s',
    flexShrink: 0,
  };

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      {/* Bell button */}
      <button
        ref={buttonRef}
        type="button"
        id="notification-bell-btn"
        aria-label={`Notifications${unreadCount ? ` — ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        style={btnStyle}
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.15)' : '#f1f5f9';
          e.currentTarget.style.transform = 'scale(1.05)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.08)' : '#ffffff';
          e.currentTarget.style.transform = 'scale(1)';
        }}
      >
        {/* Bell SVG */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke={isDark ? '#e2e8f0' : '#475569'}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ width: 18, height: 18 }}
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {/* Unread badge */}
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              minWidth: 18,
              height: 18,
              borderRadius: 9,
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              color: '#fff',
              fontSize: 10,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 4px',
              border: '2px solid white',
              boxShadow: '0 1px 4px rgba(220,38,38,0.4)',
              animation: 'notif-pop 0.2s ease-out',
              lineHeight: 1,
            }}
            aria-hidden="true"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <div
          ref={panelRef}
          id="notification-panel"
          role="dialog"
          aria-label="Notifications"
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            right: 0,
            width: 360,
            maxWidth: 'calc(100vw - 24px)',
            borderRadius: 14,
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            boxShadow: '0 20px 60px rgba(0,0,0,0.12), 0 4px 16px rgba(0,0,0,0.08)',
            zIndex: 9999,
            overflow: 'hidden',
            animation: 'notif-slide-down 0.18s ease-out',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 16px 12px',
              borderBottom: '1px solid #f1f5f9',
              background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Notifications</span>
              {unreadCount > 0 && (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#dc2626',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: 20,
                    padding: '1px 7px',
                  }}
                >
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                id="mark-all-read-btn"
                onClick={markAllRead}
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#3b82f6',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '2px 6px',
                  borderRadius: 6,
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#eff6ff')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div style={{ maxHeight: 420, overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div
                style={{
                  padding: '40px 20px',
                  textAlign: 'center',
                  color: '#94a3b8',
                  fontSize: 13,
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  style={{ width: 36, height: 36, margin: '0 auto 10px', opacity: 0.4 }}
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <p style={{ fontWeight: 500, marginBottom: 4 }}>All caught up!</p>
                <p style={{ fontSize: 12 }}>No notifications yet.</p>
              </div>
            ) : (
              notifications.map((n) => {
                const isUnread = !n.readAt;
                const accentColor = typeColor(n.type);
                return (
                  <button
                    key={n._id}
                    type="button"
                    id={`notification-item-${n._id}`}
                    onClick={() => handleNotificationClick(n)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 12,
                      padding: '12px 16px',
                      background: isUnread ? '#fafcff' : '#ffffff',
                      border: 'none',
                      borderBottom: '1px solid #f8fafc',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'background 0.12s',
                      position: 'relative',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = isUnread ? '#fafcff' : '#ffffff')}
                  >
                    {/* Unread indicator stripe */}
                    {isUnread && (
                      <span
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: 3,
                          background: accentColor,
                          borderRadius: '0 2px 2px 0',
                        }}
                      />
                    )}

                    {/* Type icon bubble */}
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 32,
                        height: 32,
                        borderRadius: 10,
                        background: `${accentColor}14`,
                        border: `1px solid ${accentColor}28`,
                        flexShrink: 0,
                        marginTop: 1,
                      }}
                    >
                      <TypeIcon type={n.type} />
                    </span>

                    {/* Text content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: isUnread ? 600 : 500,
                          color: '#0f172a',
                          marginBottom: 2,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {n.title}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: '#64748b',
                          lineHeight: 1.5,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {n.message}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                        {relativeTime(n.createdAt)}
                      </div>
                    </div>

                    {/* Unread dot */}
                    {isUnread && (
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: accentColor,
                          flexShrink: 0,
                          marginTop: 6,
                          boxShadow: `0 0 0 2px ${accentColor}28`,
                        }}
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid #f1f5f9',
                textAlign: 'center',
                background: '#f8fafc',
              }}
            >
              <span style={{ fontSize: 12, color: '#94a3b8' }}>
                Showing {Math.min(notifications.length, 50)} notifications
              </span>
            </div>
          )}
        </div>
      )}

      {/* Inline keyframe animations */}
      <style>{`
        @keyframes notif-pop {
          0% { transform: scale(0.5); opacity: 0; }
          70% { transform: scale(1.15); }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes notif-slide-down {
          0% { opacity: 0; transform: translateY(-8px) scale(0.97); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
