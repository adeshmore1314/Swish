import Report from '../models/Report.js';
import Post from '../models/Post.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';

// POST /api/reports { post, reason } (FR-09)
export async function createReport(req, res) {
  const { post: postId, reason } = req.body;
  const post = await Post.findOne({ _id: postId, status: 'active' }).select('user');
  if (!post) throw new ApiError(404, 'Post not found');
  if (String(post.user) === String(req.user._id)) throw new ApiError(400, 'You cannot report your own post');
  if (await Report.exists({ reporter: req.user._id, post: post._id, status: 'open' })) {
    throw new ApiError(409, 'You have already reported this post');
  }
  const report = await Report.create({ reporter: req.user._id, post: post._id, reason });
  return sendSuccess(res, { report: { _id: report._id, status: report.status } }, 'Report submitted. Thank you.', 201);
}
