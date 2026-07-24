import { initializeApp, getApps } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';

if (getApps().length === 0) {
  initializeApp({
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  });
}

const defaultBucket = getStorage().bucket();

export interface UploadOptions {
  maxRetries?: number;
  sleepFn?: (ms: number) => Promise<void>;
  randomFn?: () => number;
  bucketOverride?: typeof defaultBucket;
}

export async function uploadGzippedJson(
  destinationPath: string,
  jsonData: object,
  options?: UploadOptions
): Promise<void> {
  const maxRetries = options?.maxRetries ?? 3;
  const sleep = options?.sleepFn ?? ((ms: number) => new Promise((res) => setTimeout(res, ms)));
  const random = options?.randomFn ?? Math.random;
  const bucket = options?.bucketOverride ?? defaultBucket;

  const jsonString = JSON.stringify(jsonData);
  const compressedBuffer = Bun.gzipSync(jsonString);
  const file = bucket.file(destinationPath);

  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      await file.save(Buffer.from(compressedBuffer), {
        metadata: {
          contentType: 'application/json; charset=utf-8',
          contentEncoding: 'gzip',
          cacheControl: 'public, max-age=31536000, immutable',
        },
        resumable: false,
        validation: false,
      });
      return;
    } catch (error) {
      attempt++;
      if (attempt >= maxRetries) {
        console.error(`[Upload Error] Max retries reached for: ${destinationPath}`);
        throw error;
      }
      const baseDelay = Math.pow(2, attempt - 1) * 1000;
      const jitter = Math.floor(random() * 200);
      await sleep(baseDelay + jitter);
    }
  }
}