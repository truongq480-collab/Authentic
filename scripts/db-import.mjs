/**
 * @file db-import.mjs
 * @description Khôi phục toàn bộ database MongoDB từ file `database/export/authentic-full-dump.ejson.json`
 * (giữ nguyên 100% kiểu ObjectId & Date theo chuẩn Extended JSON).
 *
 * Cách dùng:
 *   npm run db:import
 *   hoặc truyền đường dẫn file tùy chọn:
 *   node scripts/db-import.mjs path/to/authentic-full-dump.ejson.json
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import mongoose from 'mongoose';
import 'dotenv/config';

const { EJSON } = mongoose.mongo.BSON;

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/Authentic';
const INPUT_PATH = process.argv[2] || join(process.cwd(), 'database', 'export', 'authentic-full-dump.ejson.json');

async function run() {
  if (!existsSync(INPUT_PATH)) {
    console.error(`❌ Không tìm thấy file backup: ${INPUT_PATH}`);
    console.error('Vui lòng giải nén file backup vào thư mục database/export/ rồi chạy lại.');
    process.exit(1);
  }

  const raw = JSON.parse(readFileSync(INPUT_PATH, 'utf8'));
  const collectionsMap = raw?.collections;
  if (!collectionsMap || typeof collectionsMap !== 'object') {
    console.error('❌ Định dạng file backup không hợp lệ.');
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  let totalInserted = 0;
  const names = Object.keys(collectionsMap);

  for (const name of names) {
    const serializedDocs = Array.isArray(collectionsMap[name]) ? collectionsMap[name] : [];
    const col = db.collection(name);

    await col.deleteMany({});
    if (serializedDocs.length > 0) {
      const docs = serializedDocs.map((doc) => EJSON.deserialize(doc));
      await col.insertMany(docs, { ordered: false });
      totalInserted += docs.length;
    }
    console.log(`  ✓ ${name.padEnd(24)} : đã nhập ${serializedDocs.length} bản ghi`);
  }

  console.log(`\nHoàn tất khôi phục ${names.length} collections (${totalInserted} bản ghi) vào "${db.databaseName}".`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('❌ Lỗi khi nhập MongoDB:', err.message);
  process.exit(1);
});
