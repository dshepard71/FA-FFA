/**
 * Google Drive Upload Service
 *
 * Uses a Google Apps Script Web App bridge (see docs/google-drive-bridge.gs)
 * so files upload directly to your chapter's organized Google Drive folders
 * without requiring Firebase Blaze Storage or per-student Google OAuth.
 */

import { auth } from './firebase';

const SETTINGS_KEY = 'fa_ffa_drive_bridge_url';
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

async function getCurrentIdToken() {
  if (!auth?.currentUser) return '';
  return auth.currentUser.getIdToken();
}

export function getDriveBridgeUrl() {
  return (
    localStorage.getItem(SETTINGS_KEY) ||
    import.meta.env.VITE_GOOGLE_DRIVE_BRIDGE_URL ||
    ''
  );
}

export function setDriveBridgeUrl(url) {
  if (url?.trim()) {
    localStorage.setItem(SETTINGS_KEY, url.trim());
  } else {
    localStorage.removeItem(SETTINGS_KEY);
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result || '';
      const base64 = String(result).split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function uploadToGoogleDrive(file, folder = 'General') {
  if (!file) throw new Error('No file selected');

  const bridgeUrl = getDriveBridgeUrl();

  // Live Google Drive bridge upload
  if (bridgeUrl) {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('File is larger than the 10 MB upload limit.');
    }
    const [base64, idToken] = await Promise.all([fileToBase64(file), getCurrentIdToken()]);
    const response = await fetch(bridgeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        idToken,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        folder,
        data: base64,
      }),
    });

    if (!response.ok) {
      throw new Error(`Google Drive upload failed (${response.status})`);
    }

    const payload = await response.json();
    if (!payload.ok) {
      throw new Error(payload.error || 'Google Drive upload error');
    }

    return {
      id: payload.fileId,
      name: payload.fileName || file.name,
      url: payload.url,
      folder,
      size: file.size,
      mimeType: file.type,
      uploadedAt: new Date().toISOString(),
      mode: 'drive',
    };
  }

  // Demo / local fallback when Drive bridge URL isn't configured yet
  await new Promise((r) => setTimeout(r, 500));
  const localUrl = URL.createObjectURL(file);
  return {
    id: `local_${Date.now()}`,
    name: file.name,
    url: localUrl,
    folder,
    size: file.size,
    mimeType: file.type,
    uploadedAt: new Date().toISOString(),
    mode: 'demo',
  };
}

export async function sendChapterEmailViaBridge({ bcc, subject, body }) {
  const bridgeUrl = getDriveBridgeUrl();
  if (!bridgeUrl) {
    throw new Error('Google Apps Script bridge URL is not configured.');
  }

  const idToken = await getCurrentIdToken();
  const response = await fetch(bridgeUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      idToken,
      action: 'sendEmail',
      bcc,
      subject,
      body,
    }),
  });

  if (!response.ok) {
    throw new Error(`Email send failed (${response.status})`);
  }

  const payload = await response.json();
  if (!payload.ok) {
    throw new Error(payload.error || 'Apps Script email error');
  }

  return payload;
}
