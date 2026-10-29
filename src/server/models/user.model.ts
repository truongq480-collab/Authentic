/**
 * @file user.model.ts
 * @description Mongoose Schema cho collection 'users' (Người dùng, Khách hàng & Nhân viên).
 * Hỗ trợ Sổ địa chỉ Haute Parfumerie & Danh sách yêu thích (Wishlist).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export type UserRole = 'CUSTOMER' | 'CASHIER' | 'ADMIN';
export type VipTier = 'STANDARD' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
export type AddressType = 'home' | 'office' | 'salon';

/** Cấu trúc Sổ Địa Chỉ Giao Hàng & Điểm Hẹn Salon Privé */
export interface IUserAddress {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
  fullAddress: string;
  addressType: AddressType;
  isDefault: boolean;
  isVerified?: boolean;
  officeHours?: string;
  handlingInstructions?: string;
  isSalonPickup?: boolean;
  salonOpenHours?: string;
  salonExclusiveNote?: string;
}

/** Sản phẩm trong Danh sách Yêu thích (Wishlist) */
export interface IWishlistItem {
  id: string;
  perfumeId: string;
  name: string;
  brand: string;
  notes: string;
  tag: string;
  decantPrice: number;
  image: string;
}

export interface IUser extends Document {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  avatar?: string;
  isVip: boolean;
  vipTier: VipTier;
  loyaltyPoints: number;
  addresses: IUserAddress[];
  wishlist: IWishlistItem[];
  createdAt: Date;
  updatedAt: Date;
}

const UserAddressSchema = new Schema<IUserAddress>(
  {
    id: { type: String, required: true },
    recipientName: { type: String, required: true },
    phone: { type: String, required: true },
    province: { type: String, required: true },
    district: { type: String, required: true },
    ward: { type: String, required: true },
    streetAddress: { type: String, required: true },
    fullAddress: { type: String, required: true },
    addressType: {
      type: String,
      enum: ['home', 'office', 'salon'],
      default: 'home',
    },
    isDefault: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    officeHours: { type: String },
    handlingInstructions: { type: String },
    isSalonPickup: { type: Boolean, default: false },
    salonOpenHours: { type: String },
    salonExclusiveNote: { type: String },
  },
  { _id: false },
);

const WishlistItemSchema = new Schema<IWishlistItem>(
  {
    id: { type: String, required: true },
    perfumeId: { type: String, required: true },
    name: { type: String, required: true },
    brand: { type: String, required: true },
    notes: { type: String, required: true },
    tag: { type: String, required: true },
    decantPrice: { type: Number, required: true },
    image: { type: String, required: true },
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
    isActive: { type: Boolean, default: true, index: true },
    avatar: { type: String },
    isVip: { type: Boolean, default: false },
    vipTier: {
      type: String,
      enum: ['STANDARD', 'GOLD', 'PLATINUM', 'DIAMOND'],
      default: 'STANDARD',
    },
    loyaltyPoints: { type: Number, default: 0, min: 0 },
    addresses: { type: [UserAddressSchema], default: [] },
    wishlist: { type: [WishlistItemSchema], default: [] },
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

export const UserModel = (mongoose.models['User'] as Model<IUser>) || model<IUser>('User', UserSchema);
