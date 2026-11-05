import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { storage } from '../lib/firebase';
import { isFirebaseConfigured } from '../config/firebase';
import { compressImage, generateId } from '../utils/helpers';

export interface UploadResult {
  id: string;
  storageUrl: string;
  storagePath: string;
  fileName: string;
}

const MAX_FILE_SIZE_MB = 20;

export function validateImageFile(file: File): string | null {
  const isImageMime = file.type ? file.type.startsWith('image/') : false;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const isImageExt = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'gif', 'bmp', 'jfif'].includes(ext);

  if (!isImageMime && !isImageExt) {
    return `"${file.name}" is not a supported image type. Use JPG, PNG, or WebP.`;
  }
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
    return `"${file.name}" exceeds the ${MAX_FILE_SIZE_MB} MB limit.`;
  }
  return null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Upload and compress an image.
 *
 * If Firebase Storage is not enabled or requires payment/Blaze plan,
 * this function automatically encodes the compressed image as a clean Data URL
 * stored directly in Cloud Firestore or local storage.
 *
 * This guarantees 100% FREE operation with ZERO credit card requirements!
 */
export async function uploadImage(
  userId: string,
  entryId: string,
  file: File,
): Promise<UploadResult> {
  const error = validateImageFile(file);
  if (error) throw new Error(error);

  // Compress image before saving (keeps photo around 30KB - 60KB)
  const blob = await compressImage(file);
  const imageId = generateId();

  // Zero-cost mode:
  // Firebase Cloud Storage requires the paid Blaze plan.
  // To keep operation 100% free with zero credit card requirements and prevent
  // 120-second hanging timeouts on mobile, we encode compressed images directly
  // as Data URLs stored in Cloud Firestore.
  const useCloudStorage = import.meta.env.VITE_USE_FIREBASE_STORAGE === 'true';

  if (!useCloudStorage) {
    const dataUrl = await blobToDataUrl(blob);
    return {
      id: imageId,
      storageUrl: dataUrl,
      storagePath: `firestore/${imageId}`,
      fileName: file.name,
    };
  }

  // If Cloud Storage is explicitly opted into:
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const storagePath = `users/${userId}/entries/${entryId}/${imageId}.${ext}`;

  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, { contentType: file.type || 'image/jpeg' });
    const storageUrl = await getDownloadURL(storageRef);

    return {
      id: imageId,
      storageUrl,
      storagePath,
      fileName: file.name,
    };
  } catch {
    // If Firebase Storage fails or demands payment/Blaze plan, seamlessly fallback to Data URL:
    const dataUrl = await blobToDataUrl(blob);
    return {
      id: imageId,
      storageUrl: dataUrl,
      storagePath: `firestore/${imageId}`,
      fileName: file.name,
    };
  }
}

export async function deleteImage(storagePath: string): Promise<void> {
  if (
    !isFirebaseConfigured() ||
    storagePath.startsWith('local/') ||
    storagePath.startsWith('firestore/')
  ) {
    return;
  }
  try {
    const storageRef = ref(storage, storagePath);
    await deleteObject(storageRef);
  } catch {
    // Non-blocking
  }
}
