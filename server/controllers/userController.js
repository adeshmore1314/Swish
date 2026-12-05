import User from '../models/User.js';
import Post from '../models/Post.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { getPagination, sliceHasMore } from '../utils/pagination.js';
import { AUTHOR_FIELDS, withCommentCounts } from '../utils/postHelpers.js';
import { userJson, selfJson } from '../utils/userHelpers.js';
import { assertRealImage, uploadImage } from '../utils/imageUpload.js';
import { notify } from '../utils/notify.js';

const followingSet = (user) => new Set(user.following.map(String));
const followersSet = (user) => new Set(user.followers.map(String));

// GET /api/users/:id (FR-02)
export async function getUser(req, res) {
  const user = await User.findById(req.params.id);
  if (!user || (user.verificationStatus !== 'verified' && req.user.role !== 'admin')) throw new ApiError(404, 'User not found');
  const postsCount = await Post.countDocuments({ user: user._id, status: 'active' });
  return sendSuccess(res, { user: { ...userJson(user, followingSet(req.user), followersSet(req.user)), postsCount } });
}

// PUT /api/users/profile (FR-02) - multipart: name, bio, department, year, profilePhoto (file)
export async function updateProfile(req, res) {
  const updates = {};
  for (const key of ['name', 'bio', 'department', 'year']) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  if (req.user.role !== 'student') updates.year = '';
  if (req.file) {
    assertRealImage(req.file);
    const result = await uploadImage(req.file.buffer, 'swish/avatars', [
      { width: 400, height: 400, crop: 'fill', gravity: 'auto' },
    ]);
    updates.profilePhoto = result.secure_url;
  }
  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true });
  return sendSuccess(res, { user: selfJson(user) }, 'Profile updated');
}

// GET /api/users/:id/posts
export async function getUserPosts(req, res) {
  const { page, limit, skip } = getPagination(req.query, 12, 30);
  const docs = await Post.find({ user: req.params.id, status: 'active' })
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('user', AUTHOR_FIELDS)
    .lean();
  const { items, hasMore } = sliceHasMore(docs, limit);
  return sendSuccess(res, { posts: await withCommentCounts(items), page, hasMore });
}

// POST /api/users/:id/follow (FR-07, AC-05) - updates BOTH users atomically-ish with $addToSet
export async function follow(req, res) {
  const targetId = req.params.id;
  if (String(req.user._id) === targetId) throw new ApiError(400, 'You cannot follow yourself');
  const target = await User.findOne({ _id: targetId, verificationStatus: 'verified' }).select('_id');
  if (!target) throw new ApiError(404, 'User not found');

  await Promise.all([
    User.updateOne({ _id: req.user._id }, { $addToSet: { following: target._id } }),
    User.updateOne({ _id: target._id }, { $addToSet: { followers: req.user._id } }),
  ]);
  await notify({ recipient: target._id, sender: req.user._id, type: 'follow' });
  const updated = await User.findById(target._id).select('followers');
  return sendSuccess(res, { isFollowing: true, followersCount: updated.followers.length }, 'Followed');
}

// DELETE /api/users/:id/follow
export async function unfollow(req, res) {
  const targetId = req.params.id;
  if (String(req.user._id) === targetId) throw new ApiError(400, 'You cannot unfollow yourself');
  const target = await User.findById(targetId).select('_id');
  if (!target) throw new ApiError(404, 'User not found');

  await Promise.all([
    User.updateOne({ _id: req.user._id }, { $pull: { following: target._id } }),
    User.updateOne({ _id: target._id }, { $pull: { followers: req.user._id } }),
  ]);
  const updated = await User.findById(target._id).select('followers');
  return sendSuccess(res, { isFollowing: false, followersCount: updated.followers.length }, 'Unfollowed');
}

async function listRelation(req, res, field) {
  const user = await User.findById(req.params.id).select(field);
  if (!user) throw new ApiError(404, 'User not found');
  const ids = user[field].slice(-100).reverse(); // newest first, capped for performance
  const users = await User.find({ _id: { $in: ids }, verificationStatus: 'verified' }).select(
    'name profilePhoto department year role verificationStatus followers following'
  );
  const meFollowing = followingSet(req.user);
  const meFollowers = followersSet(req.user);
  const order = new Map(ids.map((id, i) => [String(id), i]));
  users.sort((a, b) => order.get(String(a._id)) - order.get(String(b._id)));
  return sendSuccess(res, { users: users.map((u) => userJson(u, meFollowing, meFollowers)) });
}

// GET /api/users/:id/followers and /following
export const getFollowers = (req, res) => listRelation(req, res, 'followers');
export const getFollowing = (req, res) => listRelation(req, res, 'following');
