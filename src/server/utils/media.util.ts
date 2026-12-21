/**
 * @file media.util.ts
 * @description Quản lý chuẩn hóa đường dẫn hình ảnh giữa lưu trữ (`public/images/...`)
 * và phản hồi API (`${APP_BASE_URL}/images/...`).
 *
 * Quy chuẩn:
 * - Trong MongoDB luôn lưu đường dẫn tương đối gọn: `/images/...` (không dính cứng `localhost`).
 * - Khi Admin/User tải ảnh mới dạng Base64 (`data:image/...`), tự động ghi thành file vật lý
 *   vào `public/images/uploads/<folder>/...` và trả về đường dẫn tương đối `/images/uploads/...`.
 * - Khi API trả JSON về client, tự động ghép biến môi trường `APP_BASE_URL` (mặc định `http://localhost:4200`)
 *   thành URL đầy đủ: `http://localhost:4200/images/...`.
 * - Khi deploy lên server thật, chỉ cần đổi `APP_BASE_URL=https://domain-cua-ban.com` trong `.env`.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

const DEFAULT_BASE_URL = 'http://localhost:4200';
const PUBLIC_IMAGES_DIR = join(process.cwd(), 'public', 'images');

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/**
 * Lấy domain gốc hiện tại từ biến môi trường `APP_BASE_URL` (bỏ dấu `/` cuối).
 */
export function getPublicBaseUrl(): string {
  const raw = (process.env['APP_BASE_URL'] || process.env['PUBLIC_BASE_URL'] || DEFAULT_BASE_URL).trim();
  return raw.replace(/\/+$/, '') || DEFAULT_BASE_URL;
}

/**
 * Chuyển đường dẫn ảnh tương đối (`/images/...`) thành URL đầy đủ kèm `APP_BASE_URL` để render qua API.
 */
export function toPublicImageUrl(value: string): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|data:image\/)/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/images/')) {
    return `${getPublicBaseUrl()}${trimmed}`;
  }
  if (trimmed.startsWith('images/')) {
    return `${getPublicBaseUrl()}/${trimmed}`;
  }
  return trimmed;
}

/**
 * Tách bỏ `APP_BASE_URL` (hoặc `http://localhost:4200`) khỏi đường dẫn ảnh để lưu tương đối `/images/...` vào MongoDB.
 */
export function stripBaseUrlForStorage(value: string): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';

  const baseUrl = getPublicBaseUrl();
  if (trimmed.startsWith(`${baseUrl}/images/`)) {
    return trimmed.slice(baseUrl.length);
  }

  const localMatch = trimmed.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/images\/.+)$/i);
  if (localMatch) {
    return localMatch[1];
  }

  if (trimmed.startsWith('images/')) {
    return `/${trimmed}`;
  }

  return trimmed;
}

/**
 * Chuẩn hóa hình ảnh trước khi lưu vào MongoDB:
 * - Nếu là chuỗi Base64 `data:image/...;base64,...` -> lưu thành file thật trong `public/images/uploads/<folder>/`
 *   và trả về đường dẫn tương đối `/images/uploads/<folder>/<file>`.
 * - Nếu là URL local có chứa `APP_BASE_URL` -> rút gọn thành `/images/...`.
 * - Nếu là URL ngoài (`https://...`) -> giữ nguyên.
 */
export function normalizeImageForStorage(value: string, folder = 'general'): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';

  const dataUriMatch = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUriMatch) {
    const mime = dataUriMatch[1].toLowerCase();
    const ext = MIME_TO_EXT[mime];
    if (!ext) {
      return trimmed;
    }

    const safeFolder = folder.replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'general';
    const targetDir = join(PUBLIC_IMAGES_DIR, 'uploads', safeFolder);
    mkdirSync(targetDir, { recursive: true });

    const filename = `${safeFolder}-${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`;
    const filePath = join(targetDir, filename);
    const buffer = Buffer.from(dataUriMatch[2], 'base64');
    writeFileSync(filePath, buffer);

    return `/images/uploads/${safeFolder}/${filename}`;
  }

  return stripBaseUrlForStorage(trimmed);
}

/**
 * Duyệt đệ quy payload JSON trả ra từ API để tự động ghép `APP_BASE_URL`
 * cho mọi chuỗi đường dẫn ảnh `/images/...` (chống vòng lặp tham chiếu).
 */
export function resolveMediaUrlsDeep<T>(payload: T, seen = new WeakSet<object>()): T {
  if (payload === null || payload === undefined) {
    return payload;
  }

  if (typeof payload === 'string') {
    if (payload.startsWith('/images/') || payload.startsWith('images/')) {
      return toPublicImageUrl(payload) as unknown as T;
    }
    return payload;
  }

  if (typeof payload !== 'object' || payload instanceof Date) {
    return payload;
  }

  if (seen.has(payload as object)) {
    return payload;
  }
  seen.add(payload as object);

  if (Array.isArray(payload)) {
    return payload.map((item) => resolveMediaUrlsDeep(item, seen)) as unknown as T;
  }

  // Hỗ trợ Mongoose Document (hoặc mọi object có toJSON()) giống hành vi gốc của JSON.stringify
  const maybeJson = payload as { toJSON?: () => unknown };
  if (typeof maybeJson.toJSON === 'function') {
    const plain = maybeJson.toJSON();
    if (plain !== payload) {
      return resolveMediaUrlsDeep(plain, seen) as T;
    }
  }

  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(payload as Record<string, unknown>)) {
    result[key] = resolveMediaUrlsDeep(val, seen);
  }
  return result as T;
}
