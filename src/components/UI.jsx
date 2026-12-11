import { useState } from 'react';
import { Upload, Paperclip, ExternalLink, Loader2 } from 'lucide-react';
import { uploadToGoogleDrive } from '../services/googleDrive';

export function Card({ children, className = '', padding = 'p-6', ...props }) {
  return (
    <div
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  className = '',
  ...props
}) {
  const variants = {
    primary:
      'bg-ffa-blue hover:bg-ffa-blue-dark text-white shadow-xs dark:bg-ffa-gold dark:hover:bg-ffa-gold-dark dark:text-slate-950 font-semibold',
    gold: 'bg-ffa-gold hover:bg-ffa-gold-dark text-slate-950 font-semibold shadow-xs',
    secondary:
      'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700',
    ghost:
      'bg-transparent hover:bg-slate-100 text-slate-700 dark:hover:bg-slate-800 dark:text-slate-300',
    danger:
      'bg-red-600 hover:bg-red-700 text-white font-medium',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
    lg: 'px-5 py-2.5 text-sm gap-2',
  };

  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'slate', className = '' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    blue: 'bg-blue-50 text-ffa-blue border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    gold: 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    green: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    red: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
    purple: 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function Input({ label, className = '', ...props }) {
  return (
    <label className="block space-y-1.5 w-full">
      {label && (
        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
          {label}
        </span>
      )}
      <input
        className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ffa-blue dark:focus:ring-ffa-gold ${className}`}
        {...props}
      />
    </label>
  );
}

export function Select({ label, children, className = '', ...props }) {
  return (
    <label className="block space-y-1.5 w-full">
      {label && (
        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
          {label}
        </span>
      )}
      <select
        className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-ffa-blue dark:focus:ring-ffa-gold ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function Textarea({ label, className = '', rows = 3, ...props }) {
  return (
    <label className="block space-y-1.5 w-full">
      {label && (
        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
          {label}
        </span>
      )}
      <textarea
        rows={rows}
        className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ffa-blue dark:focus:ring-ffa-gold ${className}`}
        {...props}
      />
    </label>
  );
}

export function PageHeader({ title, subtitle, badge, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 no-print">
      <div className="space-y-1">
        {badge && <div className="mb-1">{badge}</div>}
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="text-center py-12 px-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
      {Icon && <Icon className="w-10 h-10 mx-auto mb-3 text-slate-400" />}
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      {description && (
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function FileUploadField({ folder = 'General', value, onChange, label = 'Attach File (Google Drive)' }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const uploadSingleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const uploaded = await uploadToGoogleDrive(file, folder);
      onChange(uploaded);
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    await uploadSingleFile(file);
  };

  const handlePaste = async (e) => {
    if (uploading) return;
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((it) => it.type.startsWith('image/'));
    if (!imgItem) return;
    e.preventDefault();
    const blob = imgItem.getAsFile();
    if (!blob) return;
    const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
    const stamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
    const namedFile = new File([blob], `pasted-image-${stamp}.${ext}`, { type: blob.type });
    await uploadSingleFile(namedFile);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    if (uploading) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) await uploadSingleFile(file);
  };

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
        {label}
      </span>
      <div
        onPaste={handlePaste}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        tabIndex={0}
        className="flex flex-wrap items-center gap-3 p-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 focus:outline-none focus:ring-2 focus:ring-ffa-blue dark:focus:ring-ffa-gold transition-all"
      >
        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer transition-colors">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {uploading ? 'Uploading...' : value ? 'Replace File' : 'Choose File'}
          <input type="file" className="hidden" onChange={handleFile} disabled={uploading} />
        </label>

        {!value && !uploading && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            or click here &amp; press <kbd className="px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-semibold text-[10px]">Ctrl+V</kbd> to paste a screenshot
          </span>
        )}

        {value && (
          <div className="inline-flex items-center gap-2 text-xs bg-blue-50 dark:bg-blue-950/50 text-ffa-blue dark:text-blue-300 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800">
            <Paperclip className="w-3.5 h-3.5" />
            <span className="max-w-[180px] truncate font-medium">{value.name}</span>
            {value.url && (
              <a href={value.url} target="_blank" rel="noreferrer" className="hover:underline inline-flex items-center">
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onChange(null)}
              className="ml-1 text-slate-500 hover:text-red-600 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
