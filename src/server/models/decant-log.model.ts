/**
 * @file decant-log.model.ts
 * @description Mongoose Schema cho collection 'decant_logs' (Nhật ký trạm san chiết & khấu trừ kho).
 * Ghi nhận hao hụt bay hơi 1.5% và trừ kho tinh dầu Flacon thực tế.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IDecantDeductionLog extends Document {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  flaconId: string;
  batchCode: string;
  volumeExtractedMl: number;
  evaporationLossMl: number;
  totalJuiceDeductedMl: number;
  vialSizeMl: number;
  technicianName: string;
  extractedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DecantDeductionLogSchema = new Schema<IDecantDeductionLog>(
  {
    id: { type: String, required: true, unique: true, index: true },
    orderId: { type: String, required: true, index: true },
    productId: { type: String, required: true, index: true },
    productName: { type: String, required: true },
    flaconId: { type: String, required: true, index: true },
    batchCode: { type: String, required: true },
    volumeExtractedMl: { type: Number, required: true, min: 0 },
    evaporationLossMl: { type: Number, required: true, min: 0 },
    totalJuiceDeductedMl: { type: Number, required: true, min: 0 },
    vialSizeMl: { type: Number, required: true, min: 0 },
    technicianName: { type: String, required: true, index: true },
    extractedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    collection: 'decant_logs',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

export const DecantLogModel =
  (mongoose.models['DecantLog'] as Model<IDecantDeductionLog>) ||
  model<IDecantDeductionLog>('DecantLog', DecantDeductionLogSchema);
