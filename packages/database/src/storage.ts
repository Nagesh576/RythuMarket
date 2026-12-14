export const STORAGE_BUCKETS = {
  PRODUCT_IMAGES: 'product-images',
  PROFILE_IMAGES: 'profile-images',
  CATEGORY_IMAGES: 'category-images',
  BANNERS: 'banners',
  VERIFICATION_DOCUMENTS: 'verification-documents',
  REVIEW_IMAGES: 'review-images',
  INVOICES: 'invoices',
} as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateUploadFile(
  file: { size: number; type: string },
  kind: 'image' | 'document' = 'image'
): { valid: boolean; error?: string } {
  const allowed = kind === 'image' ? ALLOWED_IMAGE_MIME_TYPES : ALLOWED_DOCUMENT_MIME_TYPES;
  const maxSize = kind === 'image' ? MAX_IMAGE_SIZE_BYTES : MAX_DOCUMENT_SIZE_BYTES;

  if (!allowed.includes(file.type as never)) {
    return {
      valid: false,
      error:
        kind === 'image'
          ? 'Only JPEG, PNG, and WebP images are supported.'
          : 'Only JPEG, PNG, WebP, and PDF files are supported.',
    };
  }
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File exceeds maximum size of ${Math.round(maxSize / (1024 * 1024))} MB.`,
    };
  }
  return { valid: true };
}

export function buildSecureUploadPath(
  userId: string,
  entityId: string,
  fileName: string
): string {
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const stamp = Date.now();
  return `${userId}/${entityId}/${stamp}-${sanitized}`;
}
