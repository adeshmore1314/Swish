import Post from '../models/Post.js';
import User from '../models/User.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AUTHOR_FIELDS, withCommentCounts } from '../utils/postHelpers.js';

// GET /api/explore (FR-08): trending posts (most liked, then newest) + suggested people
export async function getExplore(req, res) {
  const trendingRaw = await Post.aggregate([
    { $match: { status: 'active' } },
    { $addFields: { likesCount: { $size: '$likes' } } },
    { $sort: { likesCount: -1, createdAt: -1 } },
    { $limit: 12 },
  ]);
  await Post.populate(trendingRaw, { path: 'user', select: AUTHOR_FIELDS, options: { lean: true } });
  const trendingPosts = await withCommentCounts(trendingRaw);

  const suggestedUsers = await User.aggregate([
    { $match: { verificationStatus: 'verified', _id: { $nin: [req.user._id, ...req.user.following] } } },
    // People who already follow you come first, so "Follow back" suggestions are easy to find.
    { $addFields: { followersCount: { $size: '$followers' }, followsYou: { $in: ['$_id', [...req.user.followers]] } } },
    { $sort: { followsYou: -1, followersCount: -1, createdAt: -1 } },
    { $limit: 10 },
    { $project: { name: 1, profilePhoto: 1, department: 1, year: 1, role: 1, verificationStatus: 1, followersCount: 1, followsYou: 1 } },
  ]);

  return sendSuccess(res, {
    trendingPosts,
    suggestedUsers: suggestedUsers.map((u) => ({ ...u, isFollowing: false })),
  });
}
