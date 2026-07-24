import dotenv from 'dotenv';
import path from 'path';

const envPath = path.resolve(process.cwd(), '.env.local');

console.log(`[Test Setup] Loading environment variables from: ${envPath}`);

const result = dotenv.config({ path: envPath, override: true });

if (result.error) {
  console.error('[Test Setup] Error loading .env.local:', result.error);
} else {
  console.log('[Test Setup] FIREBASE_STORAGE_BUCKET:', process.env.FIREBASE_STORAGE_BUCKET);
}