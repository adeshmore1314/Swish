# Swish API Reference

Base URL: `/api` (dev: `http://localhost:5000/api`). Auth: `Authorization: Bearer <JWT>` on every route marked Auth.
Success: `{ "success": true, "data": {...}, "message": "..." }`. Error: `{ "success": false, "data": null, "message": "...", "errors"?: [{field,message}] }`.
Common errors: 400 validation/invalid id, 401 missing/expired token, 403 not allowed (pending, suspended, wrong role), 404 not found, 409 duplicate, 429 rate limited.
Lists are paginated with `?page=1&limit=10` and return `hasMore`.

## Auth
| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| POST | /auth/register | No | `name, email, recoveryEmail (valid, different from email), password (8+, letter+number), role (student/faculty), department?, year?` | `{ user, token, recoveryMailSent }` (`token: null` if admin verification is on). 403 non-campus email, 409 duplicate |
| POST | /auth/login | No | `email, password` | `{ user, token }`. 401 bad credentials, 403 pending/suspended |
| GET | /auth/me | Yes | | `{ user }` (own view adds `recoveryEmailMasked`, `recoveryEmailVerified`) |
| POST | /auth/forgot-password | No | `email` | Always 200, same message whether or not the account exists. Sends a 15-minute link to the verified recovery email |
| POST | /auth/reset-password | No | `token (64 hex), password` | 200 and signs out older sessions. 400 invalid/expired/used token |
| POST | /auth/verify-recovery-email | No | `token (64 hex)` | 200 marks the recovery email verified. 400 invalid/expired |
| POST | /auth/resend-recovery-verification | Yes | | 200. 400 if none set or already verified, 502 if email could not be sent |
| PUT | /auth/recovery-email | Yes | `recoveryEmail, password (current)` | `{ user, recoveryMailSent }`. New address starts unverified. 400 wrong password |

## Users (Auth)
| Method | Path | Body / params | Response `data` |
|---|---|---|---|
| GET | /users/:id | | `{ user }` incl. `followersCount, followingCount, postsCount, isFollowing, followsYou` (`followsYou: true` + `isFollowing: false` = show "Follow back") |
| PUT | /users/profile | multipart: `name?, bio?, department?, year?, profilePhoto? (file)` | `{ user }` |
| GET | /users/:id/posts | `page, limit` | `{ posts, page, hasMore }` |
| POST | /users/:id/follow | | `{ isFollowing: true, followersCount }`. 400 self-follow |
| DELETE | /users/:id/follow | | `{ isFollowing: false, followersCount }` |
| GET | /users/:id/followers, /users/:id/following | | `{ users }` |

## Posts (Auth)
| Method | Path | Body / params | Response `data` |
|---|---|---|---|
| POST | /posts | multipart: `image (file, JPG/PNG/WebP, max 5 MB), caption? (max 500)` | `{ post }` 201 |
| GET | /posts | `scope=network` (default) or `campus`, `page, limit` | `{ posts, page, hasMore }` newest first |
| GET | /posts/:id | | `{ post }` (removed posts only visible to admin) |
| PUT | /posts/:id | `{ caption }` owner only | `{ post: {_id, caption} }` |
| DELETE | /posts/:id | | Owner: permanent delete. Admin: soft remove (hidden from feed). Others 403 |
| POST | /posts/:id/like | | `{ liked, likes, likesCount }` toggles |

Post shape: `_id, user {_id,name,profilePhoto,department,year,role,verificationStatus}, imageUrl, imagePublicId, caption, likes [userId], status, commentCount, createdAt, updatedAt`.

## Comments (Auth)
| Method | Path | Body | Response `data` |
|---|---|---|---|
| POST | /comments | `{ post, text (1-500) }` | `{ comment, commentCount }` 201 |
| GET | /comments/:postId | | `{ comments, total }` oldest first |
| DELETE | /comments/:id | the comment's author, the owner of the post it is on, or an admin | `{ commentCount }`. 403 for everyone else. If an admin deletes someone else's comment on someone else's post, the post owner gets a `comment_removed` notification |

## Explore, Notifications, Reports (Auth)
| Method | Path | Body | Response `data` |
|---|---|---|---|
| GET | /explore | | `{ trendingPosts, suggestedUsers }` (suggested users include `followsYou`; people who follow you are listed first) |
| GET | /notifications | `page, limit` | `{ notifications, unreadCount, page, hasMore }`. `type` is `like`, `comment`, `follow` or `comment_removed` (has `commentText`). `follow` items include `senderIsFollowing` |
| GET | /notifications/unread-count | | `{ unreadCount }` |
| PUT | /notifications/:id/read | | `{ notification }` |
| PUT | /notifications/read-all | | `{ unreadCount: 0 }` |
| POST | /reports | `{ post, reason (3-300) }` | `{ report }` 201. 409 already reported, 400 own post |

## Admin (Auth + role `admin`; others get 403)
| Method | Path | Body / query | Response `data` |
|---|---|---|---|
| GET | /admin/stats | | `{ stats: { totalUsers, totalPosts, openReports, pendingVerifications } }` |
| GET | /admin/users | `status? (pending/verified/suspended), q?, page, limit` | `{ users, page, hasMore }` |
| PUT | /admin/users/:id/verify | | `{ user }` (also reinstates a suspended user) |
| PUT | /admin/users/:id/suspend | | `{ user }`. Admins cannot be suspended |
| GET | /admin/posts | `status? (active/removed), page, limit` | `{ posts, page, hasMore }` |
| DELETE | /admin/posts/:id | | Soft-removes the post, closes its open reports |
| GET | /admin/reports | `status=open (default)/kept/removed` | `{ reports, page, hasMore }` |
| PUT | /admin/reports/:id | `{ action: "keep" or "remove" }` | `{ report }`. `remove` hides the post (AC-06). 409 if already reviewed |

Health check: `GET /api/health` (no auth).
