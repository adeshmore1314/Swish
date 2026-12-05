# Release notes

## What is new in this version
1. **Back buttons**: Profile, Edit Profile, Explore, Notifications and all admin sub-pages (Users, Posts, Reports). Goes to the previous page; if the page was opened directly it goes to Home (or the Admin dashboard). Create Post already had its own back arrow / close button.
2. **Follow back**: when someone follows you, their profile, your followers list, suggested people and the "started following you" notification show **Follow back**. Their profile shows a "Follows you" tag.
3. **Comment deletion**: the post owner can delete any comment on their own post; an admin can delete any comment on any post and the post owner is notified ("An admin removed a comment on your post"). Authors can still delete their own comments. Post owners deleting comments send no notification.
4. **Email diagnostics**: the server now prints at startup whether SMTP is configured, and `npm run test-mail -- you@gmail.com` sends a test email.

## To do on your side
- Your `server/.env` has no SMTP lines yet. Add (no quotes, no spaces around `=`):
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_USER=<sender gmail>
  SMTP_PASS=<16-character Google App Password>
  MAIL_FROM=Swish <sender gmail>
- `cd server && npm install`, then restart server and client.
- Copy your own `server/.env` and `client/.env` into place (they are not included in this zip).
