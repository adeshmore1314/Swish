import Notification from '../models/Notification.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { getPagination, sliceHasMore } from '../utils/pagination.js';

// GET /api/notifications (FR-10)
export async function getNotifications(req, res) {
  const { page, limit, skip } = getPagination(req.query, 20, 50);
  const docs = await Notification.find({ recipient: req.user._id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('sender', 'name profilePhoto')
    .populate('post', 'imageUrl status')
    .lean();
  const { items, hasMore } = sliceHasMore(docs, limit);
  const unreadCount = await Notification.countDocuments({ recipient: req.user._id, read: false });
  // For "started following you" rows, say whether I already follow them back.
  const meFollowing = new Set(req.user.following.map(String));
  const notifications = items.map((n) => (n.type === 'follow' ? { ...n, senderIsFollowing: meFollowing.has(String(n.sender?._id)) } : n));
  return sendSuccess(res, { notifications, unreadCount, page, hasMore });
}

// GET /api/notifications/unread-count
export async function getUnreadCount(req, res) {
  const unreadCount = await Notification.countDocuments({ recipient: req.user._id, read: false });
  return sendSuccess(res, { unreadCount });
}

// PUT /api/notifications/:id/read
export async function markRead(req, res) {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { read: true }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  return sendSuccess(res, { notification: { _id: n._id, read: true } });
}

// PUT /api/notifications/read-all
export async function markAllRead(req, res) {
  await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
  return sendSuccess(res, { unreadCount: 0 }, 'All notifications marked as read');
}
