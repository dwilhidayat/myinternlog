import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { storage } from '../lib/firebase';
import { isFirebaseConfigured, firebaseConfig } from '../config/firebase';
import { compressImage, generateId } from '../utils/helpers';

export interface UploadResult {
  id: string;
  storageUrl: string;
  storagePath: string;
  fileName: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_MB = 20;

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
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

  // If storageBucket is omitted or if we are using zero-cost Firestore direct mode:
  const hasStorageBucket = Boolean(
    isFirebaseConfigured() &&
    firebaseConfig.storageBucket &&
    !firebaseConfig.storageBucket.includes('demo')
  );

  if (!hasStorageBucket) {
    const dataUrl = await blobToDataUrl(blob);
    return {
      id: imageId,
      storageUrl: dataUrl,
      storagePath: `firestore/${imageId}`,
      fileName: file.name,
    };
  }

  // If storageBucket is configured, attempt Firebase Storage with automatic fallback
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const storagePath = `users/${userId}/entries/${entryId}/${imageId}.${ext}`;

  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, { contentType: file.type });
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
