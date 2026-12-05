import mongoose from 'mongoose';

const { Schema } = mongoose;

const reportSchema = new Schema(
  {
    reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    post: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
    reason: { type: String, required: [true, 'Please give a reason'], trim: true, minlength: 3, maxlength: 300 },
    status: { type: String, enum: ['open', 'kept', 'removed'], default: 'open' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ post: 1 });
// A user can only have one open report per post.
reportSchema.index({ reporter: 1, post: 1 }, { unique: true, partialFilterExpression: { status: 'open' } });

export default mongoose.model('Report', reportSchema);
