import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import {
  getPublicBaseUrl,
  toPublicImageUrl,
  stripBaseUrlForStorage,
  normalizeImageForStorage,
  resolveMediaUrlsDeep,
} from './media.util';

describe('media.util — Chuẩn hóa domain & đường dẫn hình ảnh cho API', () => {
  const originalBaseUrl = process.env['APP_BASE_URL'];

  beforeEach(() => {
    process.env['APP_BASE_URL'] = 'http://localhost:4200';
  });

  afterEach(() => {
    if (originalBaseUrl === undefined) {
      delete process.env['APP_BASE_URL'];
    } else {
      process.env['APP_BASE_URL'] = originalBaseUrl;
    }
  });

  it('ghép APP_BASE_URL vào đường dẫn /images/... khi render ra API', () => {
    expect(getPublicBaseUrl()).toBe('http://localhost:4200');
    expect(toPublicImageUrl('/images/hero-main-authentic.jpg')).toBe(
      'http://localhost:4200/images/hero-main-authentic.jpg'
    );

    process.env['APP_BASE_URL'] = 'https://authentic.vn/';
    expect(toPublicImageUrl('/images/localized/asset-1.jpg')).toBe(
      'https://authentic.vn/images/localized/asset-1.jpg'
    );
  });

  it('tách bỏ domain để chỉ lưu đường dẫn tương đối /images/... vào MongoDB', () => {
    expect(stripBaseUrlForStorage('http://localhost:4200/images/localized/asset-1.jpg')).toBe(
      '/images/localized/asset-1.jpg'
    );
    expect(stripBaseUrlForStorage('https://cdn.example.com/photo.jpg')).toBe(
      'https://cdn.example.com/photo.jpg'
    );
  });

  it('lưu ảnh Base64 thành file vật lý trong public/images/uploads và trả đường dẫn /images/uploads/...', () => {
    // 1x1 transparent PNG
    const tinyPngBase64 =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    const storedPath = normalizeImageForStorage(tinyPngBase64, 'test');
    expect(storedPath).toMatch(/^\/images\/uploads\/test\/test-\d+-[a-f0-9]+\.png$/);

    const diskPath = join(process.cwd(), 'public', storedPath.replace(/^\//, ''));
    expect(existsSync(diskPath)).toBe(true);

    // Dọn file test sau khi kiểm tra
    unlinkSync(diskPath);
  });

  it('resolveMediaUrlsDeep tự động gắn APP_BASE_URL cho mọi trường ảnh trong phản hồi API', () => {
    const response = resolveMediaUrlsDeep({
      success: true,
      data: {
        thumbnail: '/images/hero-main-authentic.jpg',
        images: ['/images/a.jpg', 'https://external.com/b.jpg'],
        nested: { image: '/images/uploads/banners/b1.webp' },
      },
    });

    expect(response.data.thumbnail).toBe('http://localhost:4200/images/hero-main-authentic.jpg');
    expect(response.data.images).toEqual([
      'http://localhost:4200/images/a.jpg',
      'https://external.com/b.jpg',
    ]);
    expect(response.data.nested.image).toBe('http://localhost:4200/images/uploads/banners/b1.webp');
  });

  it('resolveMediaUrlsDeep gọi toJSON() trước khi duyệt để không làm rò rỉ $__ / _doc của Mongoose Document', () => {
    const fakeMongooseDoc = {
      $__: { activePaths: {} },
      $isNew: false,
      _doc: { id: 'PROD-1', name: 'Test', thumbnail: '/images/test.jpg' },
      toJSON() {
        return { id: 'PROD-1', name: 'Test', thumbnail: '/images/test.jpg', isActive: false };
      },
    };

    const resolved = resolveMediaUrlsDeep({ success: true, data: fakeMongooseDoc }) as unknown as {
      success: boolean;
      data: Record<string, unknown>;
    };

    expect(resolved.data['$__']).toBeUndefined();
    expect(resolved.data['_doc']).toBeUndefined();
    expect(resolved.data['id']).toBe('PROD-1');
    expect(resolved.data['isActive']).toBe(false);
    expect(resolved.data['thumbnail']).toBe('http://localhost:4200/images/test.jpg');
  });
});
