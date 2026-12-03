import type { CropMode } from '../types/auction';

export const MAX_RAW_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_COMPRESSED_IMAGE_BYTES = 1024 * 1024; // 1 MB
export const PHOTO_UPLOAD_HELPER_TEXT =
  'Upload a clear portrait photo (JPG, PNG, or WebP • Max size: 1 MB)';

/**
 * Validates raw file size (<= 10 MB), compresses & center-crops via HTML5 Canvas
 * to max 600x600px JPEG (0.8 quality), and enforces a <= 1 MB final payload.
 */
export async function compressPlayerPhoto(
  file: File,
  playerName: string,
  cropMode: CropMode = 'circle'
): Promise<{ blob: Blob; dataUrl: string; filePath: string }> {
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('Selected file is larger than 10 MB. Please choose a smaller image.');
  }

  const MAX_DIMENSION = 600;
  const JPEG_QUALITY = 0.8;

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid or unsupported image format.'));
    image.src = rawDataUrl;
  });

  // Center-crop to square so Circle Stage Crop & Square Card Crop stay crisp
  const minSide = Math.min(img.width, img.height);
  const sx = Math.floor((img.width - minSide) / 2);
  const sy = Math.floor((img.height - minSide) / 2);
  const targetSize = Math.min(MAX_DIMENSION, minSide);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, targetSize);
  canvas.height = Math.max(1, targetSize);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  ctx.fillStyle = '#090814';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (cropMode === 'circle') {
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, canvas.width, canvas.height);
  } else {
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, canvas.width, canvas.height);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) {
          reject(new Error('Failed to compress photo as JPEG.'));
          return;
        }
        resolve(result);
      },
      'image/jpeg',
      JPEG_QUALITY
    );
  });

  if (blob.size > MAX_COMPRESSED_IMAGE_BYTES) {
    throw new Error('Photo must be under 1 MB. Please choose a smaller image.');
  }

  const compressedDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

  const cleanName =
    playerName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'player';

  const filePath = `${Date.now()}-${cleanName}.jpg`;

  return { blob, dataUrl: compressedDataUrl, filePath };
}
