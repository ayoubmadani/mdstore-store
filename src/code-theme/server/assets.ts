// كود نسخة الثيم بالكود من R2 (stores/{storeId}/code/{vid}/…) — النسخة مقفلة فتُحفظ في الذاكرة بلا انتهاء.
import { createHash } from 'node:crypto';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import type { Manifest } from '../contract.ts';

export type CodeAssets = { js: string; css: string; manifest: Manifest; hash: string };

const STORE_ID = /^[0-9a-f-]{36}$/i;
const VID = /^v[a-z0-9]{10}$/;
const mem = new Map<string, Promise<CodeAssets | null>>();

let s3: S3Client | null = null;
const getS3 = () => (s3 ??= new S3Client({
  region: process.env.AWS_REGION || 'auto',
  endpoint: process.env.AWS_ENDPOINT,
  forcePathStyle: process.env.AWS_FORCE_PATH_STYLE === 'true',
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID!, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY! },
}));

async function read(key: string): Promise<string> {
  // تطوير فقط: نسخة مبنية محلياً بدل R2 (LOCAL_CODE_THEMES_DIR/{storeId}/{vid}/bundle.js …)
  const local = process.env.NODE_ENV !== 'production' ? process.env.LOCAL_CODE_THEMES_DIR : undefined;
  if (local) {
    const { readFile } = await import('node:fs/promises');
    try { return await readFile(`${local}/${key.replace(/^stores\//, '').replace('/code/', '/')}`, 'utf8'); } catch { /* ← R2 */ }
  }
  const obj = await getS3().send(new GetObjectCommand({ Bucket: process.env.AWS_S3_BUCKET_NAME!, Key: key }));
  return (obj.Body as any).transformToString();
}

export function validIds(storeId: string, vid: string) { return STORE_ID.test(storeId) && VID.test(vid); }

export function loadCodeAssets(storeId: string, vid: string): Promise<CodeAssets | null> {
  if (!validIds(storeId, vid)) return Promise.resolve(null);
  const key = `${storeId}/${vid}`;
  let p = mem.get(key);
  if (!p) {
    const d = `stores/${storeId}/code/${vid}`;
    p = Promise.all([read(`${d}/bundle.js`), read(`${d}/style.css`).catch(() => ''), read(`${d}/manifest.json`)])
      .then(([js, css, manifest]) => ({ js, css, manifest: JSON.parse(manifest) as Manifest, hash: createHash('sha256').update(js).digest('hex').slice(0, 32) }))
      .catch(() => { mem.delete(key); return null; });
    mem.set(key, p);
    if (mem.size > 200) mem.delete(mem.keys().next().value!);
  }
  return p;
}
