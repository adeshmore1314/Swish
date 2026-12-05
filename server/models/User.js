import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['student', 'faculty', 'admin'], default: 'student' },
    department: { type: String, trim: true, maxlength: 80, default: '' },
    year: { type: String, trim: true, maxlength: 20, default: '' },
    bio: { type: String, trim: true, maxlength: 300, default: '' },
    profilePhoto: { type: String, default: '' },
    followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    verificationStatus: { type: String, enum: ['pending', 'verified', 'suspended'], default: 'pending' },

    // Password recovery (private: never sent to other users, see toJSON below)
    recoveryEmail: { type: String, lowercase: true, trim: true, default: '' },
    recoveryEmailVerified: { type: Boolean, default: false },
    recoveryVerifyTokenHash: { type: String, select: false },
    recoveryVerifyTokenExpires: { type: Date, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    passwordChangedAt: { type: Date }, // tokens issued before this are rejected
  },
  {
    timestamps: true,
    toJSON: {
      // Never expose secrets or private recovery data; send counts instead of large id arrays.
      // The account owner gets the masked recovery email through selfJson() in utils/userHelpers.js.
      transform(doc, ret) {
        ret.followersCount = ret.followers ? ret.followers.length : 0;
        ret.followingCount = ret.following ? ret.following.length : 0;
        delete ret.followers;
        delete ret.following;
        delete ret.passwordHash;
        delete ret.recoveryEmail;
        delete ret.recoveryEmailVerified;
        delete ret.recoveryVerifyTokenHash;
        delete ret.recoveryVerifyTokenExpires;
        delete ret.resetTokenHash;
        delete ret.resetTokenExpires;
        delete ret.passwordChangedAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ verificationStatus: 1, createdAt: -1 });
userSchema.index({ role: 1 });
userSchema.index({ resetTokenHash: 1 }, { sparse: true });
userSchema.index({ recoveryVerifyTokenHash: 1 }, { sparse: true });

export default mongoose.model('User', userSchema);
