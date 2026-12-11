import { useState } from 'react';
import {
  Mail,
  Send,
  Copy,
  CheckCircle2,
  Clock,
  Trash2,
  Upload,
  Printer,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor } from '../data/constants';
import { sendChapterEmailViaBridge } from '../services/googleDrive';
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

export default function CommunicationsPage() {
  const { profile } = useAuth();
  const { data: users, update: updateUser } = useCollection('users');
  const { data: cdeSignups } = useCollection('cdeSignups');
  const { data: activitySheets } = useCollection('volunteerSignups');
  const {
    data: emailQueue,
    add: addEmailDoc,
    update: updateEmailDoc,
    remove: removeEmailDoc,
  } = useCollection('emailQueue');

  const advisorMode = isAdvisor(profile);
  const studentUsers = users.filter((u) => u.role !== 'advisor');

  const [tab, setTab] = useState('compose'); // 'compose' | 'queue' | 'sis' | 'emergency'

  // Compose state
  const [audience, setAudience] = useState({
    allMembers: true,
    allParents: false,
    officersOnly: false,
    cdeEvent: '',
    activityId: '',
    includeGroupParents: true,
  });
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // SIS Bulk Import state
  const [sisText, setSisText] = useState('');
  const [sisPreview, setSisPreview] = useState([]);
  const [sisImportedMsg, setSisImportedMsg] = useState('');

  // Compute target recipient email list from audience checkboxes
  const computeRecipients = () => {
    const emails = new Set();
    const userById = new Map(users.map((u) => [u.uid || u.id, u]));

    const addUser = (u, includeParent) => {
      if (!u) return;
      if (u.email) emails.add(u.email.trim().toLowerCase());
      if (includeParent && u.parentEmail) {
        u.parentEmail
          .split(/[,;\s]+/)
          .map((e) => e.trim().toLowerCase())
          .filter((e) => e.includes('@'))
          .forEach((e) => emails.add(e));
      }
    };

    if (audience.allMembers) {
      studentUsers.forEach((u) => addUser(u, false));
    }
    if (audience.allParents) {
      studentUsers.forEach((u) => {
        if (u.parentEmail) {
          u.parentEmail
            .split(/[,;\s]+/)
            .map((e) => e.trim().toLowerCase())
            .filter((e) => e.includes('@'))
            .forEach((e) => emails.add(e));
        }
      });
    }
    if (audience.officersOnly) {
      studentUsers.filter((u) => u.role === 'officer').forEach((u) => addUser(u, false));
    }
    if (audience.cdeEvent) {
      cdeSignups
        .filter((s) => s.eventName === audience.cdeEvent)
        .forEach((s) => addUser(userById.get(s.userId), audience.includeGroupParents));
    }
    if (audience.activityId) {
      const sheet = activitySheets.find((a) => a.id === audience.activityId);
      if (sheet) {
        (sheet.shifts || []).forEach((sh) => {
          (sh.volunteers || []).forEach((v) =>
            addUser(userById.get(v.uid), audience.includeGroupParents)
          );
        });
      }
    }

    return Array.from(emails);
  };

  const recipients = computeRecipients();
  const uniqueCdeNames = Array.from(new Set(cdeSignups.map((s) => s.eventName).filter(Boolean))).sort();
  const pendingCount = emailQueue.filter((e) => e.status === 'pending_approval').length;

  const handleCopyBcc = () => {
    navigator.clipboard.writeText(recipients.join(', '));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenMailto = () => {
    const sub = encodeURIComponent(subject || 'Fryeburg Academy FFA Update');
    const txt = encodeURIComponent(body || '');
    window.location.href = `mailto:?bcc=${encodeURIComponent(recipients.join(','))}&subject=${sub}&body=${txt}`;
  };

  const handleSubmitOrSend = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    if (recipients.length === 0) {
      alert('No recipient emails matched your selected audience.');
      return;
    }

    setSending(true);
    setStatusMsg('');
    try {
      if (advisorMode) {
        await sendChapterEmailViaBridge({
          bcc: recipients,
          subject: subject.trim(),
          body: body.trim(),
        });
        await addEmailDoc({
          subject: subject.trim(),
          body: body.trim(),
          recipients,
          recipientCount: recipients.length,
          status: 'sent',
          createdBy: 'Advisor',
          approvedBy: 'Advisor',
          sentDate: new Date().toISOString().slice(0, 10),
        });
        setStatusMsg(`Sent cleanly to ${recipients.length} recipient(s) via Google Apps Script!`);
      } else {
        await addEmailDoc({
          subject: subject.trim(),
          body: body.trim(),
          recipients,
          recipientCount: recipients.length,
          status: 'pending_approval',
          createdBy: profile?.name || 'Officer',
          sentDate: new Date().toISOString().slice(0, 10),
        });
        setStatusMsg('Submitted for Advisor review & approval! It will send once your Advisor approves it.');
      }
      setSubject('');
      setBody('');
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  const handleApproveAndSend = async (docItem) => {
    setSending(true);
    try {
      await sendChapterEmailViaBridge({
        bcc: docItem.recipients || [],
        subject: docItem.subject,
        body: docItem.body,
      });
      await updateEmailDoc(docItem.id, {
        status: 'sent',
        approvedBy: 'Advisor',
        sentDate: new Date().toISOString().slice(0, 10),
      });
      alert(`Approved and sent to ${(docItem.recipients || []).length} recipient(s)!`);
    } catch (err) {
      alert(
        `Could not send via Apps Script (${err.message}). Make sure you deployed the updated google-drive-bridge.gs with MailApp support!`
      );
    } finally {
      setSending(false);
    }
  };

  // SIS Bulk Import parser (supports tab-separated Excel paste or CSV)
  const handlePreviewSis = () => {
    setSisImportedMsg('');
    const lines = sisText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = lines.map((line, idx) => {
      const cols = line.includes('\t')
        ? line.split('\t').map((c) => c.trim())
        : line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));

      let studentHint = cols[0] || '';
      let parentName = '';
      let parentEmail = '';
      let parentPhone = '';

      if (cols.length === 2) {
        // Format: Student Name (or Email), Parent Email
        parentEmail = cols[1];
      } else if (cols.length === 3) {
        // Format: Student Name, Parent Name, Parent Email
        parentName = cols[1];
        parentEmail = cols[2];
      } else if (cols.length >= 4) {
        // Format: Student Name, Parent Name, Parent Email, Parent Phone (or Student Name, Student Email, Parent Name, Parent Email, Phone)
        const hasStudentEmailInCol2 = cols[1].includes('@') && cols.length >= 4 && cols[3].includes('@');
        if (hasStudentEmailInCol2) {
          studentHint = cols[1];
          parentName = cols[2];
          parentEmail = cols[3];
          parentPhone = cols[4] || '';
        } else {
          parentName = cols[1];
          parentEmail = cols[2];
          parentPhone = cols[3] || '';
        }
      }

      const normHint = studentHint.toLowerCase();
      const matchedUser = studentUsers.find(
        (u) =>
          (u.email || '').toLowerCase() === normHint ||
          (u.name || '').toLowerCase() === normHint ||
          (u.name || '').toLowerCase().includes(normHint)
      );

      return {
        idx,
        studentHint,
        parentName,
        parentEmail,
        parentPhone,
        matchedUser,
      };
    });

    setSisPreview(parsed);
  };

  const handleApplySisImport = async () => {
    let updatedCount = 0;
    for (const row of sisPreview) {
      if (row.matchedUser && (row.parentEmail || row.parentName || row.parentPhone)) {
        const updates = {};
        if (row.parentName) updates.parentName = row.parentName;
        if (row.parentEmail) updates.parentEmail = row.parentEmail;
        if (row.parentPhone) updates.parentPhone = row.parentPhone;
        await updateUser(row.matchedUser.id, updates);
        updatedCount += 1;
      }
    }
    setSisImportedMsg(`Updated parent contact info for ${updatedCount} student(s)!`);
    setSisPreview([]);
    setSisText('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="blue">Members & Parents</Badge>}
        title="Chapter Communications & Contacts"
        subtitle="Email members, parents, CDE teams, or trip groups (with Advisor approval required for officer-drafted emails), import SIS parent contacts, and print Emergency Contact Sheets."
        actions={
          advisorMode && tab === 'emergency' && (
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print Emergency Sheet
            </Button>
          )
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 no-print">
        {[
          { id: 'compose', label: 'Compose Email', icon: Mail },
          {
            id: 'queue',
            label: `Approval Queue & Sent (${pendingCount > 0 ? `${pendingCount} Pending` : emailQueue.length})`,
            icon: Clock,
          },
          advisorMode && { id: 'sis', label: 'Bulk Import Parent Emails (SIS)', icon: Upload },
          advisorMode && { id: 'emergency', label: 'Emergency Contact Sheet', icon: Users },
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

      {/* TAB 1: COMPOSE EMAIL */}
      {tab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="space-y-4">
            <h2 className="text-base font-bold">1. Select Audience</h2>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={audience.allMembers}
                  onChange={(e) => setAudience({ ...audience, allMembers: e.target.checked })}
                  className="accent-ffa-blue dark:accent-ffa-gold"
                />
                <span>All FFA Members ({studentUsers.length})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={audience.allParents}
                  onChange={(e) => setAudience({ ...audience, allParents: e.target.checked })}
                  className="accent-ffa-blue dark:accent-ffa-gold"
                />
                <span>
                  All Parents / Guardians (
                  {studentUsers.filter((u) => Boolean(u.parentEmail)).length} on file)
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={audience.officersOnly}
                  onChange={(e) => setAudience({ ...audience, officersOnly: e.target.checked })}
                  className="accent-ffa-blue dark:accent-ffa-gold"
                />
                <span>Officers Only</span>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <Select
                label="Or Specific CDE / LDE Team"
                value={audience.cdeEvent}
                onChange={(e) => setAudience({ ...audience, cdeEvent: e.target.value })}
              >
                <option value="">— None —</option>
                {uniqueCdeNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>

              <Select
                label="Or Specific Activity / Trip Sign-Up"
                value={audience.activityId}
                onChange={(e) => setAudience({ ...audience, activityId: e.target.value })}
              >
                <option value="">— None —</option>
                {activitySheets.map((sh) => (
                  <option key={sh.id} value={sh.id}>
                    {sh.title}
                  </option>
                ))}
              </Select>

              {(audience.cdeEvent || audience.activityId) && (
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={audience.includeGroupParents}
                    onChange={(e) =>
                      setAudience({ ...audience, includeGroupParents: e.target.checked })
                    }
                    className="accent-ffa-blue dark:accent-ffa-gold"
                  />
                  <span>Also include parents for selected team/trip</span>
                </label>
              )}
            </div>

            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Matched Recipients:</span>
                <Badge tone="blue">{recipients.length} emails</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={Copy} onClick={handleCopyBcc}>
                  {copied ? 'Copied!' : 'Copy BCC'}
                </Button>
                {advisorMode && (
                  <Button size="sm" variant="secondary" icon={Mail} onClick={handleOpenMailto}>
                    Open in Email App
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">2. Compose Message</h2>
              {!advisorMode && (
                <Badge tone="gold">
                  <ShieldAlert className="w-3 h-3 mr-1" /> Requires Advisor Approval
                </Badge>
              )}
            </div>

            {statusMsg && (
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-ffa-blue dark:text-blue-200">
                {statusMsg}
              </div>
            )}

            <form onSubmit={handleSubmitOrSend} className="space-y-4">
              <Input
                label="Subject Line"
                placeholder="e.g., Fryeburg Academy FFA — Upcoming Meeting & Orono Conference Details"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
              <Textarea
                label="Message Body"
                rows={9}
                placeholder="Hello Fryeburg Academy FFA Families & Members,&#10;&#10;..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
              />
              <div className="flex justify-end gap-2">
                <Button type="submit" icon={Send} disabled={sending || recipients.length === 0}>
                  {sending
                    ? 'Sending...'
                    : advisorMode
                    ? `Send Email Now (${recipients.length} BCC)`
                    : 'Submit for Advisor Approval'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 2: APPROVAL QUEUE & SENT LOG */}
      {tab === 'queue' && (
        <div className="space-y-4">
          {emailQueue.length === 0 ? (
            <EmptyState
              icon={Mail}
              title="No drafted or sent chapter emails yet"
              description="Emails submitted by Officers for Advisor approval and sent chapter emails will appear here."
            />
          ) : (
            emailQueue.map((item) => (
              <Card key={item.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base">{item.subject}</h3>
                      <Badge tone={item.status === 'sent' ? 'green' : 'gold'}>
                        {item.status === 'sent' ? 'Sent' : 'Pending Advisor Approval'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDate(item.sentDate)} · Drafted by {item.createdBy} ·{' '}
                      {item.recipientCount || (item.recipients || []).length} recipients
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {advisorMode && item.status === 'pending_approval' && (
                      <Button
                        size="sm"
                        icon={CheckCircle2}
                        disabled={sending}
                        onClick={() => handleApproveAndSend(item)}
                      >
                        Approve & Send Now
                      </Button>
                    )}
                    {advisorMode && (
                      <button
                        onClick={() => removeEmailDoc(item.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg">
                  {item.body}
                </p>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 3: BULK SIS PARENT IMPORT (ADVISOR ONLY) */}
      {tab === 'sis' && advisorMode && (
        <div className="space-y-4">
          <Card className="space-y-4">
            <div>
              <h2 className="text-base font-bold">Bulk Import Parent Emails from SIS / Excel</h2>
              <p className="text-xs text-slate-500 mt-1">
                Paste rows directly from Excel, Google Sheets, or a CSV export. Supported formats (comma or tab-separated):
                <br />• <code>Student Name, Parent Email</code>
                <br />• <code>Student Name, Parent Name, Parent Email, Parent Phone</code>
              </p>
            </div>

            {sisImportedMsg && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {sisImportedMsg}
              </div>
            )}

            <Textarea
              label="Paste SIS Rows Here"
              rows={6}
              placeholder="Marley Guptill, Sarah Guptill, sguptill@example.com, 207-555-0101&#10;Paige Robbins, Mark Robbins, mrobbins@example.com, 207-555-0102"
              value={sisText}
              onChange={(e) => setSisText(e.target.value)}
            />
            <div className="flex gap-2">
              <Button variant="secondary" onClick={handlePreviewSis}>
                Preview Matches
              </Button>
              {sisPreview.some((r) => r.matchedUser) && (
                <Button icon={CheckCircle2} onClick={handleApplySisImport}>
                  Save {sisPreview.filter((r) => r.matchedUser).length} Matched Contact(s)
                </Button>
              )}
            </div>

            {sisPreview.length > 0 && (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 uppercase text-slate-500">
                      <th className="py-2 pr-3">Input Student</th>
                      <th className="py-2 pr-3">Matched Account</th>
                      <th className="py-2 pr-3">Parent Name</th>
                      <th className="py-2 pr-3">Parent Email</th>
                      <th className="py-2">Phone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sisPreview.map((r) => (
                      <tr key={r.idx}>
                        <td className="py-2 pr-3 font-medium">{r.studentHint}</td>
                        <td className="py-2 pr-3">
                          {r.matchedUser ? (
                            <Badge tone="green">{r.matchedUser.name}</Badge>
                          ) : (
                            <Badge tone="gold">No matching account yet</Badge>
                          )}
                        </td>
                        <td className="py-2 pr-3">{r.parentName || '—'}</td>
                        <td className="py-2 pr-3">{r.parentEmail || '—'}</td>
                        <td className="py-2">{r.parentPhone || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 4: PRINTABLE EMERGENCY CONTACT SHEET (ADVISOR ONLY) */}
      {tab === 'emergency' && advisorMode && (
        <Card className="print-sheet space-y-4">
          <div className="text-center border-b-2 border-ffa-blue pb-3">
            <p className="text-xs font-bold uppercase tracking-widest text-ffa-blue dark:text-ffa-gold">
              Fryeburg Academy FFA Chapter — Confidential Advisor Copy
            </p>
            <h2 className="text-2xl font-extrabold mt-1">Emergency Contact & Field Trip Roster</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border border-slate-300 dark:border-slate-700">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 uppercase">
                  <th className="p-2 border border-slate-300 dark:border-slate-700">Student</th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700">Class</th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700">Parent / Guardian</th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700">Parent Email</th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700">Emergency Phone</th>
                  <th className="p-2 border border-slate-300 dark:border-slate-700">Allergies / Notes</th>
                </tr>
              </thead>
              <tbody>
                {studentUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="p-2 border border-slate-300 dark:border-slate-700 font-semibold">
                      {u.name}
                    </td>
                    <td className="p-2 border border-slate-300 dark:border-slate-700">
                      {u.gradYear || '—'}
                    </td>
                    <td className="p-2 border border-slate-300 dark:border-slate-700">
                      {u.parentName || '—'}
                    </td>
                    <td className="p-2 border border-slate-300 dark:border-slate-700">
                      {u.parentEmail || '—'}
                    </td>
                    <td className="p-2 border border-slate-300 dark:border-slate-700 font-semibold">
                      {u.parentPhone || '—'}
                    </td>
                    <td className="p-2 border border-slate-300 dark:border-slate-700">
                      {u.medicalNotes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
