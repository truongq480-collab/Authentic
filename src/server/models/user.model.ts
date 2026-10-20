/**
 * @file user.model.ts
 * @description Mongoose Schema cho collection 'users' (Người dùng, Khách hàng & Nhân viên).
 */

import { Schema, model, Document } from 'mongoose';

export type UserRole = 'CUSTOMER' | 'CASHIER' | 'ADMIN';
export type VipTier = 'STANDARD' | 'GOLD' | 'PLATINUM' | 'DIAMOND';

export interface IUserAddress {
  fullName: string;
  phone: string;
  addressLine: string;
  ward?: string;
  district?: string;
  city: string;
  isDefault?: boolean;
}

export interface IUser extends Document {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  role: UserRole;
  avatar?: string;
  isVip: boolean;
  vipTier: VipTier;
  loyaltyPoints: number;
  addresses: IUserAddress[];
  createdAt: Date;
  updatedAt: Date;
}

const UserAddressSchema = new Schema<IUserAddress>(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    addressLine: { type: String, required: true },
    ward: { type: String },
    district: { type: String },
    city: { type: String, required: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false },
);

const UserSchema = new Schema<IUser>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: ['CUSTOMER', 'CASHIER', 'ADMIN'],
      default: 'CUSTOMER',
      index: true,
    },
    avatar: { type: String },
    isVip: { type: Boolean, default: false },
    vipTier: {
      type: String,
      enum: ['STANDARD', 'GOLD', 'PLATINUM', 'DIAMOND'],
      default: 'STANDARD',
    },
    loyaltyPoints: { type: Number, default: 0, min: 0 },
    addresses: { type: [UserAddressSchema], default: [] },
  },
  {
    timestamps: true,
    collection: 'users',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        delete (ret as Record<string, unknown>)['password'];
        return ret;
      },
    },
  },
);

export const UserModel = model<IUser>('User', UserSchema);
