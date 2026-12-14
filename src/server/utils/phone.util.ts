/**
 * @file phone.util.ts
 * @description Chuẩn hóa và kiểm tra hợp lệ số điện thoại Việt Nam dùng chung cho xác thực OTP & tài khoản.
 */

const VN_PHONE_REGEX = /^0(3|5|7|8|9)\d{8}$/;

/**
 * Chuẩn hóa số điện thoại về dạng `0xxxxxxxxx` (10 chữ số, đầu số Việt Nam).
 * Hỗ trợ các định dạng nhập vào: `0918 345 678`, `+84918345678`, `84918345678`, `0918-345-678`.
 */
export function normalizeVietnamPhone(rawPhone: string): string {
  const digits = (rawPhone || '').replace(/[^\d+]/g, '').trim();
  if (!digits) return '';

  let normalized = digits;
  if (normalized.startsWith('+84')) {
    normalized = '0' + normalized.slice(3);
  } else if (normalized.startsWith('84') && normalized.length >= 11) {
    normalized = '0' + normalized.slice(2);
  }

  return normalized;
}

/**
 * Kiểm tra số điện thoại di động Việt Nam hợp lệ (10 số).
 */
export function isValidVietnamPhone(rawPhone: string): boolean {
  const normalized = normalizeVietnamPhone(rawPhone);
  return VN_PHONE_REGEX.test(normalized);
}

/**
 * Chuyển đổi số điện thoại sang chuẩn quốc tế E.164 (`+84xxxxxxxxx`) cho Twilio/quốc tế.
 */
export function toE164VietnamPhone(rawPhone: string): string {
  const normalized = normalizeVietnamPhone(rawPhone);
  if (!normalized.startsWith('0')) return normalized;
  return '+84' + normalized.slice(1);
}

/**
 * Che một phần số điện thoại khi hiển thị trên UI (`0918 ••• 678`).
 */
export function maskVietnamPhone(rawPhone: string): string {
  const normalized = normalizeVietnamPhone(rawPhone);
  if (normalized.length < 7) return normalized;
  return `${normalized.slice(0, 4)} ••• ${normalized.slice(-3)}`;
}
