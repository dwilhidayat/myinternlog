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

export async function uploadImage(
  userId: string,
  entryId: string,
  file: File,
): Promise<UploadResult> {
  const error = validateImageFile(file);
  if (error) throw new Error(error);

  // Compress before uploading
  const blob = await compressImage(file);
  const imageId = generateId();
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const storagePath = `users/${userId}/entries/${entryId}/${imageId}.${ext}`;

  if (!isFirebaseConfigured()) {
    const dataUrl = await blobToDataUrl(blob);
    return {
      id: imageId,
      storageUrl: dataUrl,
      storagePath: `local/${imageId}`,
      fileName: file.name,
    };
  }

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
    // Graceful fallback to data URL if Firebase Storage fails (e.g. offline)
    const dataUrl = await blobToDataUrl(blob);
    return {
      id: imageId,
      storageUrl: dataUrl,
      storagePath: `local/${imageId}`,
      fileName: file.name,
    };
  }
}

export async function deleteImage(storagePath: string): Promise<void> {
  if (!isFirebaseConfigured() || storagePath.startsWith('local/')) {
    return;
  }
  try {
    const storageRef = ref(storage, storagePath);
    await deleteObject(storageRef);
  } catch {
    // Non-blocking
  }
}
