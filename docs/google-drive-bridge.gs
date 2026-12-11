/**
 * FA FFA — Free Google Drive & Email Bridge (Google Apps Script)
 *
 * SECURITY HARDENED:
 * - Verifies every caller's Firebase Auth ID Token via Firebase Identity Toolkit.
 * - Direct email sending (`sendEmail`) is restricted strictly to ADVISOR_EMAILS.
 * - File uploads require a valid signed-in FA FFA user and are capped at 10 MB.
 *
 * UPDATING AN EXISTING DEPLOYMENT (keeps your same /exec URL!):
 * 1. Open https://script.google.com and open your FA FFA bridge project.
 * 2. Paste this entire file into Code.gs, keeping your existing ROOT_FOLDER_ID
 *    and pasting your VITE_FIREBASE_API_KEY (from your .env file) into FIREBASE_WEB_API_KEY.
 * 3. Click Deploy -> Manage deployments -> Edit (pencil icon) -> Version: "New version" -> Deploy.
 * 4. Authorize any requested permissions (UrlFetchApp / MailApp / DriveApp) if prompted.
 */

const ROOT_FOLDER_ID = 'REPLACE_WITH_YOUR_DRIVE_FOLDER_ID';
const FIREBASE_WEB_API_KEY = 'REPLACE_WITH_YOUR_FIREBASE_WEB_API_KEY';
const ADVISOR_EMAILS = [
  'dshepard@fryeburgacademy.org',
  'jsolterjones@fryeburgacademy.org',
];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_EMAIL_RECIPIENTS = 100;

function verifyFirebaseToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    throw new Error('Unauthorized: missing sign-in token.');
  }
  if (!FIREBASE_WEB_API_KEY || FIREBASE_WEB_API_KEY === 'REPLACE_WITH_YOUR_FIREBASE_WEB_API_KEY') {
    throw new Error('Bridge misconfigured: FIREBASE_WEB_API_KEY is not set in Code.gs.');
  }

  const res = UrlFetchApp.fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(FIREBASE_WEB_API_KEY),
    {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ idToken: idToken }),
      muteHttpExceptions: true,
    }
  );

  if (res.getResponseCode() !== 200) {
    throw new Error('Unauthorized: invalid or expired sign-in session.');
  }

  const data = JSON.parse(res.getContentText());
  const user = data && Array.isArray(data.users) && data.users[0];
  if (!user || !user.email) {
    throw new Error('Unauthorized: user account not found.');
  }
  return String(user.email).toLowerCase();
}

function getOrCreateSubfolder(parent, pathStr) {
  const parts = String(pathStr || 'General')
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean);

  let current = parent;
  for (let i = 0; i < parts.length; i++) {
    const name = parts[i];
    const existing = current.getFoldersByName(name);
    current = existing.hasNext() ? existing.next() : current.createFolder(name);
  }
  return current;
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const callerEmail = verifyFirebaseToken(body.idToken);

    // ACTION 1: Send Chapter Email (Strictly Advisor-only)
    if (body.action === 'sendEmail') {
      if (ADVISOR_EMAILS.indexOf(callerEmail) === -1) {
        throw new Error('Forbidden: only Chapter Advisors can send chapter emails.');
      }
      const recipients = Array.isArray(body.bcc)
        ? body.bcc.map((r) => String(r || '').trim()).filter(Boolean)
        : [];
      if (recipients.length === 0) {
        throw new Error('No recipient email addresses provided.');
      }
      if (recipients.length > MAX_EMAIL_RECIPIENTS) {
        throw new Error('Too many recipients in one batch (max ' + MAX_EMAIL_RECIPIENTS + ').');
      }
      const subject = String(body.subject || 'Fryeburg Academy FFA Update').slice(0, 200);
      const message = String(body.body || '').slice(0, 15000);
      const senderEmail = Session.getActiveUser().getEmail();

      MailApp.sendEmail({
        to: senderEmail || recipients[0],
        bcc: recipients.join(','),
        subject: subject,
        body: message,
        name: 'Fryeburg Academy FFA Chapter',
      });

      return ContentService.createTextOutput(
        JSON.stringify({
          ok: true,
          sentCount: recipients.length,
          remainingDailyQuota: MailApp.getRemainingDailyQuota(),
        })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    // ACTION 2 (Default): Upload File to Google Drive (Signed-in FA FFA users only)
    const bytes = Utilities.base64Decode(body.data || '');
    if (bytes.length > MAX_UPLOAD_BYTES) {
      throw new Error('File exceeds the 10 MB upload limit.');
    }

    const root = DriveApp.getFolderById(ROOT_FOLDER_ID);
    const targetFolder = getOrCreateSubfolder(root, body.folder || 'General');

    const blob = Utilities.newBlob(
      bytes,
      body.mimeType || 'application/octet-stream',
      String(body.fileName || 'upload').slice(0, 180)
    );
    const file = targetFolder.createFile(blob);

    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        fileId: file.getId(),
        fileName: file.getName(),
        url: file.getUrl(),
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: err.message })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
