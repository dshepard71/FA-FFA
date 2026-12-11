import { useState } from 'react';
import {
  PartyPopper,
  Plus,
  Printer,
  Trash2,
  Trophy,
  CheckSquare,
  FileText,
  Presentation,
  Edit3,
  Save,
  Lock,
  ExternalLink,
  Users,
  Mail,
  Copy,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection, setRecord } from '../services/dataStore';
import { sendChapterEmailViaBridge } from '../services/googleDrive';
import { isAdvisor, isOfficer, hasOfficerPosition } from '../data/constants';
import { DEFAULT_BANQUET_SCRIPT_SECTIONS } from '../data/banquetScriptSeed';
import { formatDate, getDisplayImageUrl } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  Textarea,
  PageHeader,
  FileUploadField,
} from '../components/UI';

const DEFAULT_BANQUET = {
  id: 'current-banquet',
  title: 'Fryeburg Academy FFA Annual Spring Banquet',
  date: '2027-05-28',
  time: '18:00',
  location: 'Fryeburg Academy Dining Hall / PAC',
  theme: 'Building Community',
  expectedGuests: '75',
  menu: 'Local meal prepared with Academy kitchen staff and local farm produce.',
  budgetNotes: 'Decorations $150, Awards/Plaques $300, Food & Drinks $450',
  slidesUrl: '',
  inviteImage: null,
  scriptViewers: [],
  scriptEditors: [],
  scriptSections: DEFAULT_BANQUET_SCRIPT_SECTIONS,
  tasks: [
    { id: 'bt1', title: 'Reserve venue & confirm kitchen / PAC availability', owner: 'President', dueDate: '2027-03-15', done: false },
    { id: 'bt2', title: 'Send invitations to parents, administration, alumni, and sponsors', owner: 'Secretary', dueDate: '2027-04-01', done: false },
    { id: 'bt3', title: 'Order pins, plaques, and degree certificates from National FFA', owner: 'Advisor', dueDate: '2027-04-10', done: false },
    { id: 'bt4', title: 'Prepare banquet Google Slides presentation & photos', owner: 'Reporter', dueDate: '2027-05-01', done: false },
    { id: 'bt5', title: 'Set up tables, officer stations, and welcome desk', owner: 'Sentinel', dueDate: '2027-05-28', done: false },
  ],
  awards: [
    { id: 'aw1', category: 'Greenhand FFA Degree', recipient: 'TBD', presenter: 'Vice President' },
    { id: 'aw2', category: 'Chapter FFA Degree', recipient: 'TBD', presenter: 'President' },
    { id: 'aw3', category: 'Star Greenhand Award', recipient: 'TBD', presenter: 'President' },
    { id: 'aw4', category: 'Honorary Chapter FFA Degree', recipient: 'TBD', presenter: 'Secretary & Officers' },
    { id: 'aw5', category: 'Workhorse / Pride / TrailBlazer Awards', recipient: 'TBD', presenter: 'Advisor' },
  ],
};

function parseGoogleSlidesId(url) {
  if (!url) return '';
  const match = String(url).match(/\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : '';
}

const SPEAKER_STYLES = [
  { key: 'Vice President', regex: /^(Vice President|VP):/i, cls: 'bg-yellow-200 text-yellow-950 dark:bg-yellow-500/30 dark:text-yellow-200' },
  { key: 'President', regex: /^(President|Outgoing President):/i, cls: 'bg-sky-200 text-sky-950 dark:bg-sky-500/30 dark:text-sky-200' },
  { key: 'Secretary', regex: /^(Secretary):/i, cls: 'bg-pink-200 text-pink-950 dark:bg-pink-500/30 dark:text-pink-200' },
  { key: 'Treasurer', regex: /^(Treasurer):/i, cls: 'bg-emerald-200 text-emerald-950 dark:bg-emerald-500/30 dark:text-emerald-200' },
  { key: 'Reporter', regex: /^(Reporter):/i, cls: 'bg-orange-200 text-orange-950 dark:bg-orange-500/30 dark:text-orange-200' },
  { key: 'Sentinel', regex: /^(Sentinel):/i, cls: 'bg-rose-200 text-rose-950 dark:bg-rose-500/30 dark:text-rose-200' },
  { key: 'Advisor', regex: /^(Advisor):/i, cls: 'bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100' },
  { key: 'All Members', regex: /^(All Members(?: in Unison)?|All in Unison|Candidates):/i, cls: 'bg-indigo-200 text-indigo-950 dark:bg-indigo-500/30 dark:text-indigo-200' },
];

function renderTextWithPlaceholders(str) {
  const parts = String(str || '').split(/(\[[^\]]+\]|_{3,})/g);
  return parts.map((part, i) => {
    if (/^\[[^\]]+\]$/.test(part) || /^_{3,}$/.test(part)) {
      return (
        <span
          key={i}
          className="inline-block px-1.5 py-0.2 rounded bg-amber-100 text-amber-950 dark:bg-amber-500/25 dark:text-amber-200 border border-dashed border-amber-500 font-semibold"
          title="Placeholder — click Edit to fill in"
        >
          {part}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function countPlaceholders(str) {
  const matches = String(str || '').match(/(\[[^\]]+\]|_{3,})/g);
  return matches ? matches.length : 0;
}

function renderHighlightedScript(text) {
  return String(text || '')
    .split('\n')
    .map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={idx} className="h-2.5" />;

      for (const s of SPEAKER_STYLES) {
        const m = line.match(s.regex);
        if (m) {
          const prefix = m[0];
          const rest = line.slice(prefix.length);
          return (
            <p key={idx} className="leading-relaxed">
              <span className={`inline-block font-bold px-1.5 py-0.5 rounded mr-1 ${s.cls}`}>
                {prefix}
              </span>
              {renderTextWithPlaceholders(rest)}
            </p>
          );
        }
      }

      return (
        <p key={idx} className="leading-relaxed">
          {renderTextWithPlaceholders(line)}
        </p>
      );
    });
}

export default function BanquetPlanningPage() {
  const { profile } = useAuth();
  const { data: banquets, set } = useCollection('banquetPlans');
  const {
    data: rsvps,
    add: addRsvp,
    update: updateRsvp,
    remove: removeRsvp,
  } = useCollection('banquetRsvps');
  const { data: users } = useCollection('users');

  const uid = profile?.uid || profile?.id;
  const canEditLogistics = isAdvisor(profile) || isOfficer(profile);
  const canManageScriptAccess = isAdvisor(profile) || hasOfficerPosition(profile, 'president');

  const rawPlan = banquets.find((b) => b.id === 'current-banquet') || banquets[0];
  const plan = {
    ...DEFAULT_BANQUET,
    ...rawPlan,
    scriptSections:
      rawPlan?.scriptSections && rawPlan.scriptSections.length > 0
        ? rawPlan.scriptSections
        : DEFAULT_BANQUET_SCRIPT_SECTIONS,
    scriptViewers: rawPlan?.scriptViewers || [],
    scriptEditors: rawPlan?.scriptEditors || [],
  };

  const canEditScript = canManageScriptAccess || plan.scriptEditors.includes(uid);
  const canViewScript = canEditScript || plan.scriptViewers.includes(uid);

  const [tab, setTab] = useState('overview'); // 'overview' | 'guests' | 'script' | 'slides'
  const [newTask, setNewTask] = useState({ title: '', owner: '', dueDate: '' });
  const [newAward, setNewAward] = useState({ category: '', recipient: '', presenter: '' });
  const [editingAwardId, setEditingAwardId] = useState(null);
  const [awardDraft, setAwardDraft] = useState({ category: '', recipient: '', presenter: '' });

  // Guest / RSVP state
  const [bulkEmails, setBulkEmails] = useState('');
  const [guestForm, setGuestForm] = useState({
    name: '',
    email: '',
    status: 'attending',
    guestCount: 1,
    affiliation: '',
    notes: '',
  });
  const [copiedLink, setCopiedLink] = useState(false);

  // Script editing state
  const [editingSectionId, setEditingSectionId] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: '', presenter: '', content: '' });
  const [showAddSection, setShowAddSection] = useState(false);
  const [newSection, setNewSection] = useState({ title: '', presenter: '', content: '' });
  const [showPermissions, setShowPermissions] = useState(false);

  // Slides state
  const [slidesInput, setSlidesInput] = useState(plan.slidesUrl || '');
  const [slidesMode, setSlidesMode] = useState('edit');

  const syncPublicInvite = async (mergedPlan) => {
    try {
      await setRecord('banquetInvite', 'current', {
        title: mergedPlan.title || DEFAULT_BANQUET.title,
        date: mergedPlan.date || '',
        time: mergedPlan.time || '',
        location: mergedPlan.location || '',
        theme: mergedPlan.theme || '',
        inviteImage: mergedPlan.inviteImage || null,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('Could not sync public invite doc:', err);
    }
  };

  const savePlan = async (updates) => {
    const merged = { ...plan, ...updates };
    await set(plan.id || 'current-banquet', merged);
    if (
      'title' in updates ||
      'date' in updates ||
      'time' in updates ||
      'location' in updates ||
      'theme' in updates ||
      'inviteImage' in updates
    ) {
      await syncPublicInvite(merged);
    }
  };

  // Tasks
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    await savePlan({
      tasks: [...(plan.tasks || []), { id: `bt_${Date.now()}`, ...newTask, done: false }],
    });
    setNewTask({ title: '', owner: '', dueDate: '' });
  };

  const toggleTask = async (taskId) => {
    await savePlan({
      tasks: (plan.tasks || []).map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    });
  };

  const deleteTask = async (taskId) => {
    await savePlan({ tasks: (plan.tasks || []).filter((t) => t.id !== taskId) });
  };

  // Awards (Add + Inline Edit + Delete)
  const handleAddAward = async (e) => {
    e.preventDefault();
    if (!newAward.category.trim()) return;
    await savePlan({
      awards: [...(plan.awards || []), { id: `aw_${Date.now()}`, ...newAward }],
    });
    setNewAward({ category: '', recipient: '', presenter: '' });
  };

  const startEditAward = (aw) => {
    setEditingAwardId(aw.id);
    setAwardDraft({
      category: aw.category || '',
      recipient: aw.recipient || '',
      presenter: aw.presenter || '',
    });
  };

  const handleSaveAward = async (awId) => {
    await savePlan({
      awards: (plan.awards || []).map((a) => (a.id === awId ? { ...a, ...awardDraft } : a)),
    });
    setEditingAwardId(null);
  };

  const deleteAward = async (awardId) => {
    await savePlan({ awards: (plan.awards || []).filter((a) => a.id !== awardId) });
  };

  // Guests & RSVPs
  const rsvpUrl = `${window.location.origin}/rsvp`;

  const handleCopyRsvpLink = () => {
    navigator.clipboard.writeText(rsvpUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleBulkAddEmails = async () => {
    const emails = bulkEmails
      .split(/[\s,;]+/)
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.includes('@'));

    if (emails.length === 0) return;

    const existingEmails = new Set(rsvps.map((r) => (r.email || '').toLowerCase()));
    for (const email of emails) {
      if (!existingEmails.has(email)) {
        await addRsvp({
          name: email.split('@')[0],
          email,
          status: 'invited',
          guestCount: 0,
          affiliation: 'Invited Guest',
          notes: '',
          checkedIn: false,
          respondedAt: new Date().toISOString().slice(0, 10),
        });
      }
    }
    setBulkEmails('');
  };

  const handleAddGuestManual = async (e) => {
    e.preventDefault();
    if (!guestForm.name.trim()) return;
    await addRsvp({
      ...guestForm,
      guestCount:
        guestForm.status === 'attending' ? Math.max(1, Number(guestForm.guestCount) || 1) : 0,
      checkedIn: false,
      respondedAt: new Date().toISOString().slice(0, 10),
    });
    setGuestForm({
      name: '',
      email: '',
      status: 'attending',
      guestCount: 1,
      affiliation: '',
      notes: '',
    });
  };

  const handleEmailAllBcc = () => {
    const allEmails = Array.from(
      new Set(
        [
          ...rsvps.map((r) => r.email),
          ...bulkEmails.split(/[\s,;]+/).map((e) => e.trim()),
        ].filter((e) => e && e.includes('@'))
      )
    );
    const subject = encodeURIComponent(`You're Invited: ${plan.title}`);
    const body = encodeURIComponent(
      `Hello!\n\nYou are invited to the ${plan.title}.\n\nDate: ${formatDate(plan.date)}\nTime: ${plan.time || 'TBD'}\nLocation: ${plan.location}\n\nPlease view the invitation and RSVP online here:\n${rsvpUrl}\n\nWe hope to see you there!\nFryeburg Academy FFA Chapter`
    );
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&bcc=${encodeURIComponent(
      allEmails.join(',')
    )}&su=${subject}&body=${body}`;
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
  };

  const [sendingInvites, setSendingInvites] = useState(false);

  const getAllInviteEmails = () =>
    Array.from(
      new Set(
        [
          ...rsvps.map((r) => (r.email || '').trim().toLowerCase()),
          ...bulkEmails
            .split(/[\s,;]+/)
            .map((e) => e.trim().toLowerCase()),
        ].filter((e) => e && e.includes('@'))
      )
    );

  const handleSendInvitesDirect = async () => {
    const allEmails = getAllInviteEmails();
    if (allEmails.length === 0) {
      alert('Please select or paste at least one email address first.');
      return;
    }
    if (
      !window.confirm(
        `Send the Fryeburg Academy FFA Banquet invitation email directly to ${allEmails.length} recipient(s) via BCC?`
      )
    ) {
      return;
    }
    setSendingInvites(true);
    try {
      const subject = `You're Invited: ${plan.title}`;
      const body = `Hello!\n\nYou are invited to the ${plan.title}.\n\nDate: ${formatDate(plan.date)}\nTime: ${plan.time || 'TBD'}\nLocation: ${plan.location}\n\nPlease view the invitation and RSVP online here:\n${rsvpUrl}\n\nWe hope to see you there!\nFryeburg Academy FFA Chapter`;
      await sendChapterEmailViaBridge({ bcc: allEmails, subject, body });
      alert(`Sent banquet invitation to ${allEmails.length} recipient(s)!`);
    } catch (err) {
      alert(
        `Direct email failed (${err.message}). Make sure your Apps Script bridge is deployed on the latest version, or use "Open Gmail Draft".`
      );
    } finally {
      setSendingInvites(false);
    }
  };

  // Build deduplicated clickable directory for Banquet Invitations
  const advisor = isAdvisor(profile);
  const inviteDirectory = (() => {
    const entries = [];
    const seen = new Set();
    const pushEntry = (label, email, group) => {
      const clean = (email || '').trim().toLowerCase();
      if (!clean || !clean.includes('@') || seen.has(clean)) return;
      seen.add(clean);
      entries.push({ label, email: clean, group });
    };
    users
      .filter((u) => u.role === 'member' || u.role === 'officer')
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      .forEach((u) => {
        pushEntry(u.name || u.email, u.email, 'Students');
        if (advisor && u.parentEmail) {
          pushEntry(
            u.parentName ? `${u.parentName} (Parent of ${u.name})` : `Parent of ${u.name}`,
            u.parentEmail,
            'Parents'
          );
        }
      });
    if (advisor) {
      users
        .filter((u) => u.role === 'parent')
        .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
        .forEach((p) => pushEntry(`${p.name || p.email} (Parent)`, p.email, 'Parents'));
    }
    users
      .filter((u) => u.role === 'advisor')
      .forEach((a) => pushEntry(`${a.name || 'Advisor'} (Advisor)`, a.email, 'Advisors'));
    return entries;
  })();

  const currentBulkEmailSet = new Set(
    bulkEmails
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.includes('@'))
  );

  const toggleInviteEmail = (email) => {
    const clean = email.trim().toLowerCase();
    const next = new Set(currentBulkEmailSet);
    if (next.has(clean)) next.delete(clean);
    else next.add(clean);
    setBulkEmails(Array.from(next).join(', '));
  };

  const addInviteGroup = (groupName) => {
    const next = new Set(currentBulkEmailSet);
    inviteDirectory
      .filter((e) => e.group === groupName)
      .forEach((e) => next.add(e.email));
    setBulkEmails(Array.from(next).join(', '));
  };

  const handleExportCsv = () => {
    const header = ['Name', 'Email', 'Status', 'Guests', 'Affiliation', 'Checked In', 'Dietary / Notes'];
    const rows = rsvps.map((r) => [
      r.name || '',
      r.email || '',
      r.status || '',
      r.guestCount || 0,
      r.affiliation || '',
      r.checkedIn ? 'Yes' : 'No',
      (r.notes || '').replace(/"/g, '""'),
    ]);
    const csv = [header, ...rows].map((row) => row.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fryeburg-ffa-banquet-guests.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalAttendingHeadcount = rsvps
    .filter((r) => r.status === 'attending')
    .reduce((sum, r) => sum + (Number(r.guestCount) || 1), 0);
  const attendingParties = rsvps.filter((r) => r.status === 'attending').length;
  const pendingCount = rsvps.filter((r) => r.status === 'invited' || r.status === 'maybe').length;
  const checkedInCount = rsvps.filter((r) => r.checkedIn).length;

  // Script helpers
  const startEditSection = (sec) => {
    setEditingSectionId(sec.id);
    setEditDraft({ title: sec.title, presenter: sec.presenter || '', content: sec.content });
  };

  const handleSaveSection = async (secId) => {
    const nextSections = plan.scriptSections.map((s) =>
      s.id === secId
        ? {
            ...s,
            title: editDraft.title.trim() || s.title,
            presenter: editDraft.presenter,
            content: editDraft.content,
          }
        : s
    );
    await savePlan({ scriptSections: nextSections });
    setEditingSectionId(null);
  };

  const handleAddSection = async (e) => {
    e.preventDefault();
    if (!newSection.title.trim()) return;
    await savePlan({
      scriptSections: [
        ...plan.scriptSections,
        { id: `bs_${Date.now()}`, order: plan.scriptSections.length + 1, ...newSection },
      ],
    });
    setNewSection({ title: '', presenter: '', content: '' });
    setShowAddSection(false);
  };

  const handleDeleteSection = async (secId) => {
    await savePlan({
      scriptSections: plan.scriptSections.filter((s) => s.id !== secId),
    });
  };

  const setUserScriptPermission = async (targetUid, level) => {
    const nextViewers = plan.scriptViewers.filter((id) => id !== targetUid);
    const nextEditors = plan.scriptEditors.filter((id) => id !== targetUid);
    if (level === 'view') nextViewers.push(targetUid);
    if (level === 'edit') {
      nextViewers.push(targetUid);
      nextEditors.push(targetUid);
    }
    await savePlan({ scriptViewers: nextViewers, scriptEditors: nextEditors });
  };

  const getUserScriptPermission = (targetUid) => {
    if (plan.scriptEditors.includes(targetUid)) return 'edit';
    if (plan.scriptViewers.includes(targetUid)) return 'view';
    return 'none';
  };

  const slidesId = parseGoogleSlidesId(plan.slidesUrl);
  const invitePreviewUrl = getDisplayImageUrl(plan.inviteImage);
  const doneCount = (plan.tasks || []).filter((t) => t.done).length;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Annual Celebration</Badge>}
        title="Chapter Banquet Planning"
        subtitle="Manage Fryeburg Academy FFA Banquet logistics, awards, invitations & RSVPs, Banquet Script, and Google Slides."
        actions={
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
            Print Current Tab
          </Button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 no-print">
        {[
          { id: 'overview', label: 'Logistics, Tasks & Awards', icon: PartyPopper },
          { id: 'guests', label: `Guests & RSVPs (${totalAttendingHeadcount})`, icon: Users },
          { id: 'script', label: 'Banquet Script', icon: FileText },
          { id: 'slides', label: 'Banquet Google Slides', icon: Presentation },
        ].map((t) => (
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

      {/* TAB 1: OVERVIEW, TASKS & AWARDS */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <Card className="print-sheet space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PartyPopper className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
                <h2 className="text-lg font-bold">Banquet Overview</h2>
              </div>
              <Badge tone="blue">
                {doneCount} / {(plan.tasks || []).length} tasks complete
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Input
                label="Banquet Title"
                value={plan.title || ''}
                disabled={!canEditLogistics}
                onChange={(e) => savePlan({ title: e.target.value })}
              />
              <Input
                label="Date"
                type="date"
                value={plan.date || ''}
                disabled={!canEditLogistics}
                onChange={(e) => savePlan({ date: e.target.value })}
              />
              <Input
                label="Time"
                type="time"
                value={plan.time || ''}
                disabled={!canEditLogistics}
                onChange={(e) => savePlan({ time: e.target.value })}
              />
              <Input
                label="Location / Venue"
                value={plan.location || ''}
                disabled={!canEditLogistics}
                onChange={(e) => savePlan({ location: e.target.value })}
              />
              <Input
                label="Theme"
                value={plan.theme || ''}
                disabled={!canEditLogistics}
                onChange={(e) => savePlan({ theme: e.target.value })}
              />
              <Input
                label="Expected Guests"
                value={plan.expectedGuests || ''}
                disabled={!canEditLogistics}
                onChange={(e) => savePlan({ expectedGuests: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Textarea
                label="Menu & Refreshments"
                rows={2}
                value={plan.menu || ''}
                disabled={!canEditLogistics}
                onChange={(e) => savePlan({ menu: e.target.value })}
              />
              <Textarea
                label="Budget & Sponsorship Notes"
                rows={2}
                value={plan.budgetNotes || ''}
                disabled={!canEditLogistics}
                onChange={(e) => savePlan({ budgetNotes: e.target.value })}
              />
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tasks Checklist */}
            <Card className="print-sheet space-y-4">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
                <h2 className="text-base font-bold">Banquet Task Checklist</h2>
              </div>

              {canEditLogistics && (
                <form onSubmit={handleAddTask} className="space-y-2 no-print">
                  <Input
                    placeholder="Add a banquet task..."
                    value={newTask.title}
                    onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                    required
                  />
                  <div className="flex gap-2">
                    <Input
                      placeholder="Assigned to"
                      value={newTask.owner}
                      onChange={(e) => setNewTask({ ...newTask, owner: e.target.value })}
                    />
                    <Input
                      type="date"
                      value={newTask.dueDate}
                      onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                    />
                    <Button type="submit" icon={Plus} className="shrink-0">
                      Add
                    </Button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {(plan.tasks || []).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800"
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={t.done}
                        disabled={!canEditLogistics}
                        onChange={() => toggleTask(t.id)}
                        className="mt-1 accent-ffa-blue dark:accent-ffa-gold"
                      />
                      <div>
                        <p className={`text-sm font-medium ${t.done ? 'line-through text-slate-400' : ''}`}>
                          {t.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {t.owner || 'Unassigned'}
                          {t.dueDate ? ` · Due ${formatDate(t.dueDate)}` : ''}
                        </p>
                      </div>
                    </label>
                    {canEditLogistics && (
                      <button
                        onClick={() => deleteTask(t.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer no-print"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            {/* Awards & Recognition (Now Inline Editable!) */}
            <Card className="print-sheet space-y-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-ffa-gold-dark dark:text-ffa-gold" />
                <h2 className="text-base font-bold">Awards & Recognition</h2>
              </div>

              {canEditLogistics && (
                <form onSubmit={handleAddAward} className="space-y-2 no-print">
                  <Input
                    placeholder="Award or Degree (e.g., Star Greenhand, Forestry High Individual)"
                    value={newAward.category}
                    onChange={(e) => setNewAward({ ...newAward, category: e.target.value })}
                    required
                  />
                  <div className="flex gap-2">
                    <Input
                      placeholder="Recipient(s)"
                      value={newAward.recipient}
                      onChange={(e) => setNewAward({ ...newAward, recipient: e.target.value })}
                    />
                    <Input
                      placeholder="Presenter"
                      value={newAward.presenter}
                      onChange={(e) => setNewAward({ ...newAward, presenter: e.target.value })}
                    />
                    <Button type="submit" icon={Plus} className="shrink-0">
                      Add
                    </Button>
                  </div>
                </form>
              )}

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(plan.awards || []).map((aw) => (
                  <div key={aw.id} className="py-2.5">
                    {editingAwardId === aw.id ? (
                      <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg">
                        <Input
                          label="Award / Degree"
                          value={awardDraft.category}
                          onChange={(e) => setAwardDraft({ ...awardDraft, category: e.target.value })}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <Input
                            label="Recipient(s)"
                            value={awardDraft.recipient}
                            onChange={(e) => setAwardDraft({ ...awardDraft, recipient: e.target.value })}
                          />
                          <Input
                            label="Presenter"
                            value={awardDraft.presenter}
                            onChange={(e) => setAwardDraft({ ...awardDraft, presenter: e.target.value })}
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="secondary" onClick={() => setEditingAwardId(null)}>
                            Cancel
                          </Button>
                          <Button size="sm" icon={Save} onClick={() => handleSaveAward(aw.id)}>
                            Save
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">{aw.category}</p>
                          <p className="text-xs text-slate-500">
                            Recipient: {aw.recipient || 'TBD'} · Presenter: {aw.presenter || 'TBD'}
                          </p>
                        </div>
                        {canEditLogistics && (
                          <div className="flex items-center gap-1 no-print">
                            <button
                              onClick={() => startEditAward(aw)}
                              className="p-1 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                              title="Edit award"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteAward(aw.id)}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              title="Delete award"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: GUESTS, CANVA INVITATION & LIVE RSVPs */}
      {tab === 'guests' && (
        <div className="space-y-6">
          {/* Headcount Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 no-print">
            <Card>
              <span className="text-xs font-semibold uppercase text-slate-500">Total Attending</span>
              <div className="mt-1 text-3xl font-extrabold text-ffa-blue dark:text-ffa-gold">
                {totalAttendingHeadcount}
              </div>
              <p className="text-xs text-slate-500">{attendingParties} parties confirmed</p>
            </Card>
            <Card>
              <span className="text-xs font-semibold uppercase text-slate-500">Pending / Maybe</span>
              <div className="mt-1 text-3xl font-extrabold">{pendingCount}</div>
              <p className="text-xs text-slate-500">Awaiting reply</p>
            </Card>
            <Card>
              <span className="text-xs font-semibold uppercase text-slate-500">Checked In</span>
              <div className="mt-1 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {checkedInCount}
              </div>
              <p className="text-xs text-slate-500">Arrived at door</p>
            </Card>
            <Card>
              <span className="text-xs font-semibold uppercase text-slate-500">Total Entries</span>
              <div className="mt-1 text-3xl font-extrabold">{rsvps.length}</div>
              <p className="text-xs text-slate-500">On guest list</p>
            </Card>
          </div>

          {/* Canva Invite Upload + Public RSVP Link + Bulk Email Invite */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
            <Card className="space-y-4">
              <h2 className="text-base font-bold">Banquet Invitation & Public RSVP Page</h2>
              <p className="text-xs text-slate-500">
                Upload your Canva invitation (PNG/JPG) to Google Drive—it automatically displays on your public RSVP page where parents, alumni, and guests can RSVP with no login required!
              </p>

              {canEditLogistics && (
                <FileUploadField
                  folder="Banquet Invitations"
                  label="Upload Canva Invitation Image (PNG / JPG)"
                  value={plan.inviteImage}
                  onChange={(file) => savePlan({ inviteImage: file })}
                />
              )}

              {invitePreviewUrl && (
                <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 max-h-56 bg-slate-100 dark:bg-slate-950">
                  <img
                    src={invitePreviewUrl}
                    alt="Banquet Invitation Preview"
                    className="w-full max-h-56 object-contain"
                  />
                </div>
              )}

              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-2">
                <span className="text-xs font-bold text-ffa-blue dark:text-blue-300 block">
                  Public RSVP Link (Share with Guests):
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="text-xs bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 flex-1 truncate">
                    {rsvpUrl}
                  </code>
                  <Button size="sm" variant="secondary" icon={Copy} onClick={handleCopyRsvpLink}>
                    {copiedLink ? 'Copied!' : 'Copy'}
                  </Button>
                  <a href={rsvpUrl} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="secondary" icon={ExternalLink}>
                      Preview
                    </Button>
                  </a>
                </div>
              </div>
            </Card>

            <Card className="space-y-4">
              <h2 className="text-base font-bold">Invite Guests by Email</h2>
              <p className="text-xs text-slate-500">
                Click chapter members or parents below to add them—or paste extra email addresses—then click <strong>Add to Guest List</strong> or <strong>Open Email Invite</strong>.
              </p>

              {inviteDirectory.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Click to Select Chapter Users ({currentBulkEmailSet.size} selected)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => addInviteGroup('Students')}
                        className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-ffa-blue dark:text-ffa-gold hover:border-ffa-blue cursor-pointer"
                      >
                        + All Students
                      </button>
                      {advisor && inviteDirectory.some((e) => e.group === 'Parents') && (
                        <button
                          type="button"
                          onClick={() => addInviteGroup('Parents')}
                          className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-ffa-blue dark:text-ffa-gold hover:border-ffa-blue cursor-pointer"
                        >
                          + All Parents
                        </button>
                      )}
                      {currentBulkEmailSet.size > 0 && (
                        <button
                          type="button"
                          onClick={() => setBulkEmails('')}
                          className="px-2 py-0.5 rounded text-[11px] font-semibold text-slate-500 hover:text-red-600 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {inviteDirectory.map((entry) => {
                      const picked = currentBulkEmailSet.has(entry.email);
                      return (
                        <button
                          key={entry.email}
                          type="button"
                          onClick={() => toggleInviteEmail(entry.email)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            picked
                              ? 'bg-ffa-blue text-white border-ffa-blue dark:bg-ffa-gold dark:text-slate-950 dark:border-ffa-gold'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-ffa-blue'
                          }`}
                          title={entry.email}
                        >
                          {picked ? '✓ ' : '+ '}
                          {entry.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <Textarea
                label="Email Addresses to Invite"
                rows={3}
                placeholder="parent1@example.com, alumni@example.com&#10;headmaster@fryeburgacademy.org"
                value={bulkEmails}
                onChange={(e) => setBulkEmails(e.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={Plus} onClick={handleBulkAddEmails}>
                  Add to Guest List
                </Button>
                {advisor && (
                  <Button
                    size="sm"
                    icon={Mail}
                    onClick={handleSendInvitesDirect}
                    disabled={sendingInvites}
                  >
                    {sendingInvites ? 'Sending Invites...' : 'Send Invites Now'}
                  </Button>
                )}
                <Button size="sm" variant="secondary" icon={ExternalLink} onClick={handleEmailAllBcc}>
                  Open Gmail Draft
                </Button>
                <Button size="sm" variant="secondary" icon={Download} onClick={handleExportCsv}>
                  Export CSV
                </Button>
              </div>
            </Card>
          </div>

          {/* Add Guest Manually */}
          {canEditLogistics && (
            <Card className="no-print">
              <h3 className="text-sm font-bold mb-3">Add Guest Manually</h3>
              <form onSubmit={handleAddGuestManual} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                <Input
                  label="Guest Name"
                  placeholder="Full Name"
                  value={guestForm.name}
                  onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })}
                  required
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="optional"
                  value={guestForm.email}
                  onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })}
                />
                <Select
                  label="RSVP Status"
                  value={guestForm.status}
                  onChange={(e) => setGuestForm({ ...guestForm, status: e.target.value })}
                >
                  <option value="attending">Attending</option>
                  <option value="invited">Invited (Pending)</option>
                  <option value="maybe">Maybe</option>
                  <option value="declined">Declined</option>
                </Select>
                <Input
                  label="# Guests"
                  type="number"
                  min="0"
                  value={guestForm.guestCount}
                  onChange={(e) => setGuestForm({ ...guestForm, guestCount: e.target.value })}
                />
                <Input
                  label="Affiliation / Notes"
                  placeholder="Parent, Alumni..."
                  value={guestForm.affiliation}
                  onChange={(e) => setGuestForm({ ...guestForm, affiliation: e.target.value })}
                />
                <Button type="submit" icon={Plus}>
                  Add Guest
                </Button>
              </form>
            </Card>
          )}

          {/* Guest List & Check-In Table */}
          <Card className="print-sheet space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                Banquet Guest & RSVP Roster ({totalAttendingHeadcount} Attending)
              </h3>
              <Button size="sm" variant="secondary" icon={Download} onClick={handleExportCsv} className="no-print">
                Export CSV
              </Button>
            </div>

            {rsvps.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No guests or RSVPs yet. Paste email addresses above or share your public RSVP link!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                      <th className="py-2.5 pr-3">Guest</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 pr-3 text-center">Party Size</th>
                      <th className="py-2.5 pr-3">Affiliation / Dietary Notes</th>
                      <th className="py-2.5 pr-3">Check-In</th>
                      <th className="py-2.5 text-right no-print"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rsvps.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-3">
                          <div className="font-semibold">{r.name}</div>
                          {r.email && <div className="text-xs text-slate-500">{r.email}</div>}
                        </td>
                        <td className="py-3 pr-3">
                          <select
                            value={r.status || 'invited'}
                            disabled={!canEditLogistics}
                            onChange={(e) =>
                              updateRsvp(r.id, {
                                status: e.target.value,
                                guestCount:
                                  e.target.value === 'attending'
                                    ? Math.max(1, Number(r.guestCount) || 1)
                                    : 0,
                              })
                            }
                            className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold"
                          >
                            <option value="attending">Attending</option>
                            <option value="invited">Invited</option>
                            <option value="maybe">Maybe</option>
                            <option value="declined">Declined</option>
                          </select>
                        </td>
                        <td className="py-3 pr-3 text-center font-bold">
                          {r.status === 'attending' ? r.guestCount || 1 : '—'}
                        </td>
                        <td className="py-3 pr-3 text-xs text-slate-600 dark:text-slate-400">
                          {r.affiliation && <span className="font-medium">{r.affiliation}</span>}
                          {r.affiliation && r.notes ? ' · ' : ''}
                          {r.notes}
                        </td>
                        <td className="py-3 pr-3">
                          <button
                            type="button"
                            disabled={!canEditLogistics}
                            onClick={() => updateRsvp(r.id, { checkedIn: !r.checkedIn })}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                              r.checkedIn
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {r.checkedIn ? 'Checked In' : 'Check In'}
                          </button>
                        </td>
                        <td className="py-3 text-right no-print">
                          {canEditLogistics && (
                            <button
                              onClick={() => removeRsvp(r.id)}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: BANQUET SCRIPT (PERMISSION-CONTROLLED) */}
      {tab === 'script' && (
        <div className="space-y-4">
          {!canViewScript ? (
            <Card className="text-center py-12 space-y-2">
              <Lock className="w-10 h-10 mx-auto text-slate-400" />
              <h2 className="text-base font-bold">Banquet Script Access Restricted</h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                To keep awards and recognitions a surprise, the Banquet Script is restricted to the Advisor, Chapter President, and specifically assigned officers/members.
              </p>
            </Card>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                <Badge tone={canEditScript ? 'green' : 'blue'}>
                  {canEditScript ? 'You can edit this script' : 'View-only access'}
                </Badge>
                <div className="flex flex-wrap gap-2">
                  {canManageScriptAccess && (
                    <Button
                      variant="secondary"
                      icon={Lock}
                      onClick={() => setShowPermissions((s) => !s)}
                    >
                      {showPermissions ? 'Hide Access Controls' : 'Manage Who Can View / Edit'}
                    </Button>
                  )}
                  {canEditScript && (
                    <Button icon={Plus} onClick={() => setShowAddSection((s) => !s)}>
                      Add Script Section
                    </Button>
                  )}
                </div>
              </div>

              {showPermissions && canManageScriptAccess && (
                <Card className="no-print border-blue-200 dark:border-blue-800 space-y-3">
                  <div>
                    <h3 className="text-sm font-bold">Banquet Script Access Permissions</h3>
                    <p className="text-xs text-slate-500">
                      Advisors and the Chapter President always have full edit access. Choose which other officers or members can view or edit the script:
                    </p>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {users
                      .filter((u) => u.role !== 'advisor')
                      .map((u) => {
                        const targetId = u.uid || u.id;
                        const isPres =
                          u.role === 'officer' && (u.officerPositions || []).includes('president');
                        return (
                          <div key={targetId} className="py-2.5 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold">{u.name}</p>
                              <p className="text-xs text-slate-500">{u.email}</p>
                            </div>
                            {isPres ? (
                              <Badge tone="gold">President (Always Edit)</Badge>
                            ) : (
                              <select
                                value={getUserScriptPermission(targetId)}
                                onChange={(e) => setUserScriptPermission(targetId, e.target.value)}
                                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold"
                              >
                                <option value="none">No Access (Hidden)</option>
                                <option value="view">Can View</option>
                                <option value="edit">Can Edit</option>
                              </select>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </Card>
              )}

              {showAddSection && canEditScript && (
                <Card className="no-print">
                  <h3 className="text-sm font-bold mb-3">Add Script Section</h3>
                  <form onSubmit={handleAddSection} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Section Title"
                        placeholder="e.g., 10. Keynote Speaker Introduction"
                        value={newSection.title}
                        onChange={(e) => setNewSection({ ...newSection, title: e.target.value })}
                        required
                      />
                      <Input
                        label="Presenter(s)"
                        placeholder="e.g., Vice President"
                        value={newSection.presenter}
                        onChange={(e) => setNewSection({ ...newSection, presenter: e.target.value })}
                      />
                    </div>
                    <Textarea
                      label="Script Text"
                      rows={6}
                      value={newSection.content}
                      onChange={(e) => setNewSection({ ...newSection, content: e.target.value })}
                      required
                    />
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="secondary" onClick={() => setShowAddSection(false)}>
                        Cancel
                      </Button>
                      <Button type="submit">Add Section</Button>
                    </div>
                  </form>
                </Card>
              )}

              <div className="hidden print:block text-center border-b-2 border-ffa-blue pb-3 mb-4">
                <p className="text-xs font-bold uppercase tracking-widest">
                  Fryeburg Academy FFA Chapter
                </p>
                <h2 className="text-2xl font-extrabold">{plan.title} — Script</h2>
                <p className="text-xs">{formatDate(plan.date)}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                <span className="text-slate-500 mr-1">Speaker Colors:</span>
                {SPEAKER_STYLES.map((s) => (
                  <span key={s.key} className={`px-2 py-0.5 rounded ${s.cls}`}>
                    {s.key}
                  </span>
                ))}
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-950 border border-dashed border-amber-500 ml-1">
                  [Needs Edit]
                </span>
              </div>

              <div className="space-y-4">
                {plan.scriptSections.map((sec) => (
                  <Card key={sec.id} className="print-sheet space-y-3">
                    {editingSectionId === sec.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input
                            label="Section Title"
                            value={editDraft.title}
                            onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                          />
                          <Input
                            label="Presenter(s)"
                            value={editDraft.presenter}
                            onChange={(e) => setEditDraft({ ...editDraft, presenter: e.target.value })}
                          />
                        </div>
                        <Textarea
                          label="Script Text"
                          rows={12}
                          value={editDraft.content}
                          onChange={(e) => setEditDraft({ ...editDraft, content: e.target.value })}
                        />
                        <div className="flex justify-end gap-2">
                          <Button variant="secondary" size="sm" onClick={() => setEditingSectionId(null)}>
                            Cancel
                          </Button>
                          <Button size="sm" icon={Save} onClick={() => handleSaveSection(sec.id)}>
                            Save Section
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-extrabold text-ffa-blue dark:text-ffa-gold">
                                {sec.title}
                              </h3>
                              {countPlaceholders(sec.content) > 0 && (
                                <Badge tone="gold" className="no-print">
                                  {countPlaceholders(sec.content)} to fill in
                                </Badge>
                              )}
                            </div>
                            {sec.presenter && (
                              <p className="text-xs text-slate-500">Presenter: {sec.presenter}</p>
                            )}
                          </div>
                          {canEditScript && (
                            <div className="flex items-center gap-1 no-print">
                              <Button
                                size="sm"
                                variant="ghost"
                                icon={Edit3}
                                onClick={() => startEditSection(sec)}
                              >
                                Edit
                              </Button>
                              <button
                                onClick={() => handleDeleteSection(sec.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="text-sm text-slate-800 dark:text-slate-200 space-y-1">
                          {renderHighlightedScript(sec.content)}
                        </div>
                      </>
                    )}
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: BANQUET GOOGLE SLIDES PRESENTATION */}
      {tab === 'slides' && (
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <Input
                label="Banquet Google Slides Share URL"
                placeholder="https://docs.google.com/presentation/d/YOUR_PRESENTATION_ID/edit"
                value={slidesInput}
                disabled={!canEditLogistics}
                onChange={(e) => setSlidesInput(e.target.value)}
              />
              {canEditLogistics && (
                <Button
                  className="shrink-0"
                  onClick={() => savePlan({ slidesUrl: slidesInput.trim() })}
                >
                  Save Slides Link
                </Button>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Tip: In Google Slides, click <strong>Share</strong> and grant edit access to your Advisor/Officers. Anyone signed into their Google account in this browser can edit the slides directly below!
            </p>
          </Card>

          {slidesId ? (
            <Card className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => setSlidesMode('edit')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      slidesMode === 'edit'
                        ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Edit Slides Here
                  </button>
                  <button
                    onClick={() => setSlidesMode('present')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      slidesMode === 'present'
                        ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Presentation Preview
                  </button>
                </div>
                <a
                  href={`https://docs.google.com/presentation/d/${slidesId}/edit`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                >
                  Open in Google Slides <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="w-full aspect-16/10 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
                <iframe
                  title="Fryeburg Academy FFA Banquet Slides"
                  src={
                    slidesMode === 'edit'
                      ? `https://docs.google.com/presentation/d/${slidesId}/edit?rm=minimal`
                      : `https://docs.google.com/presentation/d/${slidesId}/embed?start=false&loop=false&delayms=5000`
                  }
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              </div>
            </Card>
          ) : (
            <Card className="text-center py-12 text-sm text-slate-500">
              Paste a Google Slides link above to view and edit your Banquet presentation right inside the portal.
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
