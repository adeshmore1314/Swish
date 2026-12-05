import multer from 'multer';
import { ApiError } from '../utils/apiResponse.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_MB = Number(process.env.MAX_IMAGE_MB) || 5;

// Files are kept in memory, validated, then streamed to Cloudinary (FR-11).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new ApiError(400, 'Only JPG, PNG or WebP images are allowed')),
});

export const uploadImageField = (field) => upload.single(field);
