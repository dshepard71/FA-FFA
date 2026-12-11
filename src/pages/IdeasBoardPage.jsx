import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Lightbulb,
  ThumbsUp,
  MessageSquare,
  Plus,
  Trash2,
  Send,
  Lock,
  Share2,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor, isOfficer, getRoleSummary } from '../data/constants';
import { formatDate } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  Textarea,
  PageHeader,
  EmptyState,
} from '../components/UI';

const IDEA_CATEGORIES = [
  'Activities & POA',
  'Fundraisers',
  'CDEs / LDEs',
  'Portal / Website Ideas',
  'Chapter Culture',
  'Other',
];

const STATUS_META = {
  open: { label: 'Open for Discussion', tone: 'blue' },
  reviewing: { label: 'Under Review', tone: 'gold' },
  planned: { label: 'Planned', tone: 'green' },
  completed: { label: 'Done', tone: 'slate' },
};

function AdvisorParentSuggestionsPanel({ onShareToBoard }) {
  const { data: suggestions, update, remove } = useCollection('parentSuggestions');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const sorted = [...suggestions].sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );

  const handleSaveReply = async (sug) => {
    const replyText = (replyDrafts[sug.id] ?? sug.advisorReply ?? '').trim();
    setSavingId(sug.id);
    try {
      await update(sug.id, {
        advisorReply: replyText,
        advisorRepliedAt: new Date().toISOString().slice(0, 10),
        status: sug.status === 'received' && replyText ? 'reviewed' : sug.status || 'reviewed',
      });
    } finally {
      setSavingId(null);
    }
  };

  if (sorted.length === 0) {
    return (
      <EmptyState
        icon={Lock}
        title="No parent suggestions yet"
        description="Private ideas and feedback submitted by parents from the Parent Hub will appear here for you to review and respond to."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2">
        <Lock className="w-4 h-4 text-ffa-blue dark:text-ffa-gold shrink-0" />
        <span>
          <strong>Private Parent ↔ Advisor Inbox:</strong> Only Advisors can see this tab. Each
          parent sees only their own submission and your reply inside the Parent Hub.
        </span>
      </div>

      {sorted.map((sug) => {
        const currentReply = replyDrafts[sug.id] ?? sug.advisorReply ?? '';
        const statusTone =
          sug.status === 'done'
            ? 'green'
            : sug.status === 'planned'
              ? 'gold'
              : sug.status === 'reviewed'
                ? 'blue'
                : 'slate';
        return (
          <Card key={sug.id} className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-base">{sug.title}</h3>
                  <Badge tone="slate">{sug.category || 'Parent Feedback'}</Badge>
                  <Badge tone={statusTone}>
                    {sug.status === 'done'
                      ? 'Done'
                      : sug.status === 'planned'
                        ? 'Planned'
                        : sug.status === 'reviewed'
                          ? 'Replied'
                          : 'New'}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  From <strong>{sug.parentName || 'Parent'}</strong>
                  {sug.parentEmail ? ` (${sug.parentEmail})` : ''} ·{' '}
                  {formatDate(sug.submittedDate || sug.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={sug.status || 'received'}
                  onChange={(e) => update(sug.id, { status: e.target.value })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold"
                >
                  <option value="received">New</option>
                  <option value="reviewed">Replied / Reviewed</option>
                  <option value="planned">Planned</option>
                  <option value="done">Done</option>
                </select>
                {!sug.sharedToBoard && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Share2}
                    onClick={async () => {
                      if (
                        !window.confirm(
                          `Share "${sug.title}" to the Student & Staff Chapter Discussion Board as an anonymous "Parent Suggestion"? (The parent's name & email will NOT be shared.)`
                        )
                      ) {
                        return;
                      }
                      await onShareToBoard(sug);
                      await update(sug.id, { sharedToBoard: true });
                    }}
                  >
                    Share to Chapter Board
                  </Button>
                )}
                {sug.sharedToBoard && (
                  <Badge tone="green">Shared to Chapter Board</Badge>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete parent suggestion "${sug.title}"?`)) {
                      remove(sug.id);
                    }
                  }}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  title="Delete suggestion"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
              {sug.details}
            </p>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <Textarea
                label="Private Advisor Reply (visible only to this parent)"
                rows={2}
                placeholder="Thank you for the suggestion! Here's what we're thinking..."
                value={currentReply}
                onChange={(e) =>
                  setReplyDrafts((prev) => ({ ...prev, [sug.id]: e.target.value }))
                }
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  icon={CheckCircle2}
                  disabled={savingId === sug.id}
                  onClick={() => handleSaveReply(sug)}
                >
                  {savingId === sug.id ? 'Saving...' : 'Save Reply to Parent'}
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export default function IdeasBoardPage() {
  const { profile } = useAuth();
  const { data: ideas, add, update, remove } = useCollection('chapterIdeas');

  const advisor = isAdvisor(profile);
  const canModerateStatus = advisor || isOfficer(profile);
  const uid = profile?.uid || profile?.id;

  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'parents' ? 'parents' : 'chapter'
  ); // 'chapter' | 'parents'
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'top'
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'Activities & POA',
    details: '',
  });
  const [openRepliesId, setOpenRepliesId] = useState(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('fa_ffa_ideas_seen_at', new Date().toISOString());
    } catch {
      // ignore storage errors
    }
  }, [ideas.length]);

  const filtered = ideas
    .filter((item) => categoryFilter === 'All' || item.category === categoryFilter)
    .sort((a, b) => {
      if (sortBy === 'top') {
        const diff = (b.upvotes?.length || 0) - (a.upvotes?.length || 0);
        if (diff !== 0) return diff;
      }
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

  const handleCreateIdea = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.details.trim()) return;
    await add({
      title: form.title.trim(),
      category: form.category,
      details: form.details.trim(),
      authorUid: uid,
      authorName: profile?.name || 'FFA Member',
      authorRole: getRoleSummary(profile),
      status: 'open',
      upvotes: uid ? [uid] : [],
      replies: [],
      postedDate: new Date().toISOString().slice(0, 10),
    });
    setForm({ title: '', category: 'Activities & POA', details: '' });
    setShowForm(false);
  };

  const handleToggleUpvote = async (item) => {
    if (!uid) return;
    const current = Array.isArray(item.upvotes) ? item.upvotes : [];
    const next = current.includes(uid)
      ? current.filter((id) => id !== uid)
      : [...current, uid];
    await update(item.id, { upvotes: next });
  };

  const handleAddReply = async (e, item) => {
    e.preventDefault();
    if (!replyText.trim() || !uid) return;
    const current = Array.isArray(item.replies) ? item.replies : [];
    const newReply = {
      id: `rep_${Date.now()}`,
      authorUid: uid,
      authorName: profile?.name || 'FFA Member',
      authorRole: getRoleSummary(profile),
      text: replyText.trim(),
      date: new Date().toISOString().slice(0, 10),
    };
    await update(item.id, { replies: [...current, newReply] });
    setReplyText('');
  };

  const handleDeleteReply = async (item, replyId) => {
    const current = Array.isArray(item.replies) ? item.replies : [];
    await update(item.id, { replies: current.filter((r) => r.id !== replyId) });
  };

  const handleShareParentSuggestion = async (sug) => {
    await add({
      title: sug.title,
      category: IDEA_CATEGORIES.includes(sug.category) ? sug.category : 'Other',
      details: sug.details,
      authorUid: uid,
      authorName: 'Parent Suggestion (Shared by Advisor)',
      authorRole: 'Chapter Supporter',
      status: 'open',
      upvotes: [],
      replies: [],
      postedDate: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Students, Officers &amp; Advisors</Badge>}
        title="Chapter Ideas & Discussion Board"
        subtitle="Share ideas for POA activities, fundraisers, CDEs, or portal improvements—upvote favorites and discuss together."
        actions={
          activeTab === 'chapter' && (
            <Button icon={Plus} onClick={() => setShowForm((s) => !s)}>
              {showForm ? 'Close Form' : 'Post an Idea'}
            </Button>
          )
        }
      />

      {/* Advisor-only tab switcher between Chapter Discussion & Private Parent Suggestions */}
      {advisor && (
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('chapter')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'chapter'
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            Chapter Discussion ({ideas.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('parents')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'parents'
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Private Parent Suggestions
          </button>
        </div>
      )}

      {advisor && activeTab === 'parents' ? (
        <AdvisorParentSuggestionsPanel onShareToBoard={handleShareParentSuggestion} />
      ) : (
        <div className="space-y-5">
          {showForm && (
            <Card>
              <h2 className="text-base font-bold mb-4">Share a New Chapter Idea</h2>
              <form onSubmit={handleCreateIdea} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <Input
                      label="Idea Title"
                      placeholder="e.g., Add a Maple Syrup Boiling Demo during FFA Week"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <Select
                    label="Category"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {IDEA_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Select>
                </div>
                <Textarea
                  label="Details & Why It Would Help Our Chapter"
                  rows={3}
                  placeholder="Describe your idea, who could help, or how it improves our chapter or portal..."
                  value={form.details}
                  onChange={(e) => setForm({ ...form, details: e.target.value })}
                  required
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" icon={Send}>
                    Post Idea
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* Filters & Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['All', ...IDEA_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    categoryFilter === cat
                      ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort ideas"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="top">Sort: Most Upvoted</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Lightbulb}
              title="No ideas posted yet"
              description="Have an idea for a chapter event, fundraiser, POA goal, or portal improvement? Start the conversation!"
              action={
                <Button icon={Plus} onClick={() => setShowForm(true)}>
                  Post the First Idea
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((item) => {
                const upvotes = Array.isArray(item.upvotes) ? item.upvotes : [];
                const replies = Array.isArray(item.replies) ? item.replies : [];
                const hasUpvoted = uid && upvotes.includes(uid);
                const statusInfo = STATUS_META[item.status] || STATUS_META.open;
                const isRepliesOpen = openRepliesId === item.id;
                const canDelete = advisor || item.authorUid === uid;

                return (
                  <Card key={item.id} className="space-y-3">
                    <div className="flex items-start gap-3">
                      {/* Upvote Column */}
                      <button
                        type="button"
                        onClick={() => handleToggleUpvote(item)}
                        className={`flex flex-col items-center justify-center min-w-[50px] py-2 px-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                          hasUpvoted
                            ? 'bg-ffa-blue text-white border-ffa-blue dark:bg-ffa-gold dark:text-slate-950 dark:border-ffa-gold'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-ffa-blue dark:hover:border-ffa-gold'
                        }`}
                        title={hasUpvoted ? 'Remove upvote' : 'Upvote this idea'}
                      >
                        <ThumbsUp className="w-4 h-4" />
                        <span className="text-xs font-bold mt-0.5">{upvotes.length}</span>
                      </button>

                      {/* Main Content */}
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                                {item.title}
                              </h3>
                              <Badge tone="slate">{item.category || 'Other'}</Badge>
                              <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Posted by <strong>{item.authorName}</strong> ({item.authorRole}) ·{' '}
                              {formatDate(item.postedDate || item.createdAt)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {canModerateStatus && (
                              <select
                                value={item.status || 'open'}
                                onChange={(e) => update(item.id, { status: e.target.value })}
                                aria-label="Update idea status"
                                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-semibold"
                              >
                                <option value="open">Open</option>
                                <option value="reviewing">Under Review</option>
                                <option value="planned">Planned</option>
                                <option value="completed">Done</option>
                              </select>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Delete "${item.title}"?`)) {
                                    remove(item.id);
                                  }
                                }}
                                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                                title="Delete idea"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                          {item.details}
                        </p>

                        <div className="pt-1 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenRepliesId(isRepliesOpen ? null : item.id);
                              setReplyText('');
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            {replies.length === 0
                              ? 'Add a Reply'
                              : `${isRepliesOpen ? 'Hide' : 'View'} ${replies.length} Repl${replies.length === 1 ? 'y' : 'ies'}`}
                          </button>
                        </div>

                        {/* Threaded Replies */}
                        {isRepliesOpen && (
                          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                            {replies.length > 0 && (
                              <div className="space-y-2">
                                {replies.map((rep) => (
                                  <div
                                    key={rep.id}
                                    className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex items-start justify-between gap-2"
                                  >
                                    <div className="space-y-0.5 text-xs">
                                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                                        {rep.authorName}{' '}
                                        <span className="font-normal text-slate-500">
                                          ({rep.authorRole}) · {formatDate(rep.date)}
                                        </span>
                                      </p>
                                      <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line">
                                        {rep.text}
                                      </p>
                                    </div>
                                    {(advisor || rep.authorUid === uid) && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteReply(item, rep.id)}
                                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                                        title="Delete reply"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}

                            <form
                              onSubmit={(e) => handleAddReply(e, item)}
                              className="flex flex-wrap sm:flex-nowrap gap-2"
                            >
                              <input
                                type="text"
                                placeholder="Write a reply..."
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                                required
                              />
                              <Button type="submit" size="sm" icon={Send}>
                                Reply
                              </Button>
                            </form>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
