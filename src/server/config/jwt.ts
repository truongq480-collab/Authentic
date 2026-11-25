/**
 * @file jwt.ts
 * @description Nguồn cấu hình JWT Secret tập trung (OWASP A02 / AGENTS.md).
 * Tuyệt đối không hardcode khóa bí mật production trong mã nguồn.
 */

import 'dotenv/config';

const TEST_ONLY_JWT_SECRET = 'vitest-ephemeral-jwt-secret-key-not-for-prod-32c';

export function getJwtSecret(): string {
  const secret = process.env['JWT_SECRET']?.trim();
  if (secret && secret.length >= 16) {
    return secret;
  }

  if (process.env['NODE_ENV'] === 'test' || process.env['VITEST']) {
    return TEST_ONLY_JWT_SECRET;
  }

  throw new Error(
    'FATAL [Security]: Biến môi trường JWT_SECRET chưa được cấu hình (tối thiểu 16 ký tự). Vui lòng kiểm tra file .env.'
  );
}
