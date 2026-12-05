import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import Report from '../models/Report.js';
import Notification from '../models/Notification.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { getPagination, sliceHasMore } from '../utils/pagination.js';
import { AUTHOR_FIELDS, withCommentCounts } from '../utils/postHelpers.js';
import { assertRealImage, uploadImage, deleteImage } from '../utils/imageUpload.js';
import { notify } from '../utils/notify.js';

// POST /api/posts (FR-03, FR-11) - multipart: image (file), caption
export async function createPost(req, res) {
  assertRealImage(req.file);
  const result = await uploadImage(req.file.buffer, 'swish/posts', [{ width: 1600, crop: 'limit' }]);
  let post;
  try {
    post = await Post.create({
      user: req.user._id,
      imageUrl: result.secure_url,
      imagePublicId: result.public_id,
      caption: req.body.caption || '',
    });
  } catch (err) {
    await deleteImage(result.public_id); // do not leave orphaned uploads
    throw err;
  }
  const populated = (await post.populate('user', AUTHOR_FIELDS)).toObject();
  populated.commentCount = 0;
  return sendSuccess(res, { post: populated }, 'Post published', 201);
}

// GET /api/posts?scope=network|campus&page=1 (FR-04) newest first.
// "network" = your posts + people you follow. "campus" = everyone verified.
export async function getFeed(req, res) {
  const { page, limit, skip } = getPagination(req.query, 10, 30);
  const filter = { status: 'active' };
  if (req.query.scope !== 'campus') filter.user = { $in: [req.user._id, ...req.user.following] };

  const docs = await Post.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('user', AUTHOR_FIELDS)
    .lean();
  const { items, hasMore } = sliceHasMore(docs, limit);
  return sendSuccess(res, { posts: await withCommentCounts(items), page, hasMore });
}

// GET /api/posts/:id
export async function getPost(req, res) {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') filter.status = 'active';
  const doc = await Post.findOne(filter).populate('user', AUTHOR_FIELDS).lean();
  if (!doc) throw new ApiError(404, 'Post not found');
  const [post] = await withCommentCounts([doc]);
  return sendSuccess(res, { post });
}

// PUT /api/posts/:id - owner edits caption
export async function updatePost(req, res) {
  const post = await Post.findOne({ _id: req.params.id, status: 'active' });
  if (!post) throw new ApiError(404, 'Post not found');
  if (String(post.user) !== String(req.user._id)) throw new ApiError(403, 'You can only edit your own posts');
  post.caption = req.body.caption;
  await post.save();
  return sendSuccess(res, { post: { _id: post._id, caption: post.caption } }, 'Post updated');
}

// DELETE /api/posts/:id - owner deletes permanently; admin removes (soft) and closes open reports
export async function deletePost(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');
  const isOwner = String(post.user) === String(req.user._id);

  if (isOwner) {
    await Promise.all([
      Comment.deleteMany({ post: post._id }),
      Report.deleteMany({ post: post._id }),
      Notification.deleteMany({ post: post._id }),
      post.deleteOne(),
    ]);
    await deleteImage(post.imagePublicId);
    return sendSuccess(res, null, 'Post deleted');
  }
  if (req.user.role !== 'admin') throw new ApiError(403, 'You can only delete your own posts');

  post.status = 'removed';
  await post.save();
  await Report.updateMany({ post: post._id, status: 'open' }, { status: 'removed', reviewedBy: req.user._id });
  return sendSuccess(res, null, 'Post removed');
}

// POST /api/posts/:id/like - toggles like/unlike (FR-05, AC-03). $addToSet prevents duplicates.
export async function toggleLike(req, res) {
  const post = await Post.findOne({ _id: req.params.id, status: 'active' }).select('user likes');
  if (!post) throw new ApiError(404, 'Post not found');

  const liked = post.likes.some((id) => id.equals(req.user._id));
  const update = liked ? { $pull: { likes: req.user._id } } : { $addToSet: { likes: req.user._id } };
  const updated = await Post.findByIdAndUpdate(post._id, update, { new: true }).select('likes');

  if (!liked) await notify({ recipient: post.user, sender: req.user._id, type: 'like', post: post._id });
  return sendSuccess(res, { liked: !liked, likes: updated.likes, likesCount: updated.likes.length });
}
