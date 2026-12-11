/**
 * Formats ISO date strings (YYYY-MM-DD or full ISO timestamp) as MM/DD/YYYY.
 */
export function formatDate(value) {
  if (!value) return '';
  const str = String(value).trim();
  const ymd = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymd) {
    return `${ymd[2]}/${ymd[3]}/${ymd[1]}`;
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getDate()).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

export function formatMonth(ym) {
  if (!ym) return '';
  const match = String(ym).match(/^(\d{4})-(\d{2})/);
  if (!match) return ym;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(amount) || 0);
}

/**
 * Returns a browser-renderable image URL for uploaded attachments (Google Drive or local/direct).
 */
export function getDisplayImageUrl(attachment) {
  if (!attachment) return '';
  const url = typeof attachment === 'string' ? attachment : attachment.url || '';
  const mime = typeof attachment === 'object' ? attachment.mimeType || '' : '';
  const name = typeof attachment === 'object' ? attachment.name || '' : url;

  const isImg =
    mime.startsWith('image/') ||
    /\.(png|jpe?g|gif|webp|svg)$/i.test(name) ||
    url.startsWith('blob:') ||
    url.startsWith('data:image/');

  if (!isImg && !url.includes('drive.google.com')) return '';

  // Convert Google Drive file links to high-res thumbnail URLs that render cleanly in <img>
  const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1200`;
  }
  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch && url.includes('drive.google.com')) {
    return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w1200`;
  }

  return isImg ? url : '';
}
