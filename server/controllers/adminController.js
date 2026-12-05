import User from '../models/User.js';
import Post from '../models/Post.js';
import Report from '../models/Report.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { getPagination, sliceHasMore } from '../utils/pagination.js';
import { AUTHOR_FIELDS } from '../utils/postHelpers.js';
import { userJson } from '../utils/userHelpers.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/admin/stats
export async function getStats(req, res) {
  const [totalUsers, totalPosts, openReports, pendingVerifications] = await Promise.all([
    User.countDocuments(),
    Post.countDocuments({ status: 'active' }),
    Report.countDocuments({ status: 'open' }),
    User.countDocuments({ verificationStatus: 'pending' }),
  ]);
  return sendSuccess(res, { stats: { totalUsers, totalPosts, openReports, pendingVerifications } });
}

// GET /api/admin/users?status=&q=&page=
export async function listUsers(req, res) {
  const { page, limit, skip } = getPagination(req.query, 10, 50);
  const filter = {};
  if (['pending', 'verified', 'suspended'].includes(req.query.status)) filter.verificationStatus = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).slice(0, 50)), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const docs = await User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit + 1);
  const { items, hasMore } = sliceHasMore(docs, limit);
  return sendSuccess(res, { users: items.map((u) => userJson(u)), page, hasMore });
}

async function setStatus(req, res, status, message) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (status === 'suspended' && (user.role === 'admin' || user._id.equals(req.user._id))) {
    throw new ApiError(400, 'Administrators cannot be suspended');
  }
  user.verificationStatus = status;
  await user.save({ validateModifiedOnly: true });
  return sendSuccess(res, { user: userJson(user) }, message);
}

// PUT /api/admin/users/:id/verify  (also reinstates suspended users)
export const verifyUser = (req, res) => setStatus(req, res, 'verified', 'User verified');
// PUT /api/admin/users/:id/suspend
export const suspendUser = (req, res) => setStatus(req, res, 'suspended', 'User suspended');

// GET /api/admin/posts?status=active|removed&page=
export async function listPosts(req, res) {
  const { page, limit, skip } = getPagination(req.query, 10, 30);
  const filter = {};
  if (['active', 'removed'].includes(req.query.status)) filter.status = req.query.status;
  const docs = await Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit + 1).populate('user', AUTHOR_FIELDS).lean();
  const { items, hasMore } = sliceHasMore(docs, limit);
  return sendSuccess(res, { posts: items, page, hasMore });
}

// DELETE /api/admin/posts/:id  (soft remove: hidden from feed, kept for records)
export async function removePost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');
  post.status = 'removed';
  await post.save();
  await Report.updateMany({ post: post._id, status: 'open' }, { status: 'removed', reviewedBy: req.user._id });
  return sendSuccess(res, null, 'Post removed');
}

// GET /api/admin/reports?status=open|kept|removed&page=
export async function listReports(req, res) {
  const { page, limit, skip } = getPagination(req.query, 10, 30);
  const status = ['open', 'kept', 'removed'].includes(req.query.status) ? req.query.status : 'open';
  const docs = await Report.find({ status })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('reporter', 'name profilePhoto')
    .populate({ path: 'post', select: 'imageUrl caption status user', populate: { path: 'user', select: AUTHOR_FIELDS } })
    .lean();
  const { items, hasMore } = sliceHasMore(docs, limit);
  return sendSuccess(res, { reports: items, page, hasMore });
}

// PUT /api/admin/reports/:id { action: 'keep' | 'remove' } (FR-09, AC-06)
export async function reviewReport(req, res) {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found');
  if (report.status !== 'open') throw new ApiError(409, 'This report has already been reviewed');

  if (req.body.action === 'remove') {
    await Post.findByIdAndUpdate(report.post, { status: 'removed' });
    // close every open report on that post
    await Report.updateMany({ post: report.post, status: 'open' }, { status: 'removed', reviewedBy: req.user._id });
  } else {
    report.status = 'kept';
    report.reviewedBy = req.user._id;
    await report.save();
  }
  const fresh = await Report.findById(report._id).lean();
  return sendSuccess(res, { report: fresh }, req.body.action === 'remove' ? 'Post removed' : 'Report dismissed, post kept');
}
