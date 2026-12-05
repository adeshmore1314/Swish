import Notification from '../models/Notification.js';

// Creates a notification (FR-10). Never throws: a failed alert must not break the main action.
// Likes and follows are de-duplicated so toggling does not spam the recipient.
export async function notify({ recipient, sender, type, post = null, commentText = '' }) {
  try {
    if (String(recipient) === String(sender)) return;
    if (type === 'comment' || type === 'comment_removed') {
      // every comment and every removal is its own notification
      await Notification.create({ recipient, sender, type, post, commentText });
    } else {
      await Notification.findOneAndUpdate(
        { recipient, sender, type, post },
        { $set: { read: false, createdAt: new Date() } },
        { upsert: true }
      );
    }
  } catch (err) {
    console.error('Notification error:', err.message);
  }
}
