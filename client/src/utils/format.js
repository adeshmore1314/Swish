// Small shared helpers (kept out of components so they stay easy to test).

export function timeAgo(date) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 60) return 'just now';
  const units = [['y', 31536000], ['mo', 2592000], ['w', 604800], ['d', 86400], ['h', 3600], ['m', 60]];
  for (const [label, secs] of units) if (s >= secs) return `${Math.floor(s / secs)}${label} ago`;
  return 'just now';
}

// Cloudinary delivery transformations (f_auto,q_auto + size). Non-Cloudinary URLs pass through.
export function cld(url, transform = 'f_auto,q_auto,w_800') {
  if (!url || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/${transform}/`);
}

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

export const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];

export const MAX_IMAGE_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Mirrors the server rules (FR-11) so users get instant feedback.
export function validateImage(file) {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Only JPG, PNG or WebP images are allowed';
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Image is too large (max ${MAX_IMAGE_MB} MB)`;
  return '';
}

export const subtitle = (user) => [user?.department, user?.year].filter(Boolean).join(' · ');
