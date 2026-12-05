import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import Report from '../models/Report.js';
import Notification from '../models/Notification.js';

const reset = process.argv.includes('--reset');
const removeDemo = process.argv.includes('--remove-demo');
const name = (process.env.ADMIN_NAME || 'Swish Admin').trim();
const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';

if (!email || !email.includes('@')) {
  console.error('ADMIN_EMAIL is missing or invalid. Add it to server/.env');
  process.exit(1);
}
if (password.length < 10) {
  console.error('ADMIN_PASSWORD is missing or shorter than 10 characters. Add it to server/.env');
  process.exit(1);
}
if ((reset || removeDemo) && process.env.NODE_ENV === 'production') {
  console.error('Refusing to use --reset or --remove-demo in production.');
  process.exit(1);
}

function demoEmails() {
  const domains = new Set(
    (process.env.CAMPUS_EMAIL_DOMAINS || 'campus.edu').split(',').map((d) => d.trim().toLowerCase()).filter(Boolean)
  );
  domains.add('campus.edu');
  const locals = ['admin', 'aarav', 'diya', 'rohan', 'meera', 'kabir'];
  const list = [];
  for (const d of domains) for (const l of locals) list.push(`${l}@${d}`);
  return list.filter((e) => e !== email);
}

async function removeDemoData() {
  const users = await User.find({ email: { $in: demoEmails() } }).select('_id email');
  if (!users.length) {
    console.log('No demo accounts found. Nothing to remove.');
    return;
  }
  const ids = users.map((u) => u._id);
  const postIds = (await Post.find({ user: { $in: ids } }).select('_id')).map((p) => p._id);

  const c = await Comment.deleteMany({ $or: [{ user: { $in: ids } }, { post: { $in: postIds } }] });
  const r = await Report.deleteMany({ $or: [{ reporter: { $in: ids } }, { post: { $in: postIds } }] });
  const n = await Notification.deleteMany({
    $or: [{ recipient: { $in: ids } }, { sender: { $in: ids } }, { post: { $in: postIds } }],
  });
  const p = await Post.deleteMany({ _id: { $in: postIds } });
  await Post.updateMany({}, { $pull: { likes: { $in: ids } } });
  await Report.updateMany({ reviewedBy: { $in: ids } }, { $set: { reviewedBy: null } });
  await User.updateMany({}, { $pull: { followers: { $in: ids }, following: { $in: ids } } });
  const u = await User.deleteMany({ _id: { $in: ids } });

  console.log(
    `Removed demo data: ${u.deletedCount} users, ${p.deletedCount} posts, ${c.deletedCount} comments, ` +
      `${r.deletedCount} reports, ${n.deletedCount} notifications. Other users were kept.`
  );
}

async function run() {
  await connectDB();

  if (reset) {
    await Promise.all([User, Post, Comment, Report, Notification].map((m) => m.deleteMany({})));
    console.log('All existing users, posts, comments, reports and notifications were deleted.');
  } else if (removeDemo) {
    await removeDemoData();
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.role = 'admin';
    existing.verificationStatus = 'verified';
    existing.passwordHash = passwordHash;
    await existing.save();
    console.log(`Updated existing account as admin: ${email}`);
  } else {
    await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      department: 'Administration',
      verificationStatus: 'verified',
    });
    console.log(`Admin created: ${email}`);
  }

  await mongoose.disconnect();
  console.log('Done. Log in at /login with this email and your ADMIN_PASSWORD.');
}

run().catch(async (err) => {
  console.error('Failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});