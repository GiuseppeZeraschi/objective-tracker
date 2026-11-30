/**
 * Screenshot handling on the laptop — research.md R5.
 * Originals up to 10 MB (FR-010) are converted (HEIC → JPEG) and compressed before upload,
 * so a year of evidence stays well inside Supabase's 1 GB free storage.
 */

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const TARGET_MAX_BYTES = 1.5 * 1024 * 1024;
const MAX_EDGE_PX = 2560;
const THUMB_EDGE_PX = 400;

export const ACCEPTED_IMAGE_TYPES = {
  mime: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/heic', 'image/heif'],
  extensions: ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.heic', '.heif'],
  label: 'PNG, JPEG, GIF, WebP or HEIC',
};

/** Value for <input accept>. */
export const IMAGE_ACCEPT_ATTR = [
  ...ACCEPTED_IMAGE_TYPES.mime,
  ...ACCEPTED_IMAGE_TYPES.extensions,
].join(',');

function extensionOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i).toLowerCase() : '';
}

export function isHeic(file: File): boolean {
  return /image\/hei[cf]/.test(file.type) || ['.heic', '.heif'].includes(extensionOf(file.name));
}

export function isAcceptedImage(file: File): boolean {
  // Desktop browsers often report HEIC with an empty MIME type, so fall back to the extension
  if (file.type) return ACCEPTED_IMAGE_TYPES.mime.includes(file.type) || isHeic(file);
  return ACCEPTED_IMAGE_TYPES.extensions.includes(extensionOf(file.name));
}

export type ImageValidation = { ok: true } | { ok: false; message: string };

export function validateImageFile(file: File): ImageValidation {
  if (!isAcceptedImage(file)) {
    return {
      ok: false,
      message: `“${file.name}” is not a supported image. Use ${ACCEPTED_IMAGE_TYPES.label}.`,
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    const mb = (file.size / 1024 / 1024).toFixed(1);
    return { ok: false, message: `“${file.name}” is ${mb} MB. The limit is 10 MB.` };
  }
  return { ok: true };
}

function renameWithType(name: string, type: string): string {
  const base = name.replace(/\.[^.]+$/, '') || 'screenshot';
  const ext = type === 'image/jpeg' ? '.jpg' : `.${type.split('/')[1]}`;
  return base + ext;
}

/** Converts HEIC/HEIF to JPEG. heic2any is lazy-loaded so it never weighs down the main bundle. */
export async function toJpegIfHeic(file: File): Promise<File> {
  if (!isHeic(file)) return file;
  const { default: heic2any } = await import('heic2any');
  const result = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
  const blob = Array.isArray(result) ? result[0]! : result;
  return new File([blob], renameWithType(file.name, 'image/jpeg'), { type: 'image/jpeg' });
}

export async function readDimensions(file: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const dims = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return dims;
}

/**
 * Longest edge ≤ 2560 px and ≈1.5 MB or less. Small images and GIFs (which may be animated) are kept as-is.
 */
export async function compressForUpload(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;
  const { width, height } = await readDimensions(file);
  if (file.size <= TARGET_MAX_BYTES && Math.max(width, height) <= MAX_EDGE_PX) return file;

  const { default: imageCompression } = await import('browser-image-compression');
  const out = await imageCompression(file, {
    maxSizeMB: TARGET_MAX_BYTES / 1024 / 1024,
    maxWidthOrHeight: MAX_EDGE_PX,
    fileType: 'image/webp', // keeps screenshot text sharper than JPEG at the same size
    initialQuality: 0.85,
    useWebWorker: true,
  });
  return new File([out], renameWithType(file.name, 'image/webp'), { type: 'image/webp' });
}

/** ~400 px WebP thumbnail for evidence lists. */
export async function makeThumbnail(file: File): Promise<File> {
  const { default: imageCompression } = await import('browser-image-compression');
  const out = await imageCompression(file, {
    maxSizeMB: 0.1,
    maxWidthOrHeight: THUMB_EDGE_PX,
    fileType: 'image/webp',
    useWebWorker: true,
  });
  return new File([out], 'thumb.webp', { type: 'image/webp' });
}

export interface ProcessedImage {
  image: File;
  thumb: File;
  width: number;
  height: number;
}

export type ProcessingStep = 'converting' | 'compressing' | 'thumbnail';

/** Full pipeline used before upload. */
export async function processImage(
  file: File,
  onStep?: (step: ProcessingStep) => void,
): Promise<ProcessedImage> {
  if (isHeic(file)) onStep?.('converting');
  const jpeg = await toJpegIfHeic(file);
  onStep?.('compressing');
  const image = await compressForUpload(jpeg);
  onStep?.('thumbnail');
  const thumb = await makeThumbnail(image);
  const { width, height } = await readDimensions(image);
  return { image, thumb, width, height };
}

export function extensionForType(type: string): string {
  switch (type) {
    case 'image/png':
      return 'png';
    case 'image/gif':
      return 'gif';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}

/** First image file from a paste event (e.g. Cmd/Ctrl+V of a screenshot). */
export function fileFromClipboard(data: DataTransfer | null): File | null {
  if (!data) return null;
  for (const item of Array.from(data.items ?? [])) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        // Pasted screenshots are usually called "image.png"; give them a more useful name
        const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ').replace(':', '.');
        return file.name && file.name !== 'image.png'
          ? file
          : new File([file], `Screenshot ${stamp}.png`, { type: file.type });
      }
    }
  }
  return null;
}

/** First file from a drag-and-drop event. */
export function fileFromDrop(data: DataTransfer | null): File | null {
  return data?.files?.[0] ?? null;
}
