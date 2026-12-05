import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { AUTHOR_FIELDS } from '../utils/postHelpers.js';
import { notify } from '../utils/notify.js';

// POST /api/comments { post, text } (FR-06, AC-04)
export async function createComment(req, res) {
  const { post: postId, text } = req.body;
  const post = await Post.findOne({ _id: postId, status: 'active' }).select('user');
  if (!post) throw new ApiError(404, 'Post not found');

  const created = await Comment.create({ user: req.user._id, post: post._id, text });
  const comment = (await created.populate('user', AUTHOR_FIELDS)).toObject();
  await notify({ recipient: post.user, sender: req.user._id, type: 'comment', post: post._id });
  const commentCount = await Comment.countDocuments({ post: post._id });
  return sendSuccess(res, { comment, commentCount }, 'Comment added', 201);
}

// GET /api/comments/:postId - oldest first
export async function getComments(req, res) {
  const post = await Post.exists({ _id: req.params.postId, status: 'active' });
  if (!post) throw new ApiError(404, 'Post not found');
  const comments = await Comment.find({ post: req.params.postId })
    .sort({ createdAt: 1 })
    .limit(200)
    .populate('user', AUTHOR_FIELDS)
    .lean();
  return sendSuccess(res, { comments, total: comments.length });
}

// DELETE /api/comments/:id
// Allowed for: the comment's author, the owner of the post it is on, or an admin (any post).
export async function deleteComment(req, res) {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw new ApiError(404, 'Comment not found');
  const post = await Post.findById(comment.post).select('user');

  const me = String(req.user._id);
  const isAuthor = String(comment.user) === me;
  const isPostOwner = Boolean(post) && String(post.user) === me;
  const isAdmin = req.user.role === 'admin';
  if (!isAuthor && !isPostOwner && !isAdmin) {
    throw new ApiError(403, 'You can only delete your own comments or comments on your own posts');
  }

  await comment.deleteOne();

  // Admin moderation: tell the post owner. Nobody else is notified (not the commenter, and not
  // when the author or the post owner deletes a comment themselves).
  if (isAdmin && !isAuthor && !isPostOwner && post) {
    await notify({ recipient: post.user, sender: req.user._id, type: 'comment_removed', post: post._id, commentText: comment.text.slice(0, 100) });
  }
  const commentCount = await Comment.countDocuments({ post: comment.post });
  return sendSuccess(res, { commentCount }, 'Comment deleted');
}
