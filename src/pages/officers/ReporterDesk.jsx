import { useState } from 'react';
import { Newspaper, Plus, Trash2, Paperclip, Edit3, Save, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../services/dataStore';
import { formatDate, getDisplayImageUrl } from '../../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  Textarea,
  PageHeader,
  EmptyState,
  FileUploadField,
} from '../../components/UI';

const BLANK_FORM = {
  title: '',
  category: 'Announcement',
  status: 'published',
  body: '',
  linkUrl: '',
  linkLabel: '',
  attachment: null,
};

export default function ReporterDesk() {
  const { profile } = useAuth();
  const { data: posts, add, update, remove } = useCollection('newsPosts');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(BLANK_FORM);

  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(BLANK_FORM);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;
    await add({
      ...form,
      author: profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Chapter Reporter',
      date: new Date().toISOString().slice(0, 10),
    });
    setForm(BLANK_FORM);
    setShowForm(false);
  };

  const startEdit = (post) => {
    setEditingId(post.id);
    setEditDraft({
      title: post.title || '',
      category: post.category || 'Announcement',
      status: post.status || 'published',
      body: post.body || '',
      linkUrl: post.linkUrl || '',
      linkLabel: post.linkLabel || '',
      attachment: post.attachment || null,
    });
  };

  const handleSaveEdit = async (postId) => {
    if (!editDraft.title.trim() || !editDraft.body.trim()) return;
    await update(postId, {
      ...editDraft,
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Public Relations & Media</Badge>}
        title="Reporter’s Desk"
        subtitle="Draft, edit, and publish chapter news, newsletters, and event photos (accessible to the Reporter and Advisors)."
        actions={
          <Button icon={Plus} onClick={() => setShowForm((s) => !s)}>
            New Story / Update
          </Button>
        }
      />

      {showForm && (
        <Card>
          <h2 className="text-base font-bold mb-4">Create Chapter Publication</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <Input
                  label="Headline"
                  placeholder="e.g., Fryeburg Academy FFA Forestry Team Places Top 3 at Regionals!"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <Select
                label="Type"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="Announcement">Chapter Announcement</option>
                <option value="In the News">In the News (Article)</option>
                <option value="News Release">News Release</option>
                <option value="Newsletter">Newsletter Article</option>
                <option value="Social Media">Social Media Feature</option>
                <option value="FFA New Horizons">FFA New Horizons Submission</option>
              </Select>
            </div>

            <Textarea
              label="Story / Content"
              rows={5}
              placeholder="Write your update, event recap, or press release..."
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              required
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="External Article / Social Media Link (Optional)"
                type="url"
                placeholder="https://... (Tip: also attach a screenshot for social posts!)"
                value={form.linkUrl}
                onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
              />
              <Input
                label="Link Button Label (Optional)"
                placeholder="e.g., Read Conway Daily Sun Article / View on Facebook"
                value={form.linkLabel}
                onChange={(e) => setForm({ ...form, linkLabel: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <FileUploadField
                folder="Reporter Media"
                label="Event Photo or Press PDF (Google Drive)"
                value={form.attachment}
                onChange={(file) => setForm({ ...form, attachment: file })}
              />
              <Select
                label="Visibility"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="published">Published (Visible on Chapter Home)</option>
                <option value="draft">Draft (Officers & Advisors Only)</option>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Publication</Button>
            </div>
          </form>
        </Card>
      )}

      {posts.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="No stories or updates yet"
          description="Publish announcements to share chapter wins with members on the home dashboard."
        />
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const imgUrl = getDisplayImageUrl(post.attachment);
            return (
              <Card key={post.id} className="space-y-3">
                {editingId === post.id ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2">
                        <Input
                          label="Headline"
                          value={editDraft.title}
                          onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                        />
                      </div>
                      <Select
                        label="Type"
                        value={editDraft.category}
                        onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}
                      >
                        <option value="Announcement">Chapter Announcement</option>
                        <option value="In the News">In the News (Article)</option>
                        <option value="News Release">News Release</option>
                        <option value="Newsletter">Newsletter Article</option>
                        <option value="Social Media">Social Media Feature</option>
                        <option value="FFA New Horizons">FFA New Horizons Submission</option>
                      </Select>
                    </div>
                    <Textarea
                      label="Story / Content"
                      rows={5}
                      value={editDraft.body}
                      onChange={(e) => setEditDraft({ ...editDraft, body: e.target.value })}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <Input
                        label="External Article / Social Media Link (Optional)"
                        type="url"
                        placeholder="https://..."
                        value={editDraft.linkUrl}
                        onChange={(e) => setEditDraft({ ...editDraft, linkUrl: e.target.value })}
                      />
                      <Input
                        label="Link Button Label (Optional)"
                        placeholder="e.g., Read Full Article"
                        value={editDraft.linkLabel}
                        onChange={(e) => setEditDraft({ ...editDraft, linkLabel: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                      <FileUploadField
                        folder="Reporter Media"
                        label="Event Photo or Press PDF (Google Drive)"
                        value={editDraft.attachment}
                        onChange={(file) => setEditDraft({ ...editDraft, attachment: file })}
                      />
                      <Select
                        label="Visibility"
                        value={editDraft.status}
                        onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value })}
                      >
                        <option value="published">Published (Visible on Chapter Home)</option>
                        <option value="draft">Draft (Officers & Advisors Only)</option>
                      </Select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                      <Button size="sm" icon={Save} onClick={() => handleSaveEdit(post.id)}>
                        Save Changes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge tone="blue">{post.category}</Badge>
                          <Badge tone={post.status === 'published' ? 'green' : 'slate'}>
                            {post.status === 'published' ? 'Published' : 'Draft'}
                          </Badge>
                        </div>
                        <h3 className="text-lg font-bold">{post.title}</h3>
                        <p className="text-xs text-slate-500">
                          {formatDate(post.date)} · By {post.author}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={Edit3}
                          onClick={() => startEdit(post)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            update(post.id, {
                              status: post.status === 'published' ? 'draft' : 'published',
                            })
                          }
                        >
                          {post.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <button
                          onClick={() => remove(post.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {imgUrl && (
                      <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-80 bg-slate-100 dark:bg-slate-950">
                        <img
                          src={imgUrl}
                          alt={post.title}
                          className="w-full max-h-80 object-cover"
                        />
                      </div>
                    )}

                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {post.body}
                    </p>

                    {post.linkUrl && (
                      <div>
                        <a
                          href={post.linkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                        >
                          {post.linkLabel || 'Read Full Article / View Post'}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}

                    {post.attachment && !imgUrl && (
                      <a
                        href={post.attachment.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-ffa-blue dark:text-ffa-gold hover:underline"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        {post.attachment.name}
                      </a>
                    )}
                  </>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
