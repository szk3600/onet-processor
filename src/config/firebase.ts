// src/config/firebase.ts
import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';

const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

if (!serviceAccountString) {
  console.error('[Firebase Admin] Error: FIREBASE_SERVICE_ACCOUNT_KEY is not set.');
  throw new Error(
    'FIREBASE_SERVICE_ACCOUNT_KEY 環境変数が設定されていません。.env ファイルを確認してください。'
  );
}

// ⚠️ ご自身の Storage バケット名を指定（環境変数にするか、直接入力）
const STORAGE_BUCKET = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'YOUR_PROJECT_ID.firebasestorage.app';

let app;

if (getApps().length === 0) {
  try {
    const serviceAccount = JSON.parse(serviceAccountString);
    app = initializeApp({
      credential: cert(serviceAccount),
      storageBucket: STORAGE_BUCKET,
    });
  } catch (error) {
    console.error('[Firebase Admin] Failed to parse service account key or initialize app.', error);
    throw new Error(
      'Firebase Admin SDK の初期化に失敗しました。FIREBASE_SERVICE_ACCOUNT_KEY の JSON フォーマットを確認してください。'
    );
  }
} else {
  app = getApp();
}

// Storage バケットのインスタンスをエクスポート
export const bucket = getStorage(app).bucket();