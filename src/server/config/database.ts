/**
 * @file database.ts
 * @description Quản lý kết nối MongoDB sử dụng Mongoose ODM cho Authentic Haute Parfumerie.
 * Hỗ trợ auto-reconnect, logging trạng thái kết nối và ngắt kết nối an toàn (Graceful Shutdown).
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env['MONGODB_URI'] || 'mongodb://127.0.0.1:27017/Authentic';

export async function connectDatabase(): Promise<typeof mongoose> {
  try {
    if (mongoose.connection.readyState === 1) {
      console.log('💎 [MongoDB] Already connected to:', mongoose.connection.name);
      return mongoose;
    }

    mongoose.set('strictQuery', true);

    const conn = await mongoose.connect(MONGODB_URI, {
      autoIndex: true,
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`✨ [MongoDB] Connected successfully to database: "${conn.connection.name}" at ${conn.connection.host}:${conn.connection.port}`);
    return conn;
  } catch (error) {
    console.error('❌ [MongoDB] Connection error:', error);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('🔒 [MongoDB] Connection closed.');
  }
}

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️ [MongoDB] Disconnected from database.');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ [MongoDB] Runtime connection error:', err);
});
