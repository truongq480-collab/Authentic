/**
 * @file db-export.mjs
 * @description Xuất toàn bộ database MongoDB (giữ nguyên 100% kiểu ObjectId & Date theo chuẩn Extended JSON)
 * ra 1 file tổng hợp (`database/export/authentic-full-dump.ejson.json`) cho `npm run db:import`
 * và từng file riêng lẻ trong `database/export/collections/*.json` để có thể nạp bằng MongoDB Compass.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import mongoose from 'mongoose';
import 'dotenv/config';

const { EJSON } = mongoose.mongo.BSON;

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/Authentic';
const EXPORT_DIR = join(process.cwd(), 'database', 'export');
const COLLECTIONS_DIR = join(EXPORT_DIR, 'collections');

async function run() {
  mkdirSync(COLLECTIONS_DIR, { recursive: true });

  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  const collectionNames = collections
    .map((c) => c.name)
    .filter((name) => !name.startsWith('system.'))
    .sort((a, b) => a.localeCompare(b));

  const fullDump = {
    database: db.databaseName,
    exportedAt: new Date().toISOString(),
    collections: {},
  };

  let totalDocs = 0;

  for (const name of collectionNames) {
    const docs = await db.collection(name).find({}).toArray();
    const serializedDocs = docs.map((doc) => EJSON.serialize(doc, { relaxed: false }));
    fullDump.collections[name] = serializedDocs;
    totalDocs += docs.length;

    const singleFile = join(COLLECTIONS_DIR, `${name}.json`);
    writeFileSync(singleFile, JSON.stringify(serializedDocs, null, 2), 'utf8');
    console.log(`  ✓ ${name.padEnd(24)} : ${docs.length} bản ghi`);
  }

  const fullDumpPath = join(EXPORT_DIR, 'authentic-full-dump.ejson.json');
  writeFileSync(fullDumpPath, JSON.stringify(fullDump, null, 2), 'utf8');

  console.log(`\nHoàn tất xuất ${collectionNames.length} collections (${totalDocs} bản ghi).`);
  console.log(`- File gộp (1 lệnh import): ${fullDumpPath}`);
  console.log(`- Thư mục Compass JSON:     ${COLLECTIONS_DIR}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('❌ Lỗi khi xuất MongoDB:', err.message);
  process.exit(1);
});
