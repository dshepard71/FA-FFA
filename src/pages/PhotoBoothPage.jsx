import { useState } from 'react';
import {
  Camera,
  Plus,
  Trash2,
  ExternalLink,
  X,
  Image as ImageIcon,
  FolderUp,
  Loader2,
  Pencil,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { uploadToGoogleDrive } from '../services/googleDrive';
import { isAdvisor, hasOfficerPosition } from '../data/constants';
import { formatDate, getDisplayImageUrl } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Textarea,
  Select,
  PageHeader,
  EmptyState,
} from '../components/UI';

const DEFAULT_ALBUMS = [
  'Chapter Meetings & Socials',
  'CDE & LDE Contests',
  'Spring Banquet',
  'Fryeburg Fair & Youth Show',
  'Maine State Convention',
  'Greenhouse & SAEs',
  'Community Service',
];

const isPhotoApproved = (p) => !p.status || p.status === 'approved';

export default function PhotoBoothPage() {
  const { profile } = useAuth();
  const { data: photos, add, update, remove } = useCollection('chapterPhotos');

  const uid = profile?.uid || profile?.id;
  const advisor = isAdvisor(profile);
  const canModerate = advisor || hasOfficerPosition(profile, 'reporter');

  const [viewMode, setViewMode] = useState('gallery'); // 'gallery' | 'pending'
  const [selectedAlbum, setSelectedAlbum] = useState('All');
  const [showUpload, setShowUpload] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [editForm, setEditForm] = useState({
    album: DEFAULT_ALBUMS[0],
    customAlbum: '',
    caption: '',
    description: '',
    date: '',
  });
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState('');

  const [form, setForm] = useState({
    album: DEFAULT_ALBUMS[0],
    customAlbum: '',
    caption: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState({ active: false, current: 0, total: 0 });
  const [uploadError, setUploadError] = useState('');

  const approvedPhotos = photos.filter(isPhotoApproved);
  const pendingPhotos = photos
    .filter((p) => p.status === 'pending')
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const myPendingPhotos = pendingPhotos.filter((p) => p.uploadedByUid === uid);

  const existingAlbums = Array.from(
    new Set([...DEFAULT_ALBUMS, ...photos.map((p) => p.album).filter(Boolean)])
  );

  const visiblePhotos = (
    selectedAlbum === 'All'
      ? approvedPhotos
      : approvedPhotos.filter((p) => p.album === selectedAlbum)
  ).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const handleFileSelection = (e) => {
    const files = Array.from(e.target.files || []).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|heic)$/i.test(f.name)
    );
    setSelectedFiles(files);
    setUploadError('');
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      alert('Please select one or more photos (or an entire folder).');
      return;
    }
    const finalAlbum =
      form.album === '__custom__' ? form.customAlbum.trim() || 'Chapter Events' : form.album;
    const driveFolder = `Photo Booth/${finalAlbum}`;

    setUploadProgress({ active: true, current: 0, total: selectedFiles.length });
    setUploadError('');
    setUploadSuccessMsg('');

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const rawFile = selectedFiles[i];
        setUploadProgress({ active: true, current: i + 1, total: selectedFiles.length });
        const uploaded = await uploadToGoogleDrive(rawFile, driveFolder);
        await add({
          album: finalAlbum,
          caption:
            selectedFiles.length === 1 && form.caption.trim()
              ? form.caption.trim()
              : form.caption.trim()
                ? `${form.caption.trim()} (${i + 1})`
                : rawFile.name.replace(/\.[^.]+$/, ''),
          description: form.description.trim(),
          date: form.date,
          file: uploaded,
          status: advisor ? 'approved' : 'pending',
          approvedBy: advisor ? 'Advisor' : '',
          approvedAt: advisor ? new Date().toISOString() : '',
          uploadedByUid: uid,
          uploadedByName: profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Member',
        });
      }
      const count = selectedFiles.length;
      setSelectedFiles([]);
      setForm({
        album: DEFAULT_ALBUMS[0],
        customAlbum: '',
        caption: '',
        description: '',
        date: new Date().toISOString().slice(0, 10),
      });
      setShowUpload(false);
      setUploadSuccessMsg(
        advisor
          ? `Uploaded ${count} photo${count === 1 ? '' : 's'} directly to the gallery.`
          : `Submitted ${count} photo${count === 1 ? '' : 's'} for Advisor approval. They will appear in the gallery once approved.`
      );
    } catch (err) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploadProgress({ active: false, current: 0, total: 0 });
    }
  };

  const openEditModal = (photo) => {
    const albumExists = existingAlbums.includes(photo.album);
    setEditingPhoto(photo);
    setEditForm({
      album: albumExists ? photo.album : '__custom__',
      customAlbum: albumExists ? '' : photo.album || '',
      caption: photo.caption || '',
      description: photo.description || '',
      date: photo.date || new Date().toISOString().slice(0, 10),
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingPhoto) return;
    const finalAlbum =
      editForm.album === '__custom__'
        ? editForm.customAlbum.trim() || 'Chapter Events'
        : editForm.album;
    const patch = {
      album: finalAlbum,
      caption: editForm.caption.trim() || editingPhoto.caption,
      description: editForm.description.trim(),
      date: editForm.date || editingPhoto.date,
    };
    await update(editingPhoto.id, patch);
    if (lightboxPhoto?.id === editingPhoto.id) {
      setLightboxPhoto({ ...lightboxPhoto, ...patch });
    }
    setEditingPhoto(null);
  };

  const handleApprove = async (photo) => {
    await update(photo.id, {
      status: 'approved',
      approvedBy: 'Advisor',
      approvedAt: new Date().toISOString(),
    });
    if (lightboxPhoto?.id === photo.id) {
      setLightboxPhoto({ ...lightboxPhoto, status: 'approved' });
    }
  };

  const handleApproveAll = async () => {
    if (!confirm(`Approve all ${pendingPhotos.length} pending photo(s) for the gallery?`)) return;
    for (const p of pendingPhotos) {
      await update(p.id, {
        status: 'approved',
        approvedBy: 'Advisor',
        approvedAt: new Date().toISOString(),
      });
    }
    setViewMode('gallery');
  };

  const handleDelete = async (photo) => {
    if (!confirm(`Delete "${photo.caption || 'this photo'}" from the Photo Booth?`)) return;
    await remove(photo.id);
    if (lightboxPhoto?.id === photo.id) setLightboxPhoto(null);
  };

  const renderPhotoCard = (p, { isPendingCard = false } = {}) => {
    const imgUrl = getDisplayImageUrl(p.file);
    const canEdit = canModerate || p.uploadedByUid === uid;
    const canDelete = canModerate || p.uploadedByUid === uid;

    return (
      <Card
        key={p.id}
        padding="p-0"
        className={`overflow-hidden flex flex-col ${
          isPendingCard ? 'ring-2 ring-amber-400/70 dark:ring-amber-500/50' : ''
        }`}
      >
        <div
          onClick={() => setLightboxPhoto(p)}
          className="aspect-4/3 bg-slate-100 dark:bg-slate-950 overflow-hidden cursor-pointer relative group"
        >
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={p.caption}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">
              <ImageIcon className="w-10 h-10" />
            </div>
          )}
          {isPendingCard && (
            <div className="absolute top-2 left-2">
              <Badge tone="amber">Pending Approval</Badge>
            </div>
          )}
        </div>
        <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <Badge tone="blue">{p.album}</Badge>
              <span className="text-[11px] text-slate-500">{formatDate(p.date)}</span>
            </div>
            <p className="text-sm font-semibold leading-snug">{p.caption}</p>
            {p.description && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                {p.description}
              </p>
            )}
            <p className="text-[11px] text-slate-500 mt-1">Uploaded by {p.uploadedByName}</p>
          </div>

          {isPendingCard && advisor && (
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                size="sm"
                variant="success"
                icon={CheckCircle2}
                onClick={() => handleApprove(p)}
                className="flex-1"
              >
                Approve
              </Button>
              <Button size="sm" variant="secondary" icon={Pencil} onClick={() => openEditModal(p)}>
                Edit
              </Button>
              <Button size="sm" variant="danger" icon={Trash2} onClick={() => handleDelete(p)} />
            </div>
          )}

          {(!isPendingCard || !advisor) && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              {p.file?.url ? (
                <a
                  href={p.file.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                >
                  Open in Drive <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-1">
                {canEdit && (
                  <button
                    onClick={() => openEditModal(p)}
                    className="p-1 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                    title="Edit album, caption, or description"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                )}
                {canDelete && (
                  <button
                    onClick={() => handleDelete(p)}
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    title="Delete photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Fryeburg Academy FFA Memories</Badge>}
        title="Chapter Photo Booth"
        subtitle="Shared photo gallery for all chapter events, contests, fairs, and banquets—automatically organized into Google Drive folders."
        actions={
          <Button icon={Plus} onClick={() => setShowUpload((s) => !s)}>
            {showUpload ? 'Close Upload' : 'Upload Event Photo'}
          </Button>
        }
      />

      {uploadSuccessMsg && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-900 dark:text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{uploadSuccessMsg}</span>
          </div>
          <button
            onClick={() => setUploadSuccessMsg('')}
            className="text-emerald-700 dark:text-emerald-300 hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Advisor Approval Mode Switcher */}
      {advisor && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('gallery')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                viewMode === 'gallery'
                  ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Approved Gallery ({approvedPhotos.length})
            </button>
            <button
              onClick={() => setViewMode('pending')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                viewMode === 'pending'
                  ? 'bg-amber-500 text-white'
                  : pendingPhotos.length > 0
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 hover:bg-amber-100'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Pending Advisor Approval ({pendingPhotos.length})
            </button>
          </div>
          {viewMode === 'pending' && pendingPhotos.length > 0 && (
            <Button size="sm" variant="success" icon={CheckCircle2} onClick={handleApproveAll}>
              Approve All ({pendingPhotos.length})
            </Button>
          )}
        </div>
      )}

      {showUpload && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold">Add Photo to Chapter Photo Booth</h2>
            {!advisor && (
              <Badge tone="amber">Advisor approves student uploads before publishing</Badge>
            )}
          </div>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Select
                label="Event Album"
                value={form.album}
                onChange={(e) => setForm({ ...form, album: e.target.value })}
              >
                {existingAlbums.map((al) => (
                  <option key={al} value={al}>
                    {al}
                  </option>
                ))}
                <option value="__custom__">+ Create New Event Album...</option>
              </Select>

              {form.album === '__custom__' && (
                <Input
                  label="New Album Name"
                  placeholder="e.g., Fall Wreath Sale 2026"
                  value={form.customAlbum}
                  onChange={(e) => setForm({ ...form, customAlbum: e.target.value })}
                  required
                />
              )}

              <Input
                label="Event Date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />

              <Input
                label="Caption / Title"
                placeholder="e.g., Vet Science team placing 3rd at States!"
                value={form.caption}
                onChange={(e) => setForm({ ...form, caption: e.target.value })}
              />
            </div>

            <Textarea
              label="Description / Notes (Optional)"
              rows={2}
              placeholder="Add extra context, names of members pictured, or event details..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Choose Photos or an Entire Event Folder (Uploads to Google Drive → Photo Booth)
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <Camera className="w-4 h-4" />
                  Select Photo(s)
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleFileSelection}
                    disabled={uploadProgress.active}
                  />
                </label>

                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-ffa-blue dark:border-ffa-gold bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-950/60 text-xs font-semibold text-ffa-blue dark:text-ffa-gold cursor-pointer">
                  <FolderUp className="w-4 h-4" />
                  Upload Entire Folder
                  <input
                    type="file"
                    webkitdirectory=""
                    directory=""
                    multiple
                    className="hidden"
                    onChange={handleFileSelection}
                    disabled={uploadProgress.active}
                  />
                </label>

                {selectedFiles.length > 0 && (
                  <Badge tone="green">
                    {selectedFiles.length} image{selectedFiles.length === 1 ? '' : 's'} ready to upload
                  </Badge>
                )}
              </div>
              {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowUpload(false)}
                disabled={uploadProgress.active}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                icon={uploadProgress.active ? Loader2 : Camera}
                disabled={selectedFiles.length === 0 || uploadProgress.active}
              >
                {uploadProgress.active
                  ? `Uploading ${uploadProgress.current} of ${uploadProgress.total}...`
                  : advisor
                    ? `Upload ${selectedFiles.length || ''} Photo${selectedFiles.length === 1 ? '' : 's'}`
                    : `Submit ${selectedFiles.length || ''} Photo${selectedFiles.length === 1 ? '' : 's'} for Approval`}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Advisor Pending Queue View */}
      {advisor && viewMode === 'pending' ? (
        pendingPhotos.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="All caught up!"
            description="There are no student photos waiting for Advisor approval right now."
            action={
              <Button variant="secondary" onClick={() => setViewMode('gallery')}>
                Back to Approved Gallery
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingPhotos.map((p) => renderPhotoCard(p, { isPendingCard: true }))}
          </div>
        )
      ) : (
        <>
          {/* Student's Own Pending Uploads Notice */}
          {!advisor && myPendingPhotos.length > 0 && (
            <Card className="border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h2 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  Your Photos Waiting for Advisor Approval ({myPendingPhotos.length})
                </h2>
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-300 mb-3">
                These photos are only visible to you and your Advisor until approved. You can edit
                their album, caption, or description if needed.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {myPendingPhotos.map((p) => renderPhotoCard(p, { isPendingCard: true }))}
              </div>
            </Card>
          )}

          {/* Album Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {['All', ...existingAlbums].map((al) => {
              const count =
                al === 'All'
                  ? approvedPhotos.length
                  : approvedPhotos.filter((p) => p.album === al).length;
              return (
                <button
                  key={al}
                  onClick={() => setSelectedAlbum(al)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    selectedAlbum === al
                      ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {al} ({count})
                </button>
              );
            })}
          </div>

          {/* Photo Grid */}
          {visiblePhotos.length === 0 ? (
            <EmptyState
              icon={ImageIcon}
              title="No photos in this album yet"
              description="Click 'Upload Event Photo' to start building your Fryeburg Academy FFA Photo Booth!"
              action={<Button onClick={() => setShowUpload(true)}>Upload First Photo</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visiblePhotos.map((p) => renderPhotoCard(p))}
            </div>
          )}
        </>
      )}

      {/* Edit Photo Modal */}
      {editingPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingPhoto(null)}
        >
          <div
            className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm">Edit Photo Details & Album</h3>
              <button
                onClick={() => setEditingPhoto(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <Select
                label="Event Album (Move to Another Album)"
                value={editForm.album}
                onChange={(e) => setEditForm({ ...editForm, album: e.target.value })}
              >
                {existingAlbums.map((al) => (
                  <option key={al} value={al}>
                    {al}
                  </option>
                ))}
                <option value="__custom__">+ Create New Event Album...</option>
              </Select>

              {editForm.album === '__custom__' && (
                <Input
                  label="New Album Name"
                  placeholder="e.g., Fall Wreath Sale 2026"
                  value={editForm.customAlbum}
                  onChange={(e) => setEditForm({ ...editForm, customAlbum: e.target.value })}
                  required
                />
              )}

              <Input
                label="Event Date"
                type="date"
                value={editForm.date}
                onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                required
              />

              <Input
                label="Caption / Title"
                value={editForm.caption}
                onChange={(e) => setEditForm({ ...editForm, caption: e.target.value })}
                required
              />

              <Textarea
                label="Description / Details"
                rows={3}
                placeholder="Add context, names of students, or event notes..."
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setEditingPhoto(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="max-w-4xl w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold text-sm">{lightboxPhoto.caption}</p>
                  {lightboxPhoto.status === 'pending' && <Badge tone="amber">Pending Approval</Badge>}
                </div>
                <p className="text-xs text-slate-500">
                  {lightboxPhoto.album} · {formatDate(lightboxPhoto.date)} · Uploaded by{' '}
                  {lightboxPhoto.uploadedByName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {advisor && lightboxPhoto.status === 'pending' && (
                  <Button
                    size="sm"
                    variant="success"
                    icon={CheckCircle2}
                    onClick={() => handleApprove(lightboxPhoto)}
                  >
                    Approve
                  </Button>
                )}
                {(canModerate || lightboxPhoto.uploadedByUid === uid) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Pencil}
                    onClick={() => openEditModal(lightboxPhoto)}
                  >
                    Edit
                  </Button>
                )}
                <button
                  onClick={() => setLightboxPhoto(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[70vh]">
              <img
                src={getDisplayImageUrl(lightboxPhoto.file)}
                alt={lightboxPhoto.caption}
                className="max-h-[70vh] object-contain"
              />
            </div>
            {lightboxPhoto.description && (
              <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
                {lightboxPhoto.description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
