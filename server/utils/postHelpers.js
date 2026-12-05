import Comment from '../models/Comment.js';

// Fields of the author that are safe to send with a post/comment.
export const AUTHOR_FIELDS = 'name profilePhoto department year role verificationStatus';

// Adds commentCount to plain (lean) post objects using one aggregate query.
export async function withCommentCounts(posts) {
  if (!posts.length) return posts;
  const counts = await Comment.aggregate([
    { $match: { post: { $in: posts.map((p) => p._id) } } },
    { $group: { _id: '$post', n: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  return posts.map((p) => ({ ...p, commentCount: map.get(String(p._id)) || 0 }));
}
