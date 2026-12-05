// Shapes a User document for the client: counts instead of arrays, plus isFollowing.
// meFollowing = Set of id strings the current user follows.
// meFollowers = Set of id strings that follow the current user (drives the "Follow back" button).
export function userJson(doc, meFollowing = new Set(), meFollowers = new Set()) {
  const json = doc.toJSON();
  json.isFollowing = meFollowing.has(String(doc._id));
  json.followsYou = meFollowers.has(String(doc._id));
  return json;
}

// "student@gmail.com" -> "s*****@gmail.com"
export function maskEmail(email = '') {
  const [local, domain] = String(email).split('@');
  if (!local || !domain) return '';
  return `${local[0]}${'*'.repeat(Math.max(local.length - 1, 3))}@${domain}`;
}

// The account owner's own view: adds the masked recovery email and its verified flag.
// Use for /auth/me, login, register and profile updates only (never for other users).
export function selfJson(doc) {
  const json = userJson(doc);
  json.recoveryEmailMasked = maskEmail(doc.recoveryEmail);
  json.recoveryEmailVerified = Boolean(doc.recoveryEmailVerified);
  return json;
}

export const PUBLIC_USER_FIELDS = 'name profilePhoto department year role verificationStatus followers following bio';
