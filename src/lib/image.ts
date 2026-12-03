import type { CropMode } from '../types/auction';

/**
 * Compresses & center-crops an uploaded photo via HTML5 Canvas to max 600x600px JPEG (0.8 quality).
 * Returns both a Blob (for Supabase Storage) and a compact dataUrl (for Local Mode persistence & preview).
 */
export async function compressPlayerPhoto(
  file: File,
  playerName: string,
  cropMode: CropMode = 'circle'
): Promise<{ blob: Blob; dataUrl: string; filePath: string }> {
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

  // Center-crop to square when Circle Stage Crop or Square Card Crop is used so podium portraits stay crisp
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
    // Draw full square JPEG so CSS rounded-full renders cleanly without edge artifacts
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, canvas.width, canvas.height);
  } else {
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, canvas.width, canvas.height);
  }

  const compressedDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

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

  const cleanName =
    playerName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'player';

  const filePath = `${Date.now()}-${cleanName}.jpg`;

  return { blob, dataUrl: compressedDataUrl, filePath };
}
