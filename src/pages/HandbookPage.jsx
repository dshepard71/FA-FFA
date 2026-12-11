import { useState } from 'react';
import { BookMarked, Edit3, Plus, Printer, Save, Trash2, Sparkles, ExternalLink, Link as LinkIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor, isOfficer, getOfficerPositions } from '../data/constants';
import {
  DEFAULT_HANDBOOK_SECTIONS,
  OPENING_CEREMONY_LINES,
  CLOSING_CEREMONY_LINES,
} from '../data/handbookSeed';
import { Card, Button, Badge, Input, Textarea, PageHeader } from '../components/UI';

const DEFAULT_OFFICER_LINKS = [
  { id: 'ol-0', group: 'Handbooks & Resources', title: 'Original Officer Handy Links Slide Deck', description: 'Original Fryeburg Academy FFA Google Slides deck with all document links.', url: 'https://docs.google.com/presentation/d/1RG9nh9aOJTI12Zo4QgRyS36ejZ1PcGgR8tQgV3xU6uk/edit?slide=id.g2748ecc6980_0_5#slide=id.g2748ecc6980_0_5' },
  { id: 'ol-1', group: 'Handbooks & Resources', title: 'Fryeburg Academy Officer Handbook', description: 'A good resource for all officers.', url: '' },
  { id: 'ol-2', group: 'Handbooks & Resources', title: 'FFA Student Handbook', description: 'The FFA official student handbook for any student. Lots of information and resources here!', url: 'https://www.ffa.org/official-manual/' },
  { id: 'ol-3', group: 'Handbooks & Resources', title: 'Official FFA Manual', description: 'Similar information to the student handbook, including ceremonies, alumni, and official policies.', url: 'https://www.ffa.org/official-manual/' },
  { id: 'ol-4', group: 'Handbooks & Resources', title: 'Banquet Planning Guide', description: 'A helpful timeline for planning the annual chapter banquet.', url: '' },
  { id: 'ol-5', group: 'Handbooks & Resources', title: 'Program of Activities Guide', description: 'Guide from National FFA on building and running a Program of Activities (POA).', url: 'https://www.ffa.org/participate/program-of-activities/' },
  { id: 'ol-6', group: 'Documents', title: 'Chapter Meeting Planning Document', description: 'Used for each chapter meeting (theme, icebreaker, main activity, snacks).', url: '' },
  { id: 'ol-7', group: 'Documents', title: 'Blank Agenda Document', description: 'Make a copy and edit it here for each chapter meeting.', url: '' },
  { id: 'ol-8', group: 'Documents', title: 'Blank Treasurer’s Report Document', description: 'Make a copy and edit it here for each meeting.', url: '' },
  { id: 'ol-9', group: 'Documents', title: 'Minutes of Meetings Folder', description: 'Secretary should use this folder to organize officer and chapter meeting minutes.', url: '' },
  { id: 'ol-10', group: 'Documents', title: 'Blank Deposit Form', description: 'Make a copy and edit it here for any chapter deposits made.', url: '' },
];

export default function HandbookPage() {
  const { profile } = useAuth();
  const { data: storedSections, add, set, update, remove } = useCollection('handbookSections');
  const {
    data: storedLinks,
    add: addLink,
    set: setLink,
    update: updateLink,
    remove: removeLink,
  } = useCollection('officerLinks');
  const { data: users } = useCollection('users');

  const canEdit = isAdvisor(profile) || isOfficer(profile);
  const [tab, setTab] = useState('handbook'); // 'handbook' | 'ceremonies' | 'links'
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: '', body: '' });
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSection, setNewSection] = useState({ title: '', body: '' });

  // Handy Officer Links editing state
  const [editingLinkId, setEditingLinkId] = useState(null);
  const [linkDraft, setLinkDraft] = useState({ group: 'Handbooks & Resources', title: '', description: '', url: '' });
  const [showAddLink, setShowAddLink] = useState(false);
  const [newLinkForm, setNewLinkForm] = useState({ group: 'Documents', title: '', description: '', url: '' });

  const officerLinks = storedLinks.length > 0 ? storedLinks : DEFAULT_OFFICER_LINKS;
  const linksUsingDefaults = storedLinks.length === 0;

  const ensureLinksSeededThen = async (cb) => {
    if (linksUsingDefaults) {
      for (const l of DEFAULT_OFFICER_LINKS) {
        await setLink(l.id, l);
      }
    }
    await cb();
  };

  const handleSaveLinkEdit = async (linkId) => {
    await ensureLinksSeededThen(async () => {
      await updateLink(linkId, {
        group: linkDraft.group,
        title: linkDraft.title.trim(),
        description: linkDraft.description.trim(),
        url: linkDraft.url.trim(),
      });
    });
    setEditingLinkId(null);
  };

  const handleCreateLink = async (e) => {
    e.preventDefault();
    if (!newLinkForm.title.trim()) return;
    await ensureLinksSeededThen(async () => {
      await addLink({
        group: newLinkForm.group,
        title: newLinkForm.title.trim(),
        description: newLinkForm.description.trim(),
        url: newLinkForm.url.trim(),
      });
    });
    setNewLinkForm({ group: 'Documents', title: '', description: '', url: '' });
    setShowAddLink(false);
  };

  // Merge stored sections with defaults so handbook is immediately rich even on a fresh Firestore DB
  const sections =
    storedSections.length > 0
      ? [...storedSections].sort((a, b) => (a.order || 99) - (b.order || 99))
      : DEFAULT_HANDBOOK_SECTIONS;

  const isUsingDefaults = storedSections.length === 0;

  const ensureSeededThen = async (callback) => {
    if (isUsingDefaults) {
      for (const sec of DEFAULT_HANDBOOK_SECTIONS) {
        await set(sec.id, sec);
      }
    }
    await callback();
  };

  const startEdit = (sec) => {
    setEditingId(sec.id);
    setEditDraft({ title: sec.title, body: sec.body });
  };

  const handleSaveEdit = async (sec) => {
    await ensureSeededThen(async () => {
      await update(sec.id, {
        title: editDraft.title.trim() || sec.title,
        body: editDraft.body,
        updatedBy: profile?.name || 'Officer',
        updatedAt: new Date().toISOString(),
      });
    });
    setEditingId(null);
  };

  const handleAddSection = async (e) => {
    e.preventDefault();
    if (!newSection.title.trim()) return;
    await ensureSeededThen(async () => {
      await add({
        title: newSection.title.trim(),
        body: newSection.body,
        order: sections.length + 1,
        updatedBy: profile?.name || 'Officer',
      });
    });
    setNewSection({ title: '', body: '' });
    setShowAddForm(false);
  };

  // Keep ceremony scripts clean with officer station titles only (no individual names)
  const officerNameForRole = () => '';

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="blue">Fryeburg Academy FFA Reference</Badge>}
        title="Officer Handbook & Ceremonies"
        subtitle="Editable chapter officer handbook, Code of Conduct, FFA Code of Ethics, and printable Opening & Closing Ceremonies."
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print / Save PDF
            </Button>
            {canEdit && tab === 'handbook' && (
              <Button icon={Plus} onClick={() => setShowAddForm((s) => !s)}>
                Add Section
              </Button>
            )}
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 no-print">
        {[
          { id: 'handbook', label: 'Officer Handbook', icon: BookMarked },
          { id: 'ceremonies', label: 'Opening & Closing Ceremonies', icon: Sparkles },
          canEdit && { id: 'links', label: 'Handy Links for Officers', icon: LinkIcon },
        ]
          .filter(Boolean)
          .map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === t.id
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: EDITABLE OFFICER HANDBOOK */}
      {tab === 'handbook' && (
        <div className="space-y-4">
          {showAddForm && canEdit && (
            <Card className="no-print">
              <h2 className="text-base font-bold mb-3">Add Handbook Section</h2>
              <form onSubmit={handleAddSection} className="space-y-3">
                <Input
                  label="Section Title"
                  placeholder="e.g., Official Dress Guidelines"
                  value={newSection.title}
                  onChange={(e) => setNewSection({ ...newSection, title: e.target.value })}
                  required
                />
                <Textarea
                  label="Section Content"
                  rows={5}
                  value={newSection.body}
                  onChange={(e) => setNewSection({ ...newSection, body: e.target.value })}
                  required
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setShowAddForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Add to Handbook</Button>
                </div>
              </form>
            </Card>
          )}

          {sections.map((sec) => (
            <Card key={sec.id} className="print-sheet space-y-3">
              {editingId === sec.id ? (
                <div className="space-y-3">
                  <Input
                    label="Section Title"
                    value={editDraft.title}
                    onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                  />
                  <Textarea
                    label="Content"
                    rows={10}
                    value={editDraft.body}
                    onChange={(e) => setEditDraft({ ...editDraft, body: e.target.value })}
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                    <Button size="sm" icon={Save} onClick={() => handleSaveEdit(sec)}>
                      Save Changes
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                    <h2 className="text-lg font-extrabold text-ffa-blue dark:text-ffa-gold">
                      {sec.title}
                    </h2>
                    {canEdit && (
                      <div className="flex items-center gap-1 no-print">
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={Edit3}
                          onClick={() => startEdit(sec)}
                        >
                          Edit
                        </Button>
                        {!isUsingDefaults && (
                          <button
                            onClick={() => remove(sec.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Delete section"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {sec.body}
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* TAB 2: OFFICIAL OPENING & CLOSING CEREMONIES */}
      {tab === 'ceremonies' && (
        <div className="space-y-6">
          <Card className="print-sheet space-y-5">
            <div className="text-center border-b-2 border-ffa-blue pb-4">
              <p className="text-xs font-bold uppercase tracking-widest text-ffa-blue dark:text-ffa-gold">
                Fryeburg Academy FFA Chapter
              </p>
              <h2 className="text-2xl font-extrabold mt-1">Official Opening Ceremonies</h2>
            </div>

            <div className="space-y-3 text-sm leading-relaxed">
              {OPENING_CEREMONY_LINES.map((line, idx) => {
                const assigned = officerNameForRole(line.role);
                return (
                  <p key={idx}>
                    <strong className="text-ffa-blue dark:text-ffa-gold">
                      {line.role}
                      {assigned ? ` (${assigned})` : ''}:
                    </strong>{' '}
                    <span className="text-slate-800 dark:text-slate-200">{line.text}</span>
                  </p>
                );
              })}
            </div>
          </Card>

          <Card className="print-sheet space-y-5">
            <div className="text-center border-b-2 border-ffa-blue pb-4">
              <p className="text-xs font-bold uppercase tracking-widest text-ffa-blue dark:text-ffa-gold">
                Fryeburg Academy FFA Chapter
              </p>
              <h2 className="text-2xl font-extrabold mt-1">Official Closing Ceremonies</h2>
            </div>

            <div className="space-y-3 text-sm leading-relaxed">
              {CLOSING_CEREMONY_LINES.map((line, idx) => {
                const assigned = officerNameForRole(line.role);
                return (
                  <p key={idx}>
                    <strong className="text-ffa-blue dark:text-ffa-gold">
                      {line.role}
                      {assigned ? ` (${assigned})` : ''}:
                    </strong>{' '}
                    <span className="text-slate-800 dark:text-slate-200">{line.text}</span>
                  </p>
                );
              })}
            </div>
          </Card>
        </div>
      )}
      {/* TAB 3: HANDY LINKS FOR OFFICERS */}
      {tab === 'links' && canEdit && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 no-print">
            <p className="text-xs text-slate-500">
              Click <strong>Edit</strong> on any resource below to paste your chapter’s Google Doc or Drive folder link!
            </p>
            <Button size="sm" icon={Plus} onClick={() => setShowAddLink((s) => !s)}>
              Add Officer Link
            </Button>
          </div>

          {showAddLink && (
            <Card className="no-print">
              <form onSubmit={handleCreateLink} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Title"
                    placeholder="e.g., State Convention Packet"
                    value={newLinkForm.title}
                    onChange={(e) => setNewLinkForm({ ...newLinkForm, title: e.target.value })}
                    required
                  />
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                      Section
                    </span>
                    <select
                      value={newLinkForm.group}
                      onChange={(e) => setNewLinkForm({ ...newLinkForm, group: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value="Handbooks & Resources">Handbooks & Resources</option>
                      <option value="Documents">Documents</option>
                    </select>
                  </label>
                  <Input
                    label="URL (Google Doc / Drive / Web)"
                    placeholder="https://docs.google.com/..."
                    value={newLinkForm.url}
                    onChange={(e) => setNewLinkForm({ ...newLinkForm, url: e.target.value })}
                  />
                </div>
                <Input
                  label="Description"
                  placeholder="Brief explanation of how officers should use this..."
                  value={newLinkForm.description}
                  onChange={(e) => setNewLinkForm({ ...newLinkForm, description: e.target.value })}
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="secondary" onClick={() => setShowAddLink(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm">
                    Add Link
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {['Handbooks & Resources', 'Documents'].map((groupName) => {
            const items = officerLinks.filter((l) => l.group === groupName);
            return (
              <Card key={groupName} className="space-y-3">
                <h2 className="text-base font-extrabold text-ffa-blue dark:text-ffa-gold border-b border-slate-100 dark:border-slate-800 pb-2">
                  {groupName}
                </h2>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item) => (
                    <div key={item.id} className="py-3">
                      {editingLinkId === item.id ? (
                        <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <Input
                              label="Title"
                              value={linkDraft.title}
                              onChange={(e) => setLinkDraft({ ...linkDraft, title: e.target.value })}
                            />
                            <Input
                              label="Link URL"
                              placeholder="https://docs.google.com/..."
                              value={linkDraft.url}
                              onChange={(e) => setLinkDraft({ ...linkDraft, url: e.target.value })}
                            />
                          </div>
                          <Input
                            label="Description"
                            value={linkDraft.description}
                            onChange={(e) => setLinkDraft({ ...linkDraft, description: e.target.value })}
                          />
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="secondary" onClick={() => setEditingLinkId(null)}>
                              Cancel
                            </Button>
                            <Button size="sm" icon={Save} onClick={() => handleSaveLinkEdit(item.id)}>
                              Save
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              {item.url ? (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-bold text-sm text-ffa-blue dark:text-ffa-gold hover:underline inline-flex items-center gap-1"
                                >
                                  {item.title} <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              ) : (
                                <span className="font-bold text-sm">{item.title}</span>
                              )}
                              {!item.url && <Badge tone="gold">Add Drive/Doc URL</Badge>}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                              {item.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 no-print">
                            <button
                              onClick={() => {
                                setEditingLinkId(item.id);
                                setLinkDraft({
                                  group: item.group,
                                  title: item.title,
                                  description: item.description || '',
                                  url: item.url || '',
                                });
                              }}
                              className="p-1.5 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                              title="Edit link"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {!linksUsingDefaults && (
                              <button
                                onClick={() => removeLink(item.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                                title="Delete link"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
