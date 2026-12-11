import { useState } from 'react';
import {
  Users,
  HardDrive,
  Plus,
  Trash2,
  RotateCcw,
  Sparkles,
  Check,
  MessageSquare,
  Award,
  Edit3,
  Save,
  CalendarRange,
  GraduationCap,
  QrCode,
  Printer,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection, setRecord, resetDemoData } from '../services/dataStore';
import {
  OFFICER_POSITIONS,
  CDE_LDE_CATALOG,
  DEFAULT_SCHOOL_YEAR,
  SCHOOL_YEAR_OPTIONS,
  getNextSchoolYear,
  getOfficerPositions,
  getRoleSummary,
} from '../data/constants';
import { getDriveBridgeUrl, setDriveBridgeUrl } from '../services/googleDrive';
import { formatDate } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  Textarea,
  PageHeader,
} from '../components/UI';

export default function AdvisorConsole() {
  const { profile, isDemoMode } = useAuth();
  const { data: users, update: updateUser, remove: removeUser } = useCollection('users');
  const { data: notes, add: addNote, remove: removeNote } = useCollection('advisorNotes');
  const { data: settingsDocs } = useCollection('chapterSettings');
  const {
    data: cdeConfig,
    set: setCdeConfig,
    remove: removeCdeConfig,
  } = useCollection('cdeCatalogConfig');

  const [tab, setTab] = useState('users'); // 'users' | 'year' | 'cde' | 'collab' | 'drive' | 'roadmap'
  const [editingUserId, setEditingUserId] = useState(null);
  const [userDraft, setUserDraft] = useState({ name: '', gradYear: '' });
  const [pendingLinkMap, setPendingLinkMap] = useState({});
  const [driveUrl, setDriveUrl] = useState(getDriveBridgeUrl());
  const [driveSaved, setDriveSaved] = useState(false);

  // Chapter Year & Rollover state
  const settings = settingsDocs.find((d) => d.id === 'main') || settingsDocs[0] || {};
  const activeSchoolYear = settings.activeSchoolYear || DEFAULT_SCHOOL_YEAR;
  const officerAppTerm = settings.officerAppTerm || getNextSchoolYear(activeSchoolYear);
  const officerAppsOpen = settings.officerAppsOpen !== false;
  const [themeDraft, setThemeDraft] = useState('');
  const [themeInitialized, setThemeInitialized] = useState(false);
  const [gradYearToRoll, setGradYearToRoll] = useState('');
  const [rolloverBusy, setRolloverBusy] = useState(false);

  const effectiveTheme = themeInitialized
    ? themeDraft
    : settings.poaTheme || 'Let your learning lead to action.';

  const saveChapterSettings = async (patch) => {
    await setRecord('chapterSettings', 'main', {
      ...settings,
      activeSchoolYear,
      officerAppTerm,
      officerAppsOpen,
      poaTheme: effectiveTheme,
      ...patch,
    });
  };

  const pendingUsers = users.filter((u) => u.role === 'pending');
  const activeUsers = users.filter((u) => u.role !== 'pending' && u.role !== 'declined');
  const studentRoster = users
    .filter((u) => u.role === 'member' || u.role === 'officer')
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  const handleApprovePending = async (pendingUser, targetRole) => {
    const linkedId = pendingLinkMap[pendingUser.id] || '';
    const linkedStudentIds = targetRole === 'parent' && linkedId ? [linkedId] : [];
    await updateUser(pendingUser.id, {
      role: targetRole,
      officerPositions: [],
      linkedStudentIds,
    });
    if (targetRole === 'parent' && linkedId) {
      const stu = studentRoster.find((s) => (s.uid || s.id) === linkedId);
      if (stu && !stu.parentEmail) {
        await updateUser(stu.id, {
          parentName: stu.parentName || pendingUser.name || '',
          parentEmail: pendingUser.email || '',
        });
      }
    }
  };

  const handleToggleParentStudentLink = async (parentUser, studentUid) => {
    const current = Array.isArray(parentUser.linkedStudentIds) ? parentUser.linkedStudentIds : [];
    const exists = current.includes(studentUid);
    const next = exists ? current.filter((id) => id !== studentUid) : [...current, studentUid];
    await updateUser(parentUser.id, { linkedStudentIds: next });
    const stu = studentRoster.find((s) => (s.uid || s.id) === studentUid);
    if (!exists && stu && !stu.parentEmail) {
      await updateUser(stu.id, {
        parentName: stu.parentName || parentUser.name || '',
        parentEmail: parentUser.email || '',
      });
    } else if (exists && stu && (stu.parentEmail || '').toLowerCase() === (parentUser.email || '').toLowerCase()) {
      await updateUser(stu.id, {
        parentName: '',
        parentEmail: '',
      });
    }
  };

  const [noteForm, setNoteForm] = useState({ title: '', content: '' });
  const [customEvent, setCustomEvent] = useState({
    type: 'CDE',
    name: '',
    teamSize: 'Team of 4',
    summary: '',
  });

  // Merge default CDE/LDE catalog with Advisor overrides & custom Maine events
  const configMap = new Map(cdeConfig.map((c) => [c.id, c]));
  const resolveAvailability = (cfg, fallback = 'offered') => {
    if (!cfg) return fallback;
    if (cfg.availability) return cfg.availability;
    return cfg.enabled === false ? 'not_in_maine' : fallback;
  };
  const mergedDefaults = CDE_LDE_CATALOG.map((ev) => {
    const cfg = configMap.get(ev.id);
    const availability = resolveAvailability(cfg, ev.defaultAvailability || 'offered');
    return {
      ...ev,
      availability,
      enabled: availability !== 'hidden',
      custom: false,
    };
  });
  const customEvents = cdeConfig
    .filter((c) => c.custom)
    .map((c) => ({ ...c, availability: resolveAvailability(c) }));
  const allEvents = [...customEvents, ...mergedDefaults].sort((a, b) =>
    (a.name || '').localeCompare(b.name || '')
  );
  const cdeEvents = allEvents.filter((e) => e.type === 'CDE');
  const ldeEvents = allEvents.filter((e) => e.type === 'LDE');

  const handleAvailabilityChange = async (ev, nextAvailability) => {
    await setCdeConfig(ev.id, {
      ...ev,
      availability: nextAvailability,
      enabled: nextAvailability !== 'hidden',
    });
  };

  const handleAddCustomEvent = async (e) => {
    e.preventDefault();
    if (!customEvent.name.trim()) return;
    const id = `custom_${Date.now()}`;
    await setCdeConfig(id, {
      id,
      ...customEvent,
      availability: 'offered',
      enabled: true,
      custom: true,
    });
    setCustomEvent({ type: 'CDE', name: '', teamSize: 'Team of 4', summary: '' });
  };

  const startEditUser = (u) => {
    setEditingUserId(u.id);
    setUserDraft({ name: u.name || '', gradYear: u.gradYear || '' });
  };

  const handleSaveUser = async (userId) => {
    if (!userDraft.name.trim()) return;
    await updateUser(userId, {
      name: userDraft.name.trim(),
      gradYear: userDraft.gradYear.trim(),
    });
    setEditingUserId(null);
  };

  const handleRoleChange = async (userObj, nextRole) => {
    const updates = { role: nextRole };
    if (nextRole !== 'officer') {
      updates.officerPositions = [];
    } else if (getOfficerPositions(userObj).length === 0) {
      updates.officerPositions = ['secretary'];
    }
    await updateUser(userObj.id, updates);
  };

  const toggleOfficerSeat = async (userObj, seatId) => {
    const current = getOfficerPositions(userObj);
    const next = current.includes(seatId)
      ? current.filter((p) => p !== seatId)
      : [...current, seatId];
    await updateUser(userObj.id, {
      role: next.length > 0 ? 'officer' : 'member',
      officerPositions: next,
    });
  };

  const handleSaveDriveUrl = (e) => {
    e.preventDefault();
    setDriveBridgeUrl(driveUrl);
    setDriveSaved(true);
    setTimeout(() => setDriveSaved(false), 2500);
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteForm.title.trim()) return;
    await addNote({
      ...noteForm,
      author: profile?.name || 'Advisor',
      date: new Date().toISOString().slice(0, 10),
    });
    setNoteForm({ title: '', content: '' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="blue">Fryeburg Academy Ag Teacher Administration</Badge>}
        title="Advisor & Admin Console"
        subtitle="Assign member, multi-seat officer, and co-advisor roles; manage Maine CDE/LDE availability; and configure Google Drive storage."
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'users', label: `Users & Roles (${users.length})`, icon: Users },
          { id: 'year', label: `Year & Rollover (${activeSchoolYear})`, icon: CalendarRange },
          { id: 'qr', label: 'QR Code App Flyer', icon: QrCode },
          { id: 'cde', label: `Maine CDE / LDE Manager`, icon: Award },
          { id: 'collab', label: `Ag Teacher Collaboration (${notes.length})`, icon: MessageSquare },
          { id: 'drive', label: 'Google Drive & Setup', icon: HardDrive },
          { id: 'roadmap', label: 'Phase 2 Modules', icon: Sparkles },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${tab === t.id
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: USERS & MULTI-SEAT OFFICER ROLES */}
      {tab === 'users' && (
        <div className="space-y-4">
          {/* Pending Account Approvals Queue */}
          {pendingUsers.length > 0 && (
            <Card className="border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/20 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-amber-900 dark:text-amber-200">
                    Pending Account Approvals ({pendingUsers.length})
                  </h2>
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    These users signed up with a non-school email. Approve them as a{' '}
                    <strong>Parent / Guardian</strong> (and optionally link their student) or as a{' '}
                    <strong>Student</strong>.
                  </p>
                </div>
                <Badge tone="amber">Action Needed</Badge>
              </div>

              <div className="space-y-3">
                {pendingUsers.map((pu) => (
                  <div
                    key={pu.id}
                    className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-sm">{pu.name}</p>
                      <p className="text-xs text-slate-500">{pu.email}</p>
                      {pu.studentNames && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          Student(s): <span className="font-medium">{pu.studentNames}</span>
                        </p>
                      )}
                      {pu.phone && (
                        <p className="text-xs text-slate-500">Phone: {pu.phone}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={pendingLinkMap[pu.id] || ''}
                        onChange={(e) =>
                          setPendingLinkMap((prev) => ({ ...prev, [pu.id]: e.target.value }))
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Link to Student (Optional)...</option>
                        {studentRoster.map((s) => (
                          <option key={s.id} value={s.uid || s.id}>
                            {s.name} {s.gradYear ? `(${s.gradYear})` : ''}
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleApprovePending(pu, 'parent')}
                      >
                        Approve as Parent
                      </Button>
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => handleApprovePending(pu, 'member')}
                      >
                        Approve as Student
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          if (window.confirm(`Decline ${pu.name}'s account request?`)) {
                            updateUser(pu.id, { role: 'declined', officerPositions: [], linkedStudentIds: [] });
                          }
                        }}
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-slate-700 dark:text-slate-300">
            <strong>School-email auto-approval:</strong> Students signing up with{' '}
            <code>@fryeburgacademy.org</code> or <code>@myfryeburg.org</code> are automatically
            approved as <strong>FFA Members</strong>. Outside emails wait in the Pending Approval
            queue above. Officers can hold <strong>one or multiple positions</strong> at the same
            time.
          </div>

          <div className="space-y-3">
            {activeUsers.map((u) => {
              const seats = getOfficerPositions(u);
              return (
                <Card key={u.id} className="space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {editingUserId === u.id ? (
                      <div className="flex flex-wrap items-end gap-2 flex-1">
                        <div className="min-w-[180px] flex-1">
                          <Input
                            label="Full Name"
                            value={userDraft.name}
                            onChange={(e) => setUserDraft({ ...userDraft, name: e.target.value })}
                          />
                        </div>
                        <div className="w-28">
                          <Input
                            label="Grad Year"
                            placeholder="2028"
                            value={userDraft.gradYear}
                            onChange={(e) => setUserDraft({ ...userDraft, gradYear: e.target.value })}
                          />
                        </div>
                        <Button size="sm" icon={Save} onClick={() => handleSaveUser(u.id)}>
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setEditingUserId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-base">{u.name}</h3>
                          <Badge tone={u.role === 'advisor' ? 'blue' : u.role === 'officer' ? 'gold' : 'slate'}>
                            {getRoleSummary(u)}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => startEditUser(u)}
                            className="p-1 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                            title="Edit user name or grad year"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {u.id !== (profile?.uid || profile?.id) && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Remove ${u.name} from the chapter roster?`)) {
                                  removeUser(u.id);
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              title="Remove user from roster"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {u.email} {u.gradYear ? `· Class of ${u.gradYear}` : ''}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500">Role:</span>
                      <select
                        value={u.role || 'member'}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold"
                      >
                        <option value="member">FFA Member (Student)</option>
                        <option value="officer">Chapter Officer</option>
                        <option value="parent">Parent / Guardian</option>
                        <option value="advisor">Ag Teacher / Advisor</option>
                      </select>
                    </div>
                  </div>

                  {u.role === 'parent' && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Linked Student(s) — shown in this Parent&apos;s private Hub:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {studentRoster.map((s) => {
                          const sUid = s.uid || s.id;
                          const linked = (u.linkedStudentIds || []).includes(sUid);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handleToggleParentStudentLink(u, sUid)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                linked
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-ffa-blue'
                              }`}
                            >
                              {linked && <Check className="w-3.5 h-3.5" />}
                              {s.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {u.role === 'officer' && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Assigned Officer Positions (select one or more):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {OFFICER_POSITIONS.map((pos) => {
                          const active = seats.includes(pos.id);
                          return (
                            <button
                              key={pos.id}
                              type="button"
                              onClick={() => toggleOfficerSeat(u, pos.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${active
                                  ? 'bg-ffa-blue text-white border-ffa-blue dark:bg-ffa-gold dark:text-slate-950 dark:border-ffa-gold'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-ffa-blue'
                                }`}
                            >
                              {active && <Check className="w-3.5 h-3.5" />}
                              {pos.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: MAINE CDE & LDE MANAGER */}
      {tab === 'cde' && (
        <div className="space-y-6">
          <Card>
            <h2 className="text-base font-bold mb-3">Add a Custom Maine FFA Event</h2>
            <form onSubmit={handleAddCustomEvent} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Select
                  label="Type"
                  value={customEvent.type}
                  onChange={(e) => setCustomEvent({ ...customEvent, type: e.target.value })}
                >
                  <option value="CDE">CDE</option>
                  <option value="LDE">LDE</option>
                </Select>
                <div className="sm:col-span-2">
                  <Input
                    label="Event Name"
                    placeholder="e.g., Safe Tractor Driving / Maine Quiz Bowl"
                    value={customEvent.name}
                    onChange={(e) => setCustomEvent({ ...customEvent, name: e.target.value })}
                    required
                  />
                </div>
                <Input
                  label="Team Size"
                  placeholder="Individual / Team of 4"
                  value={customEvent.teamSize}
                  onChange={(e) => setCustomEvent({ ...customEvent, teamSize: e.target.value })}
                />
              </div>
              <Input
                label="Short Description"
                placeholder="Brief summary of the event..."
                value={customEvent.summary}
                onChange={(e) => setCustomEvent({ ...customEvent, summary: e.target.value })}
              />
              <div className="flex justify-end">
                <Button type="submit" icon={Plus}>
                  Add Custom Event
                </Button>
              </div>
            </form>
          </Card>

          <Card className="space-y-3">
            <div>
              <h2 className="text-base font-bold">Manage Maine CDE & LDE Availability</h2>
              <p className="text-xs text-slate-500">
                Mark events as <strong>Offered in Maine</strong> (shown by default), <strong>Not Offered in Maine</strong> (tucked behind a student toggle with an “Express Interest” button), or <strong>Hidden</strong>.
              </p>
            </div>
            {[
              { title: 'Career Development Events (CDEs)', list: cdeEvents },
              { title: 'Leadership Development Events (LDEs)', list: ldeEvents },
            ].map((group) => (
              <div key={group.title} className="space-y-1 pt-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-ffa-blue dark:text-ffa-gold pb-1 border-b border-slate-200 dark:border-slate-800">
                  {group.title} ({group.list.length}) — A–Z
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {group.list.map((ev) => {
                    const size = ev.teamSize || '';
                    const isBoth = /individual/i.test(size) && /team/i.test(size);
                    const indiv = !isBoth && /individual/i.test(size);
                    return (
                      <div key={ev.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`font-semibold text-sm ${ev.availability === 'hidden' ? 'line-through text-slate-400' : ''}`}>
                              {ev.name}
                            </span>
                            <Badge tone={ev.type === 'LDE' ? 'purple' : 'blue'}>{ev.type}</Badge>
                            <Badge tone={isBoth ? 'blue' : indiv ? 'gold' : 'green'}>
                              {isBoth ? 'Individual / Team' : indiv ? 'Individual' : 'Team'}
                            </Badge>
                            {ev.level === 'State-Only' && <Badge tone="slate">State-Only</Badge>}
                            {ev.custom && <Badge tone="slate">Custom Maine Event</Badge>}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{ev.summary}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={ev.availability || 'offered'}
                            onChange={(e) => handleAvailabilityChange(ev, e.target.value)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                              ev.availability === 'offered'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                : ev.availability === 'not_in_maine'
                                ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                                : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                            }`}
                          >
                            <option value="offered" className="text-slate-900">Offered in Maine</option>
                            <option value="not_in_maine" className="text-slate-900">Not Offered in Maine</option>
                            <option value="hidden" className="text-slate-900">Hidden</option>
                          </select>
                          {ev.custom && (
                            <button
                              type="button"
                              onClick={() => removeCdeConfig(ev.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              title="Delete custom event"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* TAB 3: AG TEACHER COLLABORATION */}
      {tab === 'collab' && (
        <div className="space-y-6">
          <Card>
            <h2 className="text-base font-bold mb-3">Shared Advisor Notes & Planning</h2>
            <p className="text-xs text-slate-500 mb-4">
              Visible only to Ag Teachers / Advisors. Use this space to coordinate chapter trips, budgets, and program needs across multiple advisors.
            </p>
            <form onSubmit={handleAddNote} className="space-y-3">
              <Input
                label="Topic"
                placeholder="e.g., Greenhouse Supplies Order / State Convention Chaperones"
                value={noteForm.title}
                onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                required
              />
              <Textarea
                label="Notes"
                rows={3}
                placeholder="Details, action items, or questions for co-advisors..."
                value={noteForm.content}
                onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
                required
              />
              <div className="flex justify-end">
                <Button type="submit" icon={Plus}>
                  Add Advisor Note
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-3">
            {notes.map((n) => (
              <Card key={n.id} className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-bold">{n.title}</h3>
                  <p className="text-xs text-slate-500">
                    {formatDate(n.date)} · {n.author}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-2">{n.content}</p>
                </div>
                <button
                  onClick={() => removeNote(n.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: GOOGLE DRIVE & FIREBASE SETUP */}
      {tab === 'drive' && (
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
                <h2 className="text-base font-bold">Google Drive Storage Bridge</h2>
              </div>
              <Badge tone={driveUrl ? 'green' : 'gold'}>
                {driveUrl ? 'Connected' : 'Local Demo Mode'}
              </Badge>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Uploads from Treasurer receipts, Reporter photos, and Member SAEs are sent to your chapter’s Google Drive through a free Google Apps Script Web App—no Firebase Blaze Storage required. See{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">
                docs/google-drive-bridge.gs
              </code>{' '}
              for the 2-minute setup script.
            </p>
            <form onSubmit={handleSaveDriveUrl} className="flex flex-col sm:flex-row gap-3 items-end">
              <Input
                label="Google Apps Script Web App URL"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
              />
              <Button type="submit" className="shrink-0">
                {driveSaved ? 'Saved!' : 'Save URL'}
              </Button>
            </form>
          </Card>

          {isDemoMode && (
            <Card className="space-y-3 border-amber-200 dark:border-amber-900">
              <h3 className="text-sm font-bold">Local Preview Mode Active</h3>
              <Button
                variant="secondary"
                size="sm"
                icon={RotateCcw}
                onClick={() => {
                  resetDemoData();
                  window.location.reload();
                }}
              >
                Reset Sample Demo Data
              </Button>
            </Card>
          )}
        </div>
      )}

      {/* TAB: PRINTABLE QR CODE APP FLYER */}
      {tab === 'qr' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <div>
              <h2 className="text-base font-bold">Printable QR Code Flyer</h2>
              <p className="text-xs text-slate-500">
                Print this 1-page poster for your ag room wall, chapter meetings, or parent night so students &amp; parents can scan straight to the portal and install the phone app.
              </p>
            </div>
            <Button icon={Printer} onClick={() => window.print()}>
              Print QR Code Flyer
            </Button>
          </div>

          <Card className="print-sheet max-w-2xl mx-auto p-6 sm:p-10 text-center space-y-6 border-2 border-ffa-blue dark:border-ffa-gold">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-ffa-blue text-ffa-gold text-xs font-extrabold uppercase tracking-widest">
                Fryeburg Academy FFA Chapter
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-ffa-blue dark:text-white tracking-tight">
                Get the FA FFA Portal &amp; Phone App
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Calendar · POA · CDEs &amp; LDEs · SAEs · Testing Center · Parent Hub
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-3 py-2">
              <div className="p-4 rounded-2xl bg-white border-4 border-ffa-gold shadow-md inline-block">
                <img
                  src="https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=8&color=003B73&data=https%3A%2F%2Ffa-ffa.web.app"
                  alt="QR Code for https://fa-ffa.web.app"
                  className="w-56 h-56 sm:w-64 sm:h-64 block"
                />
              </div>
              <div className="space-y-0.5">
                <p className="text-lg font-extrabold text-ffa-blue dark:text-ffa-gold tracking-tight">
                  https://fa-ffa.web.app
                </p>
                <p className="text-xs text-slate-500">
                  Point your phone camera at the QR code above (or type the exact link—no <code>www.</code>)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-2">
              <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-1.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-ffa-blue dark:text-ffa-gold">
                  iPhone / iPad (Safari)
                </p>
                <ol className="text-xs text-slate-700 dark:text-slate-300 list-decimal pl-4 space-y-1">
                  <li>Scan the QR code to open in <strong>Safari</strong>.</li>
                  <li>Tap the <strong>Share</strong> icon (box with up arrow).</li>
                  <li>Tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</li>
                </ol>
              </div>
              <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-1.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-ffa-blue dark:text-ffa-gold">
                  Android (Chrome)
                </p>
                <ol className="text-xs text-slate-700 dark:text-slate-300 list-decimal pl-4 space-y-1">
                  <li>Scan the QR code to open in <strong>Chrome</strong>.</li>
                  <li>Tap <strong>Install FA FFA App</strong> (or menu <strong>⋮</strong>).</li>
                  <li>Tap <strong>Install</strong> to add the icon to your screen.</li>
                </ol>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 text-left space-y-1">
              <p>
                <strong>Students:</strong> Sign up with your <code>@fryeburgacademy.org</code> or{' '}
                <code>@myfryeburg.org</code> email for instant approval.
              </p>
              <p>
                <strong>Parents &amp; Guardians:</strong> Tap <strong>Create Account → Parent / Guardian</strong> with your personal email; your Advisor will approve and link you to your student!
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 5: PHASE 2 ROADMAP */}
      {tab === 'roadmap' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="space-y-2 border-dashed">
            <Badge tone="gold">Planned — Phase 2</Badge>
            <h3 className="text-lg font-bold">Alumni & Supporters Portal</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Volunteer skill inventory, CDE/LDE judging & coaching sign-ups, and chapter supporter directory. The <code className="text-xs">alumni</code> role is already reserved in the data model.
            </p>
          </Card>
          <Card className="space-y-2 border-dashed">
            <Badge tone="gold">Planned — Phase 2</Badge>
            <h3 className="text-lg font-bold">Executive Board & “Give Me 10”</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Board approval workflow, annual “Give Me 10” program needs list for Ag Teachers, and volunteer skill matching. The <code className="text-xs">executive_board</code> role is already reserved in the data model.
            </p>
          </Card>
        </div>
      )}

      {/* TAB: CHAPTER YEAR & END-OF-YEAR ROLLOVER */}
      {tab === 'year' && (() => {
        const distinctGradYears = Array.from(
          new Set(studentRoster.map((s) => String(s.gradYear || '').trim()).filter(Boolean))
        ).sort();
        const selectedGradYr = gradYearToRoll || distinctGradYears[0] || '';
        const graduatingStudents = studentRoster.filter(
          (s) => String(s.gradYear || '').trim() === selectedGradYr
        );
        const currentOfficers = users.filter((u) => u.role === 'officer');
        const duesPaidMembers = studentRoster.filter((s) => Boolean(s.duesPaid));

        const handleGraduateClass = async () => {
          if (!selectedGradYr || graduatingStudents.length === 0) return;
          if (
            !window.confirm(
              `Move ${graduatingStudents.length} student(s) in Class of ${selectedGradYr} to Alumni?\n\n` +
                graduatingStudents.map((s) => `• ${s.name}`).join('\n') +
                '\n\nTheir accounts, SAEs, and history are preserved (nothing is deleted).'
            )
          ) {
            return;
          }
          setRolloverBusy(true);
          try {
            for (const s of graduatingStudents) {
              await updateUser(s.id, { role: 'alumni', officerPositions: [] });
            }
            alert(`Moved ${graduatingStudents.length} Class of ${selectedGradYr} member(s) to Alumni!`);
          } finally {
            setRolloverBusy(false);
          }
        };

        const handleClearOfficers = async () => {
          if (currentOfficers.length === 0) {
            alert('There are no active officers to transition right now.');
            return;
          }
          if (
            !window.confirm(
              `Transition ${currentOfficers.length} outgoing officer(s) back to FFA Member so you can assign the new officer team?\n\n` +
                currentOfficers.map((o) => `• ${o.name} (${getRoleSummary(o)})`).join('\n')
            )
          ) {
            return;
          }
          setRolloverBusy(true);
          try {
            for (const o of currentOfficers) {
              await updateUser(o.id, { role: 'member', officerPositions: [] });
            }
            alert(`Cleared officer seats for ${currentOfficers.length} outgoing officer(s).`);
          } finally {
            setRolloverBusy(false);
          }
        };

        const handleResetDues = async () => {
          if (duesPaidMembers.length === 0) {
            alert('All current members already have annual dues marked unpaid.');
            return;
          }
          if (
            !window.confirm(
              `Reset annual dues status (duesPaid = false) for ${duesPaidMembers.length} member(s) for the new school year?`
            )
          ) {
            return;
          }
          setRolloverBusy(true);
          try {
            for (const m of duesPaidMembers) {
              await updateUser(m.id, { duesPaid: false });
            }
            alert(`Reset annual dues for ${duesPaidMembers.length} member(s).`);
          } finally {
            setRolloverBusy(false);
          }
        };

        return (
          <div className="space-y-5">
            <Card className="space-y-4">
              <div>
                <h2 className="text-base font-bold">Active Chapter School Year &amp; Settings</h2>
                <p className="text-xs text-slate-500">
                  Students automatically open to the active school year on the POA page. Changing the year never deletes past data.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Select
                  label="Active Chapter School Year"
                  value={activeSchoolYear}
                  onChange={(e) => saveChapterSettings({ activeSchoolYear: e.target.value })}
                >
                  {SCHOOL_YEAR_OPTIONS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Officer Applications Target Term"
                  value={officerAppTerm}
                  onChange={(e) => saveChapterSettings({ officerAppTerm: e.target.value })}
                >
                  {SCHOOL_YEAR_OPTIONS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr} Officer Team
                    </option>
                  ))}
                </Select>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400 mb-1.5">
                    Officer Applications Window
                  </label>
                  <Button
                    size="sm"
                    variant={officerAppsOpen ? 'success' : 'secondary'}
                    onClick={() => saveChapterSettings({ officerAppsOpen: !officerAppsOpen })}
                    className="w-full"
                  >
                    {officerAppsOpen ? 'Open (Click to Close)' : 'Closed (Click to Open)'}
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex-1 min-w-[220px]">
                  <Input
                    label="Annual Chapter / POA Theme"
                    value={effectiveTheme}
                    onChange={(e) => {
                      setThemeInitialized(true);
                      setThemeDraft(e.target.value);
                    }}
                    placeholder="Let your learning lead to action."
                  />
                </div>
                <Button
                  size="sm"
                  icon={Save}
                  onClick={async () => {
                    await saveChapterSettings({ poaTheme: effectiveTheme.trim() || 'Let your learning lead to action.' });
                    alert('Chapter theme saved!');
                  }}
                >
                  Save Theme
                </Button>
              </div>
            </Card>

            <Card className="space-y-4 border-amber-200 dark:border-amber-900/70">
              <div>
                <h2 className="text-base font-bold">End-of-Year Rollover Tools (Safe &amp; Non-Destructive)</h2>
                <p className="text-xs text-slate-500">
                  Use these at the end of the school year to graduate seniors, transition outgoing officers, and reset annual dues. Nothing is ever deleted.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Graduate Senior Class */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-ffa-blue dark:text-ffa-gold" />
                      <h3 className="font-bold text-sm">1. Graduate Seniors → Alumni</h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      Moves a graduating class to the <strong>Alumni</strong> role and clears their officer seats while keeping all SAE &amp; test records.
                    </p>
                    {distinctGradYears.length > 0 ? (
                      <Select
                        label="Graduating Class"
                        value={selectedGradYr}
                        onChange={(e) => setGradYearToRoll(e.target.value)}
                      >
                        {distinctGradYears.map((yr) => (
                          <option key={yr} value={yr}>
                            Class of {yr} (
                            {studentRoster.filter((s) => String(s.gradYear || '').trim() === yr).length}{' '}
                            student{studentRoster.filter((s) => String(s.gradYear || '').trim() === yr).length === 1 ? '' : 's'})
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No student graduation years on file yet.</p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={rolloverBusy || graduatingStudents.length === 0}
                    onClick={handleGraduateClass}
                  >
                    Move Class of {selectedGradYr || '—'} to Alumni ({graduatingStudents.length})
                  </Button>
                </div>

                {/* 2. Transition Outgoing Officers */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-ffa-blue dark:text-ffa-gold" />
                      <h3 className="font-bold text-sm">2. Transition Officer Team</h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      Resets all current chapter officers back to <strong>FFA Member</strong> so you can assign the newly elected officer team in Users &amp; Roles.
                    </p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Currently active officers: {currentOfficers.length}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={rolloverBusy || currentOfficers.length === 0}
                    onClick={handleClearOfficers}
                  >
                    Clear Officer Seats ({currentOfficers.length})
                  </Button>
                </div>

                {/* 3. Reset Annual Dues */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-ffa-blue dark:text-ffa-gold" />
                      <h3 className="font-bold text-sm">3. Reset Annual Dues</h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      Marks annual chapter dues as unpaid for all active members at the start of the new school year.
                    </p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Members currently marked paid: {duesPaidMembers.length}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={rolloverBusy || duesPaidMembers.length === 0}
                    onClick={handleResetDues}
                  >
                    Reset Annual Dues ({duesPaidMembers.length})
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        );
      })()}
    </div>
  );
}
