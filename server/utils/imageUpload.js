import cloudinary from '../config/cloudinary.js';
import { ApiError } from './apiResponse.js';

// Detect the real file type from magic bytes so a renamed file cannot slip through (FR-11).
function sniffMime(b) {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export function assertRealImage(file) {
  if (!file) throw new ApiError(400, 'An image file is required');
  const real = sniffMime(file.buffer);
  if (!real || real !== file.mimetype) throw new ApiError(400, 'File content is not a valid JPG, PNG or WebP image');
}

export async function uploadImage(buffer, folder, transformation = []) {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new ApiError(503, 'Image storage is not configured on the server');
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', allowed_formats: ['jpg', 'png', 'webp'], transformation },
      (err, result) => {
        if (err) {
          console.error('Cloudinary upload error:', err.message);
          return reject(new ApiError(502, 'Image upload failed. Please try again.'));
        }
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export async function deleteImage(publicId) {
  if (!publicId || publicId.startsWith('seed')) return; // seed data has no Cloudinary asset
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Cloudinary delete error:', err.message);
  }
}
