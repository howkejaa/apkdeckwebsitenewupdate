import { SITE_CONFIG } from '../config/site';

export function sanitizeText(input: string, maxLen = 500): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validatePackageFile(file: File): string | null {
  if (!file) return 'File aplikasi wajib dipilih.';
  if (file.size > SITE_CONFIG.maxUploadBytes) {
    return `Ukuran file melebihi batas maksimal ${SITE_CONFIG.maxUploadLabel}.`;
  }
  const lower = file.name.toLowerCase();
  const allowedExt = ['.apk', '.webapk', '.zip'];
  if (!allowedExt.some((ext) => lower.endsWith(ext))) {
    return 'Format file harus .apk, .webapk, atau .zip.';
  }
  return null;
}

export function validateImageFile(file: File, maxMb = 5): string | null {
  if (!file) return 'Gambar wajib dipilih.';
  if (file.size > maxMb * 1024 * 1024) {
    return `Ukuran gambar maksimal ${maxMb} MB.`;
  }
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return 'Format gambar harus PNG, JPG, atau WEBP.';
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return 'WebAPK';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}
