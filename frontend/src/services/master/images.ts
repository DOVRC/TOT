import { savePrivateBlob, getPrivateBlob, deletePrivateBlob } from '../persistence/db';
import { createId } from './ids';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PROCESSED_EDGE = 1280;
export const SUPPORTED_MIME = new Set(['image/jpeg', 'image/png']);

export class ImageValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ImageValidationError';
    this.code = code;
  }
}

export function validateImageFile(file: File): void {
  if (!SUPPORTED_MIME.has(file.type)) {
    throw new ImageValidationError(
      'UNSUPPORTED_IMAGE_TYPE',
      'Only JPEG and PNG photographs are supported.',
    );
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new ImageValidationError(
      'IMAGE_SIZE_INVALID',
      'Photograph must be between 1 byte and 5 MB.',
    );
  }
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  try {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]!);
    }
    const base64 = btoa(binary);
    return `data:${blob.type || 'application/octet-stream'};base64,${base64}`;
  } catch {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(blob);
    });
  }
}

export async function resizeImageForInference(
  file: File,
  maxEdge = MAX_PROCESSED_EDGE,
): Promise<{
  blob: Blob;
  mimeType: 'image/jpeg' | 'image/png';
  dataUrl: string;
  byteLength: number;
}> {
  validateImageFile(file);

  if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas === 'undefined') {
    const dataUrl = await blobToDataUrl(file);
    return {
      blob: file,
      mimeType: file.type as 'image/jpeg' | 'image/png',
      dataUrl,
      byteLength: file.size,
    };
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new ImageValidationError('CANVAS_UNAVAILABLE', 'Unable to process image locally.');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const mimeType: 'image/jpeg' | 'image/png' =
    file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const blob = await canvas.convertToBlob({
    type: mimeType,
    quality: mimeType === 'image/jpeg' ? 0.85 : undefined,
  });
  const dataUrl = await blobToDataUrl(blob);
  return { blob, mimeType, dataUrl, byteLength: blob.size };
}

export async function storeExpertPhoto(params: {
  draftId: string;
  exampleId: string;
  file: File;
}): Promise<{ localAssetKey: string; mimeType: 'image/jpeg' | 'image/png'; byteLength: number }> {
  const processed = await resizeImageForInference(params.file);
  const localAssetKey = createId('blob');
  await savePrivateBlob({
    id: localAssetKey,
    kind: 'expert_draft_photo',
    mimeType: processed.mimeType,
    blob: processed.blob,
    createdAt: new Date().toISOString(),
    neverSync: true,
    draftId: params.draftId,
    exampleId: params.exampleId,
  });
  return {
    localAssetKey,
    mimeType: processed.mimeType,
    byteLength: processed.byteLength,
  };
}

export async function loadExpertPhotoDataUrl(localAssetKey: string): Promise<{
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/png';
  byteLength: number;
} | null> {
  const record = await getPrivateBlob(localAssetKey);
  if (!record) return null;
  const dataUrl = await blobToDataUrl(record.blob);
  return {
    dataUrl,
    mimeType: record.mimeType as 'image/jpeg' | 'image/png',
    byteLength: record.blob.size,
  };
}

export async function removeExpertPhoto(localAssetKey: string): Promise<void> {
  await deletePrivateBlob(localAssetKey);
}

export function createObjectUrlFromBlob(blob: Blob): string {
  return URL.createObjectURL(blob);
}
