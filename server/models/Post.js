import mongoose from 'mongoose';

const { Schema } = mongoose;

const postSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    imageUrl: { type: String, required: true },
    imagePublicId: { type: String, required: true },
    caption: { type: String, trim: true, maxlength: [500, 'Caption must be 500 characters or fewer'], default: '' },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['active', 'removed'], default: 'active' },
  },
  { timestamps: true }
);

// Feed and profile queries (NFR-02)
postSchema.index({ status: 1, createdAt: -1 });
postSchema.index({ user: 1, status: 1, createdAt: -1 });

export default mongoose.model('Post', postSchema);
