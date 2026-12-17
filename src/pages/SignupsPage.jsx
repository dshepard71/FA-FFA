import { useState } from 'react';
import { ClipboardCheck, Plus, Trash2, Users, CheckCircle2, Printer, Paperclip, ExternalLink, Pencil, Mail, X, ListChecks } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor, isOfficer } from '../data/constants';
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
  FileUploadField,
} from '../components/UI';

const SIGNUP_CATEGORIES = [
  'Trip / Conference',
  'Fundraiser',
  'Volunteer / Shift',
  'Chapter Activity',
  'Interest Survey / Poll',
];

const getCategoryLabels = (category = '') => {
  if (category === 'Interest Survey / Poll') {
    return {
      sectionTitle: 'Survey Response Group',
      addSlotLabel: 'Add Group',
      signUpBtn: 'Complete Survey',
      fullBtn: 'Survey Closed / Full',
      signedUpBtn: 'Submitted (Click to Withdraw)',
      emptyText: 'No responses yet',
      defaultSlotLabel: 'Survey Responses',
      defaultMaxSpots: 99,
    };
  }
  if (category === 'Trip / Conference') {
    return {
      sectionTitle: 'Attendance / Spots',
      addSlotLabel: 'Add Spot Group',
      signUpBtn: 'Sign Up to Attend',
      fullBtn: 'Trip Full',
      signedUpBtn: 'Signed Up (Click to Leave)',
      emptyText: 'No attendees signed up yet',
      defaultSlotLabel: 'Attending / General Sign-Up',
      defaultMaxSpots: 20,
    };
  }
  if (category === 'Chapter Activity') {
    return {
      sectionTitle: 'Sign-Up Options / Spots',
      addSlotLabel: 'Add Option',
      signUpBtn: 'Sign Up',
      fullBtn: 'Activity Full',
      signedUpBtn: 'Signed Up (Click to Leave)',
      emptyText: 'No sign-ups yet',
      defaultSlotLabel: 'Attending / General Sign-Up',
      defaultMaxSpots: 30,
    };
  }
  return {
    sectionTitle: 'Shifts / Roles',
    addSlotLabel: 'Add Shift',
    signUpBtn: 'Sign Up for Shift',
    fullBtn: 'Shift Full',
    signedUpBtn: 'Signed Up (Click to Leave)',
    emptyText: 'No sign-ups yet',
    defaultSlotLabel: 'Volunteer Shift',
    defaultMaxSpots: 10,
  };
};

const parseChoiceOptions = (raw = '') => {
  const str = String(raw || '');
  const parts = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (ch === '(') {
      depth += 1;
      cur += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      cur += ch;
    } else if ((ch === ',' || ch === '\n') && depth === 0) {
      const trimmed = cur.trim();
      if (trimmed) parts.push(trimmed);
      cur = '';
    } else {
      cur += ch;
    }
  }
  const last = cur.trim();
  if (last) parts.push(last);
  return parts;
};

const hasActivityCost = (sheet) => {
  const c = String(sheet?.cost || '').trim().toLowerCase();
  return Boolean(c) && !['0', '$0', '$0.00', 'free', 'none', 'n/a'].includes(c);
};

const formatVolunteerResponses = (questions = [], responses = {}) => {
  if (!Array.isArray(questions) || questions.length === 0 || !responses) return [];
  const parts = [];
  questions.forEach((q) => {
    const val = responses[q.id];
    if (Array.isArray(val) && val.length > 0) {
      parts.push({ label: q.label, value: val.join(', ') });
    } else if (typeof val === 'string' && val.trim()) {
      parts.push({ label: q.label, value: val.trim() });
    }
  });
  return parts;
};

const getQuestionTallies = (sheet) => {
  const questions = Array.isArray(sheet?.customQuestions) ? sheet.customQuestions : [];
  const choiceQs = questions.filter((q) => q.type !== 'text' && Array.isArray(q.options) && q.options.length > 0);
  if (choiceQs.length === 0) return [];
  const allVols = (sheet?.shifts || []).flatMap((sh) => sh.volunteers || []);
  if (allVols.length === 0) return [];

  return choiceQs
    .map((q) => {
      const counts = {};
      q.options.forEach((opt) => {
        counts[opt] = 0;
      });
      allVols.forEach((v) => {
        const val = v.responses?.[q.id];
        if (Array.isArray(val)) {
          val.forEach((choice) => {
            counts[choice] = (counts[choice] || 0) + 1;
          });
        } else if (typeof val === 'string' && val.trim()) {
          counts[val] = (counts[val] || 0) + 1;
        }
      });
      const entries = Object.entries(counts).filter(([, c]) => c > 0);
      return { id: q.id, label: q.label, entries };
    })
    .filter((t) => t.entries.length > 0);
};

export default function SignupsPage() {
  const { profile } = useAuth();
  const { data: sheets, add, update, remove } = useCollection('volunteerSignups');
  const { data: users } = useCollection('users');
  const { data: signedSlips } = useCollection('tripPermissionSlips');

  const uid = profile?.uid || profile?.id;
  const userName = profile?.name || 'Member';
  const advisor = isAdvisor(profile);
  const canManage = advisor || isOfficer(profile);

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingSheetId, setEditingSheetId] = useState(null);
  const [printingSheetId, setPrintingSheetId] = useState(null);
  const [printMode, setPrintMode] = useState('roster'); // 'roster' | 'slips'
  const [questionModalCtx, setQuestionModalCtx] = useState(null); // { sheet, shiftId, isEditing }
  const [modalResponses, setModalResponses] = useState({});
  const [form, setForm] = useState({
    title: '',
    category: 'Trip / Conference',
    date: new Date().toISOString().slice(0, 10),
    location: '',
    cost: '',
    description: '',
    openToParents: false,
    parentNeedNote: '',
    formLinkUrl: '',
    formLinkLabel: '',
    formFile: null,
    customQuestions: [],
    shifts: [
      { id: 'sh_1', label: 'Attending / General Sign-Up', maxSpots: 20, volunteers: [] },
    ],
  });

  const filteredSheets =
    categoryFilter === 'All'
      ? sheets
      : sheets.filter((s) => (s.category || 'Volunteer / Shift') === categoryFilter);

  const resetForm = () => {
    setEditingSheetId(null);
    setForm({
      title: '',
      category: 'Trip / Conference',
      date: new Date().toISOString().slice(0, 10),
      location: '',
      cost: '',
      description: '',
      openToParents: false,
      parentNeedNote: '',
      formLinkUrl: '',
      formLinkLabel: '',
      formFile: null,
      customQuestions: [],
      shifts: [
        { id: `sh_${Date.now()}_1`, label: 'Attending / General Sign-Up', maxSpots: 20, volunteers: [] },
      ],
    });
  };

  const startEditSheet = (sheet) => {
    setEditingSheetId(sheet.id);
    setForm({
      title: sheet.title || '',
      category: sheet.category || 'Trip / Conference',
      date: sheet.date || new Date().toISOString().slice(0, 10),
      location: sheet.location || '',
      cost: sheet.cost || '',
      description: sheet.description || '',
      openToParents: Boolean(sheet.openToParents),
      parentNeedNote: sheet.parentNeedNote || '',
      formLinkUrl: sheet.formLinkUrl || '',
      formLinkLabel: sheet.formLinkLabel || '',
      formFile: sheet.formFile || null,
      customQuestions: Array.isArray(sheet.customQuestions)
        ? sheet.customQuestions.map((q) => ({
            ...q,
            optionsText: Array.isArray(q.options) ? q.options.join(', ') : '',
          }))
        : [],
      shifts:
        Array.isArray(sheet.shifts) && sheet.shifts.length > 0
          ? sheet.shifts
          : [{ id: `sh_${Date.now()}_1`, label: 'Attending / General Sign-Up', maxSpots: 20, volunteers: [] }],
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const cleanedQuestions = (form.customQuestions || [])
      .filter((q) => (q.label || '').trim())
      .map((q) => {
        const opts =
          q.type === 'text'
            ? []
            : parseChoiceOptions(
                q.optionsText ?? (Array.isArray(q.options) ? q.options.join(', ') : '')
              );
        return {
          id: q.id || `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label: q.label.trim(),
          type: q.type || 'checkboxes',
          options: opts,
          required: Boolean(q.required),
        };
      });

    const payload = {
      ...form,
      customQuestions: cleanedQuestions,
    };

    if (editingSheetId) {
      await update(editingSheetId, payload);
    } else {
      await add({
        ...payload,
        createdBy: profile?.role === 'advisor' ? 'Advisor' : userName,
      });
    }
    resetForm();
    setShowForm(false);
  };

  const openQuestionsModal = (sheet, shiftId, isEditing = false, targetUid = uid, targetName = userName) => {
    const sh = (sheet.shifts || []).find((s) => s.id === shiftId);
    const existingVol = (sh?.volunteers || []).find((v) => v.uid === targetUid);
    const rawResp = existingVol?.responses ? { ...existingVol.responses } : {};
    const questions = Array.isArray(sheet.customQuestions) ? sheet.customQuestions : [];
    const cleanedResp = {};
    questions.forEach((q) => {
      const val = rawResp[q.id];
      if (q.type === 'checkboxes' && Array.isArray(val)) {
        const validOpts = new Set(q.options || []);
        cleanedResp[q.id] = val.filter((item) => validOpts.has(item));
      } else if (q.type === 'radio' && typeof val === 'string') {
        const validOpts = new Set(q.options || []);
        cleanedResp[q.id] = validOpts.has(val) ? val : '';
      } else if (val !== undefined) {
        cleanedResp[q.id] = val;
      }
    });
    setModalResponses(cleanedResp);
    setQuestionModalCtx({ sheet, shiftId, isEditing, targetUid, targetName });
  };

  const handleConfirmQuestionSignup = async (e) => {
    e.preventDefault();
    if (!questionModalCtx) return;
    const { sheet, shiftId, isEditing, targetUid = uid, targetName = userName } = questionModalCtx;
    const questions = Array.isArray(sheet.customQuestions) ? sheet.customQuestions : [];
    const cleanedResp = {};
    for (const q of questions) {
      let val = modalResponses[q.id];
      if (q.type === 'checkboxes' && Array.isArray(val)) {
        const validOpts = new Set(q.options || []);
        val = val.filter((item) => validOpts.has(item));
      } else if (q.type === 'radio' && typeof val === 'string') {
        const validOpts = new Set(q.options || []);
        if (!validOpts.has(val)) val = '';
      }
      cleanedResp[q.id] = val;
      if (!q.required) continue;
      const missing =
        q.type === 'checkboxes'
          ? !Array.isArray(val) || val.length === 0
          : !String(val || '').trim();
      if (missing) {
        alert(`Please answer "${q.label}" before confirming your sign-up.`);
        return;
      }
    }

    const nextShifts = (sheet.shifts || []).map((sh) => {
      if (sh.id !== shiftId) return sh;
      const vols = sh.volunteers || [];
      if (isEditing || vols.some((v) => v.uid === targetUid)) {
        return {
          ...sh,
          volunteers: vols.map((v) =>
            v.uid === targetUid ? { ...v, responses: cleanedResp } : v
          ),
        };
      }
      if (vols.length >= (Number(sh.maxSpots) || 99)) return sh;
      return {
        ...sh,
        volunteers: [
          ...vols,
          { uid: targetUid, name: targetName, slip: false, medical: false, paid: false, responses: cleanedResp },
        ],
      };
    });
    await update(sheet.id, { shifts: nextShifts });
    setQuestionModalCtx(null);
    setModalResponses({});
  };

  const toggleShiftSignup = async (sheet, shiftId) => {
    const targetShift = (sheet.shifts || []).find((sh) => sh.id === shiftId);
    const alreadyIn = (targetShift?.volunteers || []).some((v) => v.uid === uid);
    const hasQuestions = Array.isArray(sheet.customQuestions) && sheet.customQuestions.length > 0;

    if (!alreadyIn && hasQuestions) {
      openQuestionsModal(sheet, shiftId, false);
      return;
    }

    const nextShifts = (sheet.shifts || []).map((sh) => {
      if (sh.id !== shiftId) return sh;
      const vols = sh.volunteers || [];
      if (alreadyIn) {
        return { ...sh, volunteers: vols.filter((v) => v.uid !== uid) };
      }
      if (vols.length >= (Number(sh.maxSpots) || 99)) {
        return sh;
      }
      return {
        ...sh,
        volunteers: [...vols, { uid, name: userName, slip: false, medical: false, paid: false }],
      };
    });
    await update(sheet.id, { shifts: nextShifts });
  };

  const toggleTripCheck = async (sheet, shiftId, volUid, field) => {
    const nextShifts = (sheet.shifts || []).map((sh) => {
      if (sh.id !== shiftId) return sh;
      return {
        ...sh,
        volunteers: (sh.volunteers || []).map((v) =>
          v.uid === volUid ? { ...v, [field]: !v[field] } : v
        ),
      };
    });
    await update(sheet.id, { shifts: nextShifts });
  };

  const removeVolunteerFromShift = async (sheet, shiftId, targetUid, targetName) => {
    if (!window.confirm(`Remove ${targetName} from "${sheet.title}"?`)) return;
    const nextShifts = (sheet.shifts || []).map((sh) => {
      if (sh.id !== shiftId) return sh;
      return {
        ...sh,
        volunteers: (sh.volunteers || []).filter((v) => v.uid !== targetUid),
      };
    });
    await update(sheet.id, { shifts: nextShifts });
  };

  const handlePrintSheet = (sheetId, mode = 'roster') => {
    setPrintingSheetId(sheetId);
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const handleEmailNurse = (sheet) => {
    const attendees = [];
    const seen = new Set();
    (sheet.shifts || []).forEach((sh) => {
      (sh.volunteers || []).forEach((v) => {
        if (seen.has(v.uid)) return;
        seen.add(v.uid);
        const liveUser = users.find((u) => (u.uid || u.id) === v.uid);
        const name = liveUser?.name || v.name;
        const grad = liveUser?.gradYear ? ` (Class of ${liveUser.gradYear})` : '';
        attendees.push(`${attendees.length + 1}. ${name}${grad}`);
      });
    });
    const subject = `FFA Field Trip Roster: ${sheet.title} (${formatDate(sheet.date)})`;
    const body = [
      'Hi Sarah,',
      '',
      'Here is the attending student list for our upcoming Fryeburg Academy FFA field trip for medical clearance / trip packet prep:',
      '',
      `Event: ${sheet.title}`,
      `Date: ${formatDate(sheet.date)}`,
      sheet.location ? `Location: ${sheet.location}` : '',
      '',
      `Attending Students (${attendees.length}):`,
      ...(attendees.length > 0 ? attendees : ['(No students signed up yet)']),
      '',
      'Thank you!',
      'Fryeburg Academy FFA Advisor',
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      'nurse@fryeburgacademy.org'
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      <div className="no-print space-y-6">
        <PageHeader
          badge={<Badge tone="green">Trips, Conferences, Fundraisers & Shifts</Badge>}
          title="Activity & Volunteer Sign-Ups"
          subtitle="Sign up for Leadership Conferences (like Orono), Field Trips, Fundraisers, and Volunteer Booth Shifts all in one place."
          actions={
            canManage && (
              <Button
                icon={Plus}
                onClick={() => {
                  resetForm();
                  setShowForm((s) => !s);
                }}
              >
                {showForm ? 'Close Form' : 'New Sign-Up Sheet'}
              </Button>
            )
          }
        />

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2">
          {['All', ...SIGNUP_CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${categoryFilter === cat
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {showForm && canManage && (
          <Card>
            <h2 className="text-base font-bold mb-4">
              {editingSheetId ? 'Edit Sign-Up Sheet & Attached Forms' : 'Create Fundraiser / Volunteer Sign-Up'}
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <Input
                  label="Event / Activity Name"
                  placeholder="e.g., Orono Leadership Conference / Tractor Supply Bake Sale"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
                <Select
                  label="Category"
                  value={form.category}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    const labels = getCategoryLabels(nextCat);
                    setForm((prev) => {
                      const nextShifts =
                        !editingSheetId &&
                        prev.shifts.length === 1 &&
                        (prev.shifts[0].volunteers || []).length === 0
                          ? [
                              {
                                ...prev.shifts[0],
                                label: labels.defaultSlotLabel,
                                maxSpots: labels.defaultMaxSpots,
                              },
                            ]
                          : prev.shifts;
                      return {
                        ...prev,
                        category: nextCat,
                        date: nextCat === 'Interest Survey / Poll' ? '' : prev.date || new Date().toISOString().slice(0, 10),
                        shifts: nextShifts,
                      };
                    });
                  }}
                >
                  {SIGNUP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <Input
                  label={form.category === 'Interest Survey / Poll' ? 'Due Date (Optional)' : 'Date'}
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required={form.category !== 'Interest Survey / Poll'}
                />
                <Input
                  label="Location"
                  placeholder="Orono, ME / Tractor Supply / Fairgrounds"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div className="md:col-span-3">
                  <Textarea
                    label="Event Details"
                    rows={2}
                    placeholder="What to wear, where to meet, what volunteers will help with..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                      Cost (Optional)
                    </span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, cost: form.cost === 'TBD' ? '' : 'TBD' })}
                      className={`text-[11px] font-bold px-2 py-0.5 rounded border cursor-pointer ${
                        form.cost === 'TBD'
                          ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
                          : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 hover:border-ffa-blue'
                      }`}
                    >
                      {form.cost === 'TBD' ? 'TBD ✓' : 'Mark TBD'}
                    </button>
                  </div>
                  <Input
                    placeholder="e.g., $25, TBD, or leave blank"
                    value={form.cost}
                    onChange={(e) => setForm({ ...form, cost: e.target.value })}
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-3">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-ffa-blue dark:text-ffa-gold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.openToParents)}
                    onChange={(e) => setForm({ ...form, openToParents: e.target.checked })}
                    className="accent-ffa-blue w-4 h-4"
                  />
                  Show on Parent Hub (Needs Parent Volunteers / Chaperones)
                </label>
                {form.openToParents && (
                  <Input
                    label="What do we need parents/volunteers for?"
                    placeholder="e.g., Need 2 parent drivers/chaperones, or help serving dinner at Banquet"
                    value={form.parentNeedNote}
                    onChange={(e) => setForm({ ...form, parentNeedNote: e.target.value })}
                  />
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Attach Blank Permission Slip / Trip Packet (Optional — Students &amp; Parents can download &amp; print)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    label="Form / Packet Label"
                    placeholder="e.g., Orono Conference Permission Slip (PDF)"
                    value={form.formLinkLabel}
                    onChange={(e) => setForm({ ...form, formLinkLabel: e.target.value })}
                  />
                  <Input
                    label="Google Doc / PDF Link (Optional)"
                    type="url"
                    placeholder="https://docs.google.com/..."
                    value={form.formLinkUrl}
                    onChange={(e) => setForm({ ...form, formLinkUrl: e.target.value })}
                  />
                </div>
                <FileUploadField
                  label="Or Upload Blank PDF / Doc to Google Drive"
                  folder="Trip Forms"
                  value={form.formFile}
                  onChange={(file) => setForm({ ...form, formFile: file })}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    {getCategoryLabels(form.category).sectionTitle}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Plus}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        shifts: [
                          ...prev.shifts,
                          { id: `sh_${Date.now()}`, label: '', maxSpots: 10, volunteers: [] },
                        ],
                      }))
                    }
                  >
                    {getCategoryLabels(form.category).addSlotLabel}
                  </Button>
                </div>
                {form.shifts.map((sh, idx) => (
                  <div key={sh.id} className="flex gap-2 items-center">
                    <Input
                      placeholder="Shift name & time (e.g., 9:00 AM – 12:00 PM Wreath Assembly)"
                      value={sh.label}
                      onChange={(e) => {
                        const next = [...form.shifts];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setForm({ ...form, shifts: next });
                      }}
                      required
                    />
                    <Input
                      type="number"
                      min="1"
                      className="w-24"
                      value={sh.maxSpots}
                      onChange={(e) => {
                        const next = [...form.shifts];
                        next[idx] = { ...next[idx], maxSpots: Number(e.target.value) || 1 };
                        setForm({ ...form, shifts: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          shifts: form.shifts.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Optional Custom Sign-Up Questions (Checkboxes, Single Choice, or Short Answer) */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <ListChecks className="w-4 h-4 text-ffa-blue dark:text-ffa-gold" />
                      Custom Sign-Up Questions (Optional)
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Add checkboxes (e.g., Self-Owned, Steer, Heifer), single-choice, or short-answer fields students answer when signing up.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Plus}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        customQuestions: [
                          ...(prev.customQuestions || []),
                          {
                            id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                            label: '',
                            type: 'checkboxes',
                            optionsText: '',
                            required: false,
                          },
                        ],
                      }))
                    }
                  >
                    Add Question
                  </Button>
                </div>

                {(form.customQuestions || []).map((q, qIdx) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                      <div className="md:col-span-6">
                        <Input
                          label={`Question ${qIdx + 1}`}
                          placeholder="e.g., Livestock Show Options or T-Shirt Size"
                          value={q.label}
                          onChange={(e) => {
                            const next = [...form.customQuestions];
                            next[qIdx] = { ...next[qIdx], label: e.target.value };
                            setForm({ ...form, customQuestions: next });
                          }}
                        />
                      </div>
                      <div className="md:col-span-4">
                        <Select
                          label="Answer Type"
                          value={q.type || 'checkboxes'}
                          onChange={(e) => {
                            const next = [...form.customQuestions];
                            next[qIdx] = { ...next[qIdx], type: e.target.value };
                            setForm({ ...form, customQuestions: next });
                          }}
                        >
                          <option value="checkboxes">Checkboxes (Pick Multiple)</option>
                          <option value="radio">Single Choice (Pick One)</option>
                          <option value="text">Short Answer (Text)</option>
                        </Select>
                      </div>
                      <div className="md:col-span-2 flex items-center justify-between gap-2 pb-1">
                        <label className="inline-flex items-center gap-1 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(q.required)}
                            onChange={(e) => {
                              const next = [...form.customQuestions];
                              next[qIdx] = { ...next[qIdx], required: e.target.checked };
                              setForm({ ...form, customQuestions: next });
                            }}
                            className="accent-ffa-blue"
                          />
                          Required
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              customQuestions: form.customQuestions.filter((_, i) => i !== qIdx),
                            })
                          }
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Remove question"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {q.type !== 'text' && (
                      <Input
                        label="Choices (separate with commas)"
                        placeholder="e.g., Self-Owned, Steer, Heifer, Showmanship"
                        value={q.optionsText ?? (Array.isArray(q.options) ? q.options.join(', ') : '')}
                        onChange={(e) => {
                          const next = [...form.customQuestions];
                          next[qIdx] = { ...next[qIdx], optionsText: e.target.value };
                          setForm({ ...form, customQuestions: next });
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingSheetId ? 'Save Changes' : 'Publish Sign-Up Sheet'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {filteredSheets.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No active sign-up sheets in this category yet"
            description="Advisors and Officers can create sign-up sheets here for Leadership Conferences, field trips, fundraisers, and volunteer shifts."
          />
        ) : (
          <div className="space-y-6">
            {filteredSheets.map((sheet) => (
              <Card key={sheet.id} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge tone="blue">{sheet.category || 'Volunteer / Shift'}</Badge>
                      {hasActivityCost(sheet) && (
                        <Badge tone={String(sheet.cost).trim().toUpperCase() === 'TBD' ? 'amber' : 'green'}>
                          Cost: {sheet.cost}
                        </Badge>
                      )}
                      {sheet.openToParents && (
                        <Badge tone="gold">Open to Parent Volunteers</Badge>
                      )}
                    </div>
                    <h3 className="text-xl font-bold">{sheet.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDate(sheet.date)}
                      {sheet.location ? ` · ${sheet.location}` : ''}
                    </p>
                    {sheet.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                        {sheet.description}
                      </p>
                    )}
                    {sheet.openToParents && sheet.parentNeedNote && (
                      <p className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold mt-1.5">
                        Parent Need: {sheet.parentNeedNote}
                      </p>
                    )}
                    {(sheet.formFile?.url || sheet.formLinkUrl) && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {sheet.formFile?.url && (
                          <a
                            href={sheet.formFile.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            {sheet.formLinkLabel || sheet.formFile.name || 'Download Blank Trip Form'}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {sheet.formLinkUrl && (
                          <a
                            href={sheet.formLinkUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            {sheet.formLinkLabel || 'Open Blank Permission Slip / Packet'}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                  {canManage && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditSheet(sheet)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-ffa-blue cursor-pointer"
                        title="Edit event details, parent needs, or attached forms"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit / Forms
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintSheet(sheet.id, 'roster')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-ffa-blue cursor-pointer"
                        title="Print Attending Sheet for clipboard"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print Sheet
                      </button>
                      {advisor && sheet.category === 'Trip / Conference' && (
                        <button
                          type="button"
                          onClick={() => handleEmailNurse(sheet)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-ffa-blue dark:text-ffa-gold hover:brightness-95 cursor-pointer"
                          title="Open pre-filled email to nurse@fryeburgacademy.org with attending roster"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          Email Nurse
                        </button>
                      )}
                      {advisor &&
                        sheet.category === 'Trip / Conference' &&
                        signedSlips.filter((sl) => sl.tripId === sheet.id).length > 0 && (
                          <button
                            type="button"
                            onClick={() => handlePrintSheet(sheet.id, 'slips')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:brightness-95 cursor-pointer"
                            title="Print compact signed permission slips & emergency contacts"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Print Signed Slips (
                            {signedSlips.filter((sl) => sl.tripId === sheet.id).length})
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() =>
                          update(sheet.id, { openToParents: !sheet.openToParents })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${sheet.openToParents
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700'
                          : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 hover:border-ffa-blue'
                          }`}
                        title="Toggle visibility on the Parent Hub"
                      >
                        {sheet.openToParents ? 'On Parent Hub ✓' : '+ Show on Parent Hub'}
                      </button>
                      <button
                        onClick={() => remove(sheet.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete sign-up sheet"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Tallies summary for custom checkbox/radio questions */}
                {(() => {
                  const tallies = getQuestionTallies(sheet);
                  if (tallies.length === 0) return null;
                  return (
                    <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-ffa-blue dark:text-ffa-gold flex items-center gap-1.5">
                        <ListChecks className="w-3.5 h-3.5" />
                        Sign-Up Selections Summary
                      </p>
                      <div className="space-y-1">
                        {tallies.map((t) => (
                          <div key={t.id} className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                              {t.label}:
                            </span>
                            {t.entries.map(([opt, count]) => (
                              <Badge key={opt} tone="blue">
                                {opt}: {count}
                              </Badge>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(sheet.shifts || []).map((sh) => {
                    const vols = sh.volunteers || [];
                    const isSignedUp = vols.some((v) => v.uid === uid);
                    const isFull = vols.length >= (Number(sh.maxSpots) || 99);
                    const hasCustomQs =
                      Array.isArray(sheet.customQuestions) && sheet.customQuestions.length > 0;
                    const catLabels = getCategoryLabels(sheet.category);

                    return (
                      <div
                        key={sh.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-sm">{sh.label}</span>
                            <Badge tone={isFull ? 'slate' : 'blue'}>
                              <Users className="w-3 h-3 mr-1" /> {vols.length}/{sh.maxSpots}
                            </Badge>
                          </div>
                          <div className="space-y-1.5">
                            {vols.length === 0 ? (
                              <span className="text-xs text-slate-400">{catLabels.emptyText}</span>
                            ) : isAdvisor(profile) &&
                              (sheet.category === 'Trip / Conference' || hasActivityCost(sheet)) ? (
                              vols.map((v) => {
                                const liveUser = users.find((u) => (u.uid || u.id) === v.uid);
                                const respParts = formatVolunteerResponses(
                                  sheet.customQuestions,
                                  v.responses
                                );
                                const checkFields = [
                                  ...(sheet.category === 'Trip / Conference'
                                    ? [
                                        { key: 'slip', label: 'Permission Slip' },
                                        { key: 'medical', label: 'Medical' },
                                      ]
                                    : []),
                                  ...(hasActivityCost(sheet) ? [{ key: 'paid', label: 'Paid' }] : []),
                                ];
                                return (
                                  <div
                                    key={v.uid}
                                    className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs space-y-1"
                                  >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-semibold">{liveUser?.name || v.name}</span>
                                        <div className="flex flex-wrap items-center gap-2">
                                          {checkFields.map((f) => (
                                            <label
                                              key={f.key}
                                              className="inline-flex items-center gap-1 cursor-pointer"
                                            >
                                              <input
                                                type="checkbox"
                                                checked={Boolean(v[f.key])}
                                                onChange={() =>
                                                  toggleTripCheck(sheet, sh.id, v.uid, f.key)
                                                }
                                                className="accent-ffa-blue dark:accent-ffa-gold"
                                              />
                                              <span>{f.label}</span>
                                            </label>
                                          ))}
                                          {hasCustomQs && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openQuestionsModal(
                                                  sheet,
                                                  sh.id,
                                                  true,
                                                  v.uid,
                                                  liveUser?.name || v.name
                                                )
                                              }
                                              className="p-1 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                                              title={`Edit ${liveUser?.name || v.name}'s answers`}
                                            >
                                              <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() =>
                                              removeVolunteerFromShift(
                                                sheet,
                                                sh.id,
                                                v.uid,
                                                liveUser?.name || v.name
                                              )
                                            }
                                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                            title={`Remove ${liveUser?.name || v.name}`}
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    {respParts.length > 0 && (
                                      <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5 border-t border-slate-100 dark:border-slate-800">
                                        {respParts.map((rp) => (
                                          <span key={rp.label}>
                                            <strong>{rp.label}:</strong> {rp.value}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })
                            ) : hasCustomQs ? (
                              <div className="space-y-1.5">
                                {vols.map((v) => {
                                  const liveUser = users.find((u) => (u.uid || u.id) === v.uid);
                                  const respParts = formatVolunteerResponses(
                                    sheet.customQuestions,
                                    v.responses
                                  );
                                  return (
                                    <div
                                      key={v.uid}
                                      className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs space-y-0.5"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                                          {liveUser?.name || v.name}
                                        </span>
                                        {advisor && (
                                          <div className="flex items-center gap-0.5">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openQuestionsModal(
                                                  sheet,
                                                  sh.id,
                                                  true,
                                                  v.uid,
                                                  liveUser?.name || v.name
                                                )
                                              }
                                              className="p-1 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                                              title={`Edit ${liveUser?.name || v.name}'s answers`}
                                            >
                                              <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                removeVolunteerFromShift(
                                                  sheet,
                                                  sh.id,
                                                  v.uid,
                                                  liveUser?.name || v.name
                                                )
                                              }
                                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                              title={`Remove ${liveUser?.name || v.name}`}
                                            >
                                              <X className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                      {respParts.length > 0 && (
                                        <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-0.5">
                                          {respParts.map((rp) => (
                                            <span key={rp.label}>
                                              <strong>{rp.label}:</strong> {rp.value}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {vols.map((v) => {
                                  const liveUser = users.find((u) => (u.uid || u.id) === v.uid);
                                  return (
                                    <Badge key={v.uid} tone="green" className="inline-flex items-center gap-1">
                                      <span>{liveUser?.name || v.name}</span>
                                      {advisor && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            removeVolunteerFromShift(
                                              sheet,
                                              sh.id,
                                              v.uid,
                                              liveUser?.name || v.name
                                            )
                                          }
                                          className="hover:text-red-600 cursor-pointer"
                                          title={`Remove ${liveUser?.name || v.name}`}
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      )}
                                    </Badge>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isSignedUp ? (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                icon={CheckCircle2}
                                onClick={() => toggleShiftSignup(sheet, sh.id)}
                              >
                                {catLabels.signedUpBtn}
                              </Button>
                              {hasCustomQs && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  icon={Pencil}
                                  onClick={() => openQuestionsModal(sheet, sh.id, true)}
                                >
                                  Edit My Answers
                                </Button>
                              )}
                            </>
                          ) : (
                            <Button
                              size="sm"
                              disabled={isFull}
                              onClick={() => toggleShiftSignup(sheet, sh.id)}
                            >
                              {isFull ? catLabels.fullBtn : catLabels.signUpBtn}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Print-Only Clipboard Attending Sheet OR Compact Signed Permission Slips */}
      {(() => {
        const sheetToPrint =
          sheets.find((s) => s.id === printingSheetId) || filteredSheets[0];
        if (!sheetToPrint) return null;

        if (printMode === 'slips') {
          const tripSlips = signedSlips
            .filter((sl) => sl.tripId === sheetToPrint.id)
            .sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));
          return (
            <div className="hidden print:block text-black bg-white p-4 space-y-4">
              <div className="border-b-2 border-black pb-2 flex items-end justify-between">
                <div>
                  <h1 className="text-lg font-black uppercase tracking-tight">
                    Fryeburg Academy FFA — Signed Field Trip Consent &amp; Emergency Contacts
                  </h1>
                  <p className="text-sm font-bold mt-0.5">{sheetToPrint.title}</p>
                </div>
                <div className="text-right text-xs">
                  <p>
                    <strong>Trip Date:</strong> {formatDate(sheetToPrint.date)}
                  </p>
                  {sheetToPrint.location && (
                    <p>
                      <strong>Location:</strong> {sheetToPrint.location}
                    </p>
                  )}
                  <p>
                    <strong>Advisor:</strong> Advisor
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {tripSlips.map((sl) => (
                  <div
                    key={sl.id}
                    className="border border-black rounded p-3 break-inside-avoid space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between border-b border-slate-300 pb-1">
                      <span className="font-bold text-sm">{sl.studentName}</span>
                      <span className="text-[11px] text-slate-600">
                        {sheetToPrint.title} · Signed {formatDate(sl.signedDate)}
                      </span>
                    </div>
                    <table className="w-full border-collapse text-xs">
                      <tbody>
                        <tr>
                          <td className="py-1 pr-3 font-semibold w-1/3">Name of Parent/Guardian:</td>
                          <td className="py-1">{sl.parentName}</td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-3 font-semibold">Digital Signature:</td>
                          <td className="py-1">
                            <span className="italic font-serif text-base font-bold mr-2">
                              {sl.signature}
                            </span>
                            <span className="text-[10px] text-slate-600">
                              (Verified Parent Account · {formatDate(sl.signedDate)})
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-3 font-semibold">Parental Contact Number:</td>
                          <td className="py-1">
                            {sl.parentPhone}
                            {sl.altParentPhone ? `  |  Alt: ${sl.altParentPhone}` : ''}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-3 font-semibold">Emergency Contact:</td>
                          <td className="py-1">
                            {sl.emergencyName} ({sl.emergencyRelation}) — {sl.emergencyPhone}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        const isTrip = sheetToPrint.category === 'Trip / Conference';
        const showPaidCol = hasActivityCost(sheetToPrint);
        const hasCustomQsPrint =
          Array.isArray(sheetToPrint.customQuestions) && sheetToPrint.customQuestions.length > 0;
        const printTallies = getQuestionTallies(sheetToPrint);
        const rows = (sheetToPrint.shifts || []).flatMap((sh) =>
          (sh.volunteers || []).map((v) => {
            const liveUser = users.find((u) => (u.uid || u.id) === v.uid);
            const respSummary = formatVolunteerResponses(
              sheetToPrint.customQuestions,
              v.responses
            )
              .map((rp) => `${rp.label}: ${rp.value}`)
              .join(' | ');
            return {
              shiftLabel: sh.label,
              name: liveUser?.name || v.name,
              gradYear: liveUser?.gradYear || '',
              emergencyContact:
                liveUser?.parentPhone || liveUser?.emergencyPhone || liveUser?.parentName || '',
              respSummary,
              slip: Boolean(v.slip),
              medical: Boolean(v.medical),
              paid: Boolean(v.paid),
            };
          })
        );
        return (
          <div className="hidden print:block text-black bg-white p-4 space-y-4">
            <div className="border-b-2 border-black pb-2 flex items-end justify-between">
              <div>
                <h1 className="text-xl font-black uppercase tracking-tight">
                  Fryeburg Academy FFA — Event Attending Sheet
                </h1>
                <p className="text-sm font-bold mt-0.5">{sheetToPrint.title}</p>
              </div>
              <div className="text-right text-xs">
                <p>
                  <strong>Date:</strong> {formatDate(sheetToPrint.date)}
                </p>
                {sheetToPrint.location && (
                  <p>
                    <strong>Location:</strong> {sheetToPrint.location}
                  </p>
                )}
                {showPaidCol && (
                  <p>
                    <strong>Cost:</strong> {sheetToPrint.cost}
                  </p>
                )}
                <p>
                  <strong>Advisor:</strong> Advisor
                </p>
              </div>
            </div>

            {sheetToPrint.description && (
              <p className="text-xs text-slate-700">{sheetToPrint.description}</p>
            )}

            {printTallies.length > 0 && (
              <div className="p-2 border border-black rounded text-xs space-y-0.5">
                <strong>Selections Summary:</strong>
                {printTallies.map((t) => (
                  <p key={t.id}>
                    <strong>{t.label}:</strong>{' '}
                    {t.entries.map(([opt, cnt]) => `${opt} (${cnt})`).join(' · ')}
                  </p>
                ))}
              </div>
            )}

            <table className="w-full text-xs border-collapse border border-black">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black p-1.5 text-left w-8">#</th>
                  <th className="border border-black p-1.5 text-left">Name</th>
                  <th className="border border-black p-1.5 text-left">Shift / Role</th>
                  {hasCustomQsPrint && (
                    <th className="border border-black p-1.5 text-left">Selections / Answers</th>
                  )}
                  <th className="border border-black p-1.5 text-left">Parent / Emergency Contact</th>
                  {isTrip && (
                    <>
                      <th className="border border-black p-1.5 text-center w-16">Perm. Slip</th>
                      <th className="border border-black p-1.5 text-center w-16">Medical</th>
                    </>
                  )}
                  {showPaidCol && (
                    <th className="border border-black p-1.5 text-center w-14">Paid</th>
                  )}
                  <th className="border border-black p-1.5 text-center w-16">Check-In</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={
                        5 + (isTrip ? 2 : 0) + (showPaidCol ? 1 : 0) + (hasCustomQsPrint ? 1 : 0)
                      }
                      className="border border-black p-4 text-center italic"
                    >
                      No sign-ups recorded yet.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, i) => (
                    <tr key={`${r.name}-${i}`}>
                      <td className="border border-black p-1.5">{i + 1}</td>
                      <td className="border border-black p-1.5 font-semibold">
                        {r.name} {r.gradYear ? `(${r.gradYear})` : ''}
                      </td>
                      <td className="border border-black p-1.5">{r.shiftLabel}</td>
                      {hasCustomQsPrint && (
                        <td className="border border-black p-1.5">{r.respSummary || '—'}</td>
                      )}
                      <td className="border border-black p-1.5">{r.emergencyContact}</td>
                      {isTrip && (
                        <>
                          <td className="border border-black p-1.5 text-center">
                            {r.slip ? '✓' : '☐'}
                          </td>
                          <td className="border border-black p-1.5 text-center">
                            {r.medical ? '✓' : '☐'}
                          </td>
                        </>
                      )}
                      {showPaidCol && (
                        <td className="border border-black p-1.5 text-center">
                          {r.paid ? '✓' : '☐'}
                        </td>
                      )}
                      <td className="border border-black p-1.5 text-center">☐</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <p className="text-[11px] text-slate-600 pt-2">
              Total Attending: {rows.length} · Printed {formatDate(new Date().toISOString().slice(0, 10))}
            </p>
          </div>
        );
      })()}

      {/* Student Sign-Up Custom Questions Modal */}
      {questionModalCtx && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto no-print"
          onClick={() => setQuestionModalCtx(null)}
        >
          <div
            className="max-w-lg w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-ffa-blue text-white flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-ffa-gold font-bold">
                  {questionModalCtx.isEditing
                    ? `Update Sign-Up Details${questionModalCtx.targetUid && questionModalCtx.targetUid !== uid ? ` — ${questionModalCtx.targetName}` : ''}`
                    : 'Complete Sign-Up'}
                </p>
                <h3 className="font-bold text-base leading-tight">
                  {questionModalCtx.sheet.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuestionModalCtx(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmQuestionSignup} className="p-5 space-y-4">
              {(questionModalCtx.sheet.customQuestions || []).map((q) => (
                <div key={q.id} className="space-y-2">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                    {q.label}
                    {q.required && <span className="text-red-500 ml-1">*</span>}
                  </label>

                  {q.type === 'text' ? (
                    <Input
                      placeholder="Type your answer..."
                      value={modalResponses[q.id] || ''}
                      onChange={(e) =>
                        setModalResponses((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      required={Boolean(q.required)}
                    />
                  ) : q.type === 'radio' ? (
                    <div className="space-y-1.5">
                      {(q.options || []).map((opt) => {
                        const checked = modalResponses[q.id] === opt;
                        return (
                          <label
                            key={opt}
                            className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                              checked
                                ? 'border-ffa-blue bg-blue-50/70 dark:border-ffa-gold dark:bg-blue-950/40 font-semibold'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`modal_q_${q.id}`}
                              checked={checked}
                              onChange={() =>
                                setModalResponses((prev) => ({ ...prev, [q.id]: opt }))
                              }
                              className="accent-ffa-blue w-4 h-4"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(q.options || []).map((opt) => {
                        const selectedList = Array.isArray(modalResponses[q.id])
                          ? modalResponses[q.id]
                          : [];
                        const checked = selectedList.includes(opt);
                        return (
                          <label
                            key={opt}
                            className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                              checked
                                ? 'border-ffa-blue bg-blue-50/70 dark:border-ffa-gold dark:bg-blue-950/40 font-semibold'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const next = checked
                                  ? selectedList.filter((item) => item !== opt)
                                  : [...selectedList, opt];
                                setModalResponses((prev) => ({ ...prev, [q.id]: next }));
                              }}
                              className="accent-ffa-blue w-4 h-4"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setQuestionModalCtx(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" icon={CheckCircle2}>
                  {questionModalCtx.isEditing ? 'Save Answers' : 'Confirm Sign-Up'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
