# Swish: Private Social Sharing Platform for Campus Communities

Swish is a campus-exclusive social app for verified students and faculty: image posts, likes, comments,
follows, Explore, notifications, and an admin dashboard for moderation.
Built from SRS `SOC-WEB-2026-094-SRS-v1.2` and the Swish project guide.

## Features

| Area | What works | Requirement |
|---|---|---|
| Auth | Register/login with JWT, bcrypt, campus-email check, admin verification | FR-01, AC-01 |
| Profiles | Photo, bio, department, year, followers/following counts, edit profile | FR-02 |
| Posts | Image + caption upload (Multer to Cloudinary), edit caption, delete | FR-03, FR-11, AC-02 |
| Feed | Paginated, newest first. "Following" (you + people you follow) and "Campus" tabs | FR-04 |
| Likes | Toggle like/unlike, no duplicates, optimistic UI | FR-05, AC-03 |
| Comments | Add, list, live counts. Delete: the author, the post owner (on their own posts), or an admin (any post, and the post owner is notified) | FR-06, AC-04 |
| Follow | Follow/unfollow, reflected on both profiles. "Follow back" button for people who follow you (profile, lists, suggestions, notifications) | FR-07, AC-05 |
| Explore | Trending posts + suggested people | FR-08 |
| Admin | Stats, verify/suspend users, reports, remove posts | FR-09, AC-06 |
| Notifications | Like, comment, follow and "admin removed a comment" alerts with read/unread | FR-10 |
| Password recovery | Verified recovery email, 15-minute single-use reset link, sessions revoked after reset | NFR-03 (beyond SRS) |
| Navigation | Back button on Profile, Edit Profile, Explore, Notifications and every admin sub-page (goes to the previous page, or Home/Admin if opened directly) | NFR-05 |
| Responsive UI | Bottom nav (mobile), icon rail (tablet), sidebar (desktop) | FR-12 |

## Technology Stack (locked)

MongoDB + Mongoose, Express 5, React 19 (Vite 7), Node.js 20.19+ (22 recommended), JWT (`jsonwebtoken`) + `bcrypt`,
Multer + Cloudinary, Tailwind CSS v4, `react-router-dom` 7, `axios`, `lucide-react`, Roboto via `@fontsource/roboto`.
Security: `helmet`, `cors`, `express-rate-limit`, `express-validator`. Versions are the targets in the package.json
files; check the official docs if `npm install` reports a newer major.

## Architecture

```
React (Vite) -> axios -> REST API (Express) -> Mongoose -> MongoDB Atlas
                                  \-> Cloudinary (images; only the URL is stored in MongoDB)
```

Relationships (all ObjectId references): `Post.user -> User`, `Post.likes[] -> User`, `Comment.user -> User`,
`Comment.post -> Post`, `User.followers[]/following[] -> User`, `Notification.recipient/sender -> User`,
`Notification.post -> Post`, `Report.reporter/reviewedBy -> User`, `Report.post -> Post`.
Follows are stored in the `User.followers` and `User.following` arrays (kept in sync on both users), so there is no separate Follow collection.

## Folder Structure

```
swish/
├── client/src/
│   ├── components/   PostCard, PostMenu, CommentList, UserCard, FollowButton, ImageDropzone,
│   │                 NotificationItem, AppShell, AdminLayout, ProtectedRoute, ui.jsx (Button, Input, Modal, ...)
│   ├── pages/        Login, Register, Home, CreatePost, Profile, EditProfile, Explore, Notifications, admin/*
│   ├── services/api.js     axios instance, interceptors, one function per endpoint
│   ├── context/      AuthContext, ToastContext, NotificationContext
│   ├── hooks/usePaginated.js
│   ├── utils/format.js     timeAgo, Cloudinary URL helper, image validation
│   ├── assets/  App.jsx  main.jsx  index.css (design tokens)
├── server/
│   ├── config/ (db.js, cloudinary.js)   controllers/   middleware/ (auth, role, upload, validate, errorHandler)
│   ├── models/ (User, Post, Comment, Notification, Report)   routes/   utils/ (seed.js, imageUpload.js, ...)
│   ├── .env.example   server.js   package.json
├── docs/API.md
├── .env.example  .gitignore  package.json  README.md
```

## Prerequisites

Node.js 20.19+ and npm, a MongoDB Atlas account (or local MongoDB), a free Cloudinary account.

## Installation

```bash
npm run install:all          # installs server and client dependencies
cp server/.env.example server/.env
cp client/.env.example client/.env   # optional in development
```

## Environment Variables (`server/.env`)

| Name | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string (server refuses to start if missing or under 16 chars) |
| `JWT_EXPIRES_IN` | Token lifetime, default `7d` |
| `PORT`, `CLIENT_URL` | API port (5000) and allowed frontend origin(s), comma-separated |
| `CAMPUS_EMAIL_DOMAINS` | Allowed email domains, default `campus.edu` |
| `AUTO_VERIFY_CAMPUS_EMAIL` | `true` = campus emails verified at once; `false` = admin must verify |
| `MAX_IMAGE_MB` | Upload size limit, default 5 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Outgoing email for password recovery (empty in development = emails are printed in the server console) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image storage |

Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
Never commit `.env` (it is in `.gitignore`). Only `VITE_API_URL` exists on the client and it is not secret.

## MongoDB Setup

Atlas: create a free cluster, add a database user, allow your IP under Network Access, click Connect > Drivers and copy the
URI into `MONGO_URI` (add a database name such as `/swish` before the `?`). Local alternative: `mongodb://127.0.0.1:27017/swish`.

## Cloudinary Setup

Sign up, open the dashboard, copy Cloud name, API Key and API Secret into `server/.env`. Images are validated
(JPG/PNG/WebP, magic-byte check, max 5 MB) before upload, delivered with `f_auto,q_auto` transformations.

## Running

```bash
npm run server     # terminal 1: API on http://localhost:5000  (health: /api/health)
npm run client     # terminal 2: app on http://localhost:5173  (Vite proxies /api to the server)
```

## Database Seeding

`npm run seed` wipes and fills the database with demo users, posts, comments, follows, a report and a notification.
It refuses to run when `NODE_ENV=production`. Demo posts use placeholder photos from picsum.photos (needs internet).

### Demo credentials (created only by the seed script)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@campus.edu` | `Admin@12345` |
| Students | `aarav@campus.edu`, `diya@campus.edu`, `rohan@campus.edu` | `Password123!` |
| Faculty | `meera@campus.edu` | `Password123!` |
| Pending (cannot log in) | `kabir@campus.edu` | `Password123!` |

If you change `CAMPUS_EMAIL_DOMAINS`, the seed uses the first domain in the list.

## User Roles

Student and Faculty can post, like, comment, follow, report. Administrator additionally verifies/suspends users,
reviews reports and removes posts. Admin routes are checked on the server with `protect` + `requireRole('admin')`;
the React `AdminRoute` is only a convenience.

## Password Recovery (recovery email)

Each account has a **campus email** (login) and a **recovery email** (a real inbox, e.g. Gmail) used only for password reset.

1. Register: enter a recovery email. A verification link is sent to it (valid 24 h).
2. Open the link (`/verify-recovery-email?token=...`). Only a **verified** recovery email can receive reset links.
3. Login page > "Forgot password?" > enter the campus email. If the account has a verified recovery email, a reset link is sent to it (valid 15 min, works once).
4. Open the link (`/reset-password?token=...`) and choose a new password. All older sessions are signed out and a "password changed" notice is emailed.
5. Existing accounts: Edit profile > "Password recovery email" to add or change it (needs the current password) and to resend the verification link.

Security: tokens are random 256-bit values and only their SHA-256 hash is stored; the forgot-password answer is identical whether or not the account exists; the endpoints have their own rate limit.

**Gmail SMTP setup:** turn on 2-Step Verification in the Google account, create an App Password (Security > App passwords), then set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=<gmail address>`, `SMTP_PASS=<16-character app password>`, `MAIL_FROM=Swish <gmail address>`. Free providers such as Brevo also work. For local testing without SMTP, leave the SMTP variables empty and copy the link printed in the server console.

Accounts created before this feature (including the admin from `createAdmin`) have no recovery email until their owner adds one in Edit profile.

**Check your email settings:** the server prints one line at startup, `Email: SMTP configured` or `Email: SMTP NOT configured`. To send a test email run `npm run test-mail -- you@gmail.com` inside the `server` folder. The SMTP lines must be in `server/.env` (the file the server reads), not in `.env.example`.

## API Documentation

See [docs/API.md](docs/API.md). All responses use `{ success, data, message }`; errors use the same shape with `success: false`.

## Testing

Manual checklist (Postman for the API, browser for the UI):

1. AC-01: register with `x@gmail.com` -> 403 refused. Register `new@campus.edu` -> account created.
   With `AUTO_VERIFY_CAMPUS_EMAIL=false` the new account cannot log in until the admin clicks Verify.
2. Mid-point path: Register -> Login -> Create Post (image) -> appears at top of Home feed (AC-02).
3. AC-03: like a post, count goes up, reload and it persists; unlike removes it.
4. AC-04: open comments on a post, add one, it appears and the count updates.
5. AC-05: follow a user; their Followers count +1 and your Following count +1 on your own profile.
6. AC-06: report a post as a student; log in as admin, Review, Remove post; log back in as student, it is gone from the feed.
7. Negative tests: upload a `.txt` or an 8 MB image (refused), call `/api/admin/stats` with a student token (403), call any protected route without a token (401), 6+ wrong logins (rate limit in production).

Postman: `POST /api/auth/login` returns `data.token`; set it as a Bearer token for the other calls.

## Build Instructions

`npm run build` creates `client/dist`. Serve it from any static host (Netlify, Vercel, Cloudflare Pages) with an SPA fallback to `index.html`.

## Deployment Instructions

- API (Render, Railway, or any Node host): root `server`, build `npm install`, start `npm start`; set all env vars, `NODE_ENV=production`, `CLIENT_URL=<your frontend URL>`. Allow the host in Atlas Network Access.
- Frontend: set `VITE_API_URL=https://<api-host>/api` before `npm run build`.

## Troubleshooting

| Problem | Fix |
|---|---|
| Server exits with JWT_SECRET message | Set a long `JWT_SECRET` in `server/.env` |
| `MongooseServerSelectionError` | Check `MONGO_URI`, Atlas IP allow-list, password special characters (URL-encode them) |
| 503 "Image storage is not configured" | Fill the three Cloudinary variables and restart the server |
| CORS error in browser | `CLIENT_URL` must match the frontend origin exactly; in dev use the Vite proxy (leave `VITE_API_URL` empty) |
| "Registration is limited to campus email addresses" | Use an email ending with a domain in `CAMPUS_EMAIL_DOMAINS` |
| Startup says `SMTP NOT configured` | The `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` lines are missing from `server/.env`. Add them and restart |
| Login says pending verification | Log in as admin > Users > Verify (or set `AUTO_VERIFY_CAMPUS_EMAIL=true`) |
| Home feed empty for a new user | The default tab shows you + people you follow; switch to "Campus" or follow people on Explore |

## Known Limitations

Counts such as followers use array lengths (fine for campus scale; use a counter field at larger scale). Old profile photos stay in Cloudinary when replaced.
Suspended users' existing posts stay visible until an admin removes them. No password reset, email delivery, or real-time push (notifications refresh every 60 s).
