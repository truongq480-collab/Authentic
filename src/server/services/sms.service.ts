/**
 * @file sms.service.ts
 * @description Dịch vụ gửi tin nhắn SMS OTP hỗ trợ nhà mạng thật (eSMS, SpeedSMS, Twilio)
 * và chế độ giả lập phát triển (mock) khi chưa cấu hình API Key trong `.env`.
 */

import { AppError } from '../middlewares/error.middleware';
import { normalizeVietnamPhone, toE164VietnamPhone } from '../utils/phone.util';

export type SmsProviderType = 'esms' | 'speedsms' | 'twilio' | 'mock';

export interface SmsSendResult {
  provider: SmsProviderType;
  delivered: boolean;
  /** Chỉ trả về khi ở chế độ dev mock để kiểm thử luồng trên localhost */
  devOtpPreview?: string;
}

export class SmsService {
  private getProvider(): SmsProviderType {
    const raw = (process.env['SMS_PROVIDER'] || '').trim().toLowerCase();
    if (raw === 'esms' || raw === 'speedsms' || raw === 'twilio' || raw === 'mock') {
      return raw;
    }
    return 'mock';
  }

  /**
   * Gửi mã OTP 6 chữ số tới đúng số điện thoại người dùng.
   */
  async sendOtp(phone: string, otpCode: string, ttlSeconds: number): Promise<SmsSendResult> {
    const normalizedPhone = normalizeVietnamPhone(phone);
    const ttlMinutes = Math.max(1, Math.round(ttlSeconds / 60));
    const message = `[AUTHENTIC] Ma xac thuc OTP dang ky tai khoan cua quy khach la ${otpCode}. Hieu luc trong ${ttlMinutes} phut. Khong chia se ma nay.`;
    const provider = this.getProvider();

    if (provider === 'esms') {
      await this.sendViaEsms(normalizedPhone, message);
      return { provider: 'esms', delivered: true };
    }

    if (provider === 'speedsms') {
      await this.sendViaSpeedSms(normalizedPhone, message);
      return { provider: 'speedsms', delivered: true };
    }

    if (provider === 'twilio') {
      await this.sendViaTwilio(normalizedPhone, message);
      return { provider: 'twilio', delivered: true };
    }

    // Chế độ Mock: chỉ cho phép khi chưa ở production
    const isProd = process.env['NODE_ENV'] === 'production';
    if (isProd) {
      throw new AppError(
        503,
        'Hệ thống gửi SMS OTP chưa được cấu hình nhà mạng trong môi trường production.'
      );
    }

    console.info(`\n[SMS-OTP DEV] Gửi tới SĐT ${normalizedPhone} | Mã OTP: ${otpCode} (hết hạn sau ${ttlMinutes} phút)\n`);
    return {
      provider: 'mock',
      delivered: true,
      devOtpPreview: otpCode,
    };
  }

  private async sendViaEsms(phone: string, content: string): Promise<void> {
    const apiKey = process.env['SMS_API_KEY'] || '';
    const secretKey = process.env['SMS_SECRET_KEY'] || '';
    const brandName = process.env['SMS_BRANDNAME'] || 'AUTHENTIC';

    if (!apiKey || !secretKey) {
      throw new AppError(500, 'Thiếu SMS_API_KEY hoặc SMS_SECRET_KEY cho cổng eSMS.');
    }

    const res = await fetch(
      'https://rest.esms.vn/MainService.svc/json/SendMultipleMessage_V4_post_json/',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ApiKey: apiKey,
          SecretKey: secretKey,
          Phone: phone,
          Content: content,
          Brandname: brandName,
          SmsType: '2',
        }),
      }
    );

    const data = (await res.json().catch(() => ({}))) as { CodeResult?: string; ErrorMessage?: string };
    if (!res.ok || (data.CodeResult && data.CodeResult !== '100')) {
      throw new AppError(502, data.ErrorMessage || 'Không thể gửi tin nhắn OTP qua cổng eSMS.');
    }
  }

  private async sendViaSpeedSms(phone: string, content: string): Promise<void> {
    const accessToken = process.env['SMS_API_KEY'] || '';
    const sender = process.env['SMS_BRANDNAME'] || '';

    if (!accessToken) {
      throw new AppError(500, 'Thiếu SMS_API_KEY (Access Token) cho cổng SpeedSMS.');
    }

    const authHeader = 'Basic ' + Buffer.from(`${accessToken}:x`).toString('base64');
    const res = await fetch('https://api.speedsms.vn/index.php/sms/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        to: [phone],
        content,
        sms_type: sender ? 2 : 5,
        sender: sender || undefined,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { status?: string; message?: string };
    if (!res.ok || data.status !== 'success') {
      throw new AppError(502, data.message || 'Không thể gửi tin nhắn OTP qua SpeedSMS.');
    }
  }

  private async sendViaTwilio(phone: string, content: string): Promise<void> {
    const accountSid = process.env['SMS_API_KEY'] || '';
    const authToken = process.env['SMS_SECRET_KEY'] || '';
    const fromPhone = process.env['SMS_BRANDNAME'] || '';

    if (!accountSid || !authToken || !fromPhone) {
      throw new AppError(500, 'Thiếu cấu hình Twilio (SMS_API_KEY, SMS_SECRET_KEY, SMS_BRANDNAME).');
    }

    const authHeader = 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const params = new URLSearchParams({
      To: toE164VietnamPhone(phone),
      From: fromPhone,
      Body: content,
    });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: authHeader,
        },
        body: params.toString(),
      }
    );

    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { message?: string };
      throw new AppError(502, errData.message || 'Không thể gửi tin nhắn OTP qua Twilio.');
    }
  }
}

export const smsService = new SmsService();
