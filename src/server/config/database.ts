/**
 * @file database.ts
 * @description Quản lý kết nối MongoDB sử dụng Mongoose ODM cho Authentic Haute Parfumerie.
 * Hỗ trợ auto-reconnect, logging trạng thái kết nối và ngắt kết nối an toàn (Graceful Shutdown).
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env['MONGODB_URI'] || 'mongodb://127.0.0.1:27017/Authentic';

let connectionPromise: Promise<typeof mongoose> | null = null;

/**
 * Đăng ký listener sự kiện cho kết nối Mongoose một cách an toàn.
 * Đảm bảo chỉ đăng ký tối đa 1 listener duy nhất, tránh MaxListenersExceededWarning
 * khi máy chủ SSR / HMR reload liên tục trong quá trình phát triển.
 */
function ensureConnectionListeners(): void {
  // Nâng trần MaxListeners để tương thích với SSR dev watcher
  if (mongoose.connection.getMaxListeners() < 30) {
    mongoose.connection.setMaxListeners(30);
  }

  // Chỉ gắn listener nếu chưa từng được đăng ký
  if (mongoose.connection.listenerCount('disconnected') === 0) {
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ [MongoDB] Disconnected from database.');
    });
  }

  if (mongoose.connection.listenerCount('error') === 0) {
    mongoose.connection.on('error', (err) => {
      console.error('❌ [MongoDB] Runtime connection error:', err);
    });
  }
}

export async function connectDatabase(): Promise<typeof mongoose> {
  ensureConnectionListeners();

  // 1: Đã kết nối thành công trước đó
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  // 2: Đang trong quá trình kết nối (Connecting)
  if (mongoose.connection.readyState === 2 && connectionPromise) {
    return connectionPromise;
  }

  try {
    mongoose.set('strictQuery', true);

    connectionPromise = mongoose.connect(MONGODB_URI, {
      autoIndex: true,
      serverSelectionTimeoutMS: 5000,
    });

    const conn = await connectionPromise;
    console.log(
      `✨ [MongoDB] Connected successfully to database: "${conn.connection.name}" at ${conn.connection.host}:${conn.connection.port}`
    );
    return conn;
  } catch (error) {
    console.error('❌ [MongoDB] Connection error:', error);
    connectionPromise = null;
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    connectionPromise = null;
    console.log('🔒 [MongoDB] Connection closed.');
  }
}
