/**
 * @file otp-verification.model.ts
 * @description Mongoose Schema lưu trữ phiên mã OTP xác thực SĐT (có MongoDB TTL tự động xóa sau khi hết hạn).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export type OtpPurpose = 'REGISTER';

export interface IOtpVerification extends Document {
  phone: string;
  purpose: OtpPurpose;
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  resendAvailableAt: Date;
  expiresAt: Date;
  verifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const OtpVerificationSchema = new Schema<IOtpVerification>(
  {
    phone: { type: String, required: true, trim: true, index: true },
    purpose: { type: String, enum: ['REGISTER'], default: 'REGISTER', required: true },
    otpHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    resendAvailableAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    verifiedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: 'otp_verifications',
  }
);

OtpVerificationSchema.index({ phone: 1, purpose: 1 }, { unique: true });
OtpVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OtpVerificationModel: Model<IOtpVerification> =
  mongoose.models['OtpVerification'] ||
  model<IOtpVerification>('OtpVerification', OtpVerificationSchema);
