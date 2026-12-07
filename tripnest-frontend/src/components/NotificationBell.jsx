import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { getNotifications, markAsRead, markAllRead } from '../services/notification.service';
import { getMembers, acceptInvite, declineInvite } from '../services/collaboration.service';

const TYPE_ICONS = {
  TRIP_REMINDER: '🗓️',
  BUDGET_ALERT: '💸',
  GROUP_INVITE: '👥',
  ACTIVITY_REMINDER: '⏰',
  GENERAL: '🔔',
};

const POLL_INTERVAL = 30000; // 30 seconds

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [actionStates, setActionStates] = useState({}); // { [notificationId]: 'accepting' | 'declining' | 'success' | 'error' }
  const [actionErrors, setActionErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingIds, setMarkingIds] = useState([]);
  const dropdownRef = useRef(null);
  const intervalRef = useRef(null);
  const { currentUser } = useAuth();
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  const navigate = useNavigate();

  const load = useCallback(async (showLoading = false) => {
    if (!currentUser) {
      setNotifications([]);
      setError('');
      setLoading(false);
      return;
    }
    if (showLoading) setLoading(true);
    try {
      const result = await getNotifications();
      if (currentUserRef.current !== currentUser) return;
      if (!Array.isArray(result)) throw new Error('Notifications returned an invalid response.');
      setNotifications(result);
      setError('');
    } catch (requestError) {
      if (currentUserRef.current !== currentUser) return;
      setError(requestError.response?.data?.message || requestError.message || 'Could not load notifications.');
    } finally {
      if (showLoading && currentUserRef.current === currentUser) setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      setLoading(false);
      return undefined;
    }
    load(true);
    intervalRef.current = setInterval(() => load(), POLL_INTERVAL);
    return () => clearInterval(intervalRef.current);
  }, [currentUser, load]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id) => {
    setError('');
    setMarkingIds((previous) => [...previous, id]);
    try {
      const updated = await markAsRead(id);
      if (!updated || updated.read !== true) throw new Error('The notification was not marked as read.');
      setNotifications((previous) => previous.map((n) => (n.id === id ? updated : n)));
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not mark this notification as read.');
    } finally {
      setMarkingIds((previous) => previous.filter((notificationId) => notificationId !== id));
    }
  };

  const handleAcceptInvite = async (e, notification) => {
    e.stopPropagation();
    const notificationId = notification.id;
    const tripId = notification.referenceId;
    if (!tripId || !currentUser) {
      setActionErrors((prev) => ({ ...prev, [notificationId]: 'The trip invite is missing its trip or user reference.' }));
      return;
    }

    setActionStates((prev) => ({ ...prev, [notificationId]: 'accepting' }));
    setActionErrors((prev) => ({ ...prev, [notificationId]: '' }));
    try {
      const members = await getMembers(tripId);
      const myMemberRecord = members.find((m) => String(m.userId) === String(currentUser.id));

      if (!myMemberRecord) {
        throw new Error('You are not listed as a collaborator on this trip.');
      }

      if (myMemberRecord.status === 'PENDING') {
        await acceptInvite(tripId, myMemberRecord.id);
      } else if (myMemberRecord.status !== 'ACCEPTED') {
        throw new Error('This trip invite is no longer pending.');
      }

      await handleMarkRead(notificationId);
      setActionStates((prev) => ({ ...prev, [notificationId]: 'success' }));
      
      setOpen(false);
      navigate(`/trips/${tripId}`);
      if (window.location.pathname === `/trips/${tripId}`) {
        window.location.reload();
      }
    } catch (err) {
      setActionStates((prev) => ({ ...prev, [notificationId]: null }));
      setActionErrors((prev) => ({
        ...prev,
        [notificationId]: err.response?.data?.message || err.message || 'Could not accept this trip invite.',
      }));
    }
  };

  const handleDeclineInvite = async (e, notification) => {
    e.stopPropagation();
    const notificationId = notification.id;
    const tripId = notification.referenceId;
    if (!tripId || !currentUser) {
      setActionErrors((prev) => ({ ...prev, [notificationId]: 'The trip invite is missing its trip or user reference.' }));
      return;
    }

    setActionStates((prev) => ({ ...prev, [notificationId]: 'declining' }));
    setActionErrors((prev) => ({ ...prev, [notificationId]: '' }));
    try {
      const members = await getMembers(tripId);
      const myMemberRecord = members.find((m) => String(m.userId) === String(currentUser.id));

      if (!myMemberRecord) {
        throw new Error("You are not listed as a collaborator on this trip.");
      }

      if (myMemberRecord.status === 'PENDING') {
        await declineInvite(tripId, myMemberRecord.id);
      } else if (myMemberRecord.status !== 'DECLINED') {
        throw new Error('This trip invite is no longer pending.');
      }

      await handleMarkRead(notificationId);
      setActionStates((prev) => ({ ...prev, [notificationId]: 'success' }));
    } catch (err) {
      setActionStates((prev) => ({ ...prev, [notificationId]: null }));
      setActionErrors((prev) => ({
        ...prev,
        [notificationId]: err.response?.data?.message || err.message || 'Could not decline this trip invite.',
      }));
    }
  };

  const handleMarkAllRead = async () => {
    setError('');
    setMarkingAll(true);
    try {
      await markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not mark notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return 'Time unavailable';
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString('en-IN');
  };

  return (
    <div className="notification-bell" ref={dropdownRef}>
      <button
        type="button"
        className="notification-bell__btn"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        aria-expanded={open}
        aria-controls="notification-dropdown"
        id="notification-bell-btn"
      >
        🔔
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notification-dropdown" id="notification-dropdown">
          <div className="notification-dropdown__header">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <button className="mark-all-btn" onClick={handleMarkAllRead} disabled={markingAll}>
                {markingAll ? 'Marking…' : 'Mark all read'}
              </button>
            )}
          </div>
          {error && (
            <div className="notification-load-error" role="alert">
              <span>{error}</span>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => load(true)}>Retry</button>
            </div>
          )}
          <div className="notification-dropdown__list">
            {loading ? (
              <div className="notification-empty" role="status">Loading notifications…</div>
            ) : notifications.length === 0 && !error ? (
              <div className="notification-empty">No notifications yet</div>
            ) : (
              notifications.slice(0, 15).map((n) => (
                <div
                  key={n.id}
                  className={`notification-item ${!n.read ? 'notification-item--unread' : ''}`}
                >
                  <span className="notification-item__icon">{TYPE_ICONS[n.type] || '🔔'}</span>
                  <div className="notification-item__body">
                    <div className="notification-item__title">{n.title}</div>
                    <div className="notification-item__msg">{n.message}</div>
                    <div className="notification-item__time">{formatTime(n.createdAt)}</div>
                    {!n.read && (
                      <button
                        type="button"
                        className="notification-mark-read"
                        onClick={() => handleMarkRead(n.id)}
                        disabled={markingIds.includes(n.id)}
                      >
                        {markingIds.includes(n.id) ? 'Marking…' : 'Mark as read'}
                      </button>
                    )}
                    {n.type === 'GROUP_INVITE' && !n.read && (
                      <div className="notification-actions" onClick={(e) => e.stopPropagation()}>
                        {actionStates[n.id] === 'accepting' && <span className="action-loading">Accepting...</span>}
                        {actionStates[n.id] === 'declining' && <span className="action-loading">Declining...</span>}
                        {actionStates[n.id] === 'success' && <span className="action-success">✓ Handled</span>}
                        {actionErrors[n.id] && <span className="action-error" role="alert">{actionErrors[n.id]}</span>}
                        {!actionStates[n.id] && !actionErrors[n.id] && (
                          <>
                            <button
                              className="btn btn-sm btn-primary notification-action-btn notification-action-btn--accept"
                              onClick={(e) => handleAcceptInvite(e, n)}
                            >
                              Accept
                            </button>
                            <button
                              className="btn btn-sm btn-outline notification-action-btn notification-action-btn--decline"
                              onClick={(e) => handleDeclineInvite(e, n)}
                            >
                              Decline
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  {!n.read && <span className="notification-dot" />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
