/**
 * @file inventory.model.ts
 * @description Mongoose Schema cho collection 'inventories' (Quản lý kho cấp độ Chai Gốc Flacon).
 * Quản lý chi tiết chai mở nắp #1, các chai nguyên seal dự phòng và ngưỡng cảnh báo cận đáy 15ml.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export type FlaconStatus = 'OPEN' | 'SEALED' | 'FINISHED';

export interface IPhysicalFlacon {
  flaconId: string;
  bottleNumber: number;
  batchCode: string;
  originalCapacityMl: number;
  currentJuiceMl: number;
  status: FlaconStatus;
  openedAt?: Date;
  finishedAt?: Date;
  note?: string;
}

export interface IProductFlaconInventory extends Document {
  productId: string;
  productName: string;
  brand: string;
  activeFlacon?: IPhysicalFlacon;
  sealedFlacons: IPhysicalFlacon[];
  sealedCount: number;
  totalVolumeMl: number;
  minAlertMl: number;
  isNearEmptyAlert: boolean;
  lastUpdated: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PhysicalFlaconSchema = new Schema<IPhysicalFlacon>(
  {
    flaconId: { type: String, required: true },
    bottleNumber: { type: Number, required: true },
    batchCode: { type: String, required: true },
    originalCapacityMl: { type: Number, required: true, min: 1 },
    currentJuiceMl: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['OPEN', 'SEALED', 'FINISHED'],
      required: true,
      default: 'SEALED',
    },
    openedAt: { type: Date },
    finishedAt: { type: Date },
    note: { type: String },
  },
  { _id: false },
);

const ProductFlaconInventorySchema = new Schema<IProductFlaconInventory>(
  {
    productId: { type: String, required: true, unique: true, index: true },
    productName: { type: String, required: true },
    brand: { type: String, required: true, index: true },
    activeFlacon: { type: PhysicalFlaconSchema },
    sealedFlacons: { type: [PhysicalFlaconSchema], default: [] },
    sealedCount: { type: Number, default: 0, min: 0 },
    totalVolumeMl: { type: Number, default: 0, min: 0 },
    minAlertMl: { type: Number, default: 15 },
    isNearEmptyAlert: { type: Boolean, default: false, index: true },
    lastUpdated: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    collection: 'inventories',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

export const InventoryModel =
  (mongoose.models['Inventory'] as Model<IProductFlaconInventory>) ||
  model<IProductFlaconInventory>('Inventory', ProductFlaconInventorySchema);
