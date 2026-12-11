import { useState } from 'react';
import { BookOpen, Plus, Printer, Trash2, CheckSquare, FileText, Paperclip, Edit3 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../services/dataStore';
import { hasOfficerPosition, hasAnyOfficerPosition } from '../../data/constants';
import { formatDate } from '../../utils/format';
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

const BLANK_AGENDA = {
  title: '',
  date: new Date().toISOString().slice(0, 10),
  time: '15:15',
  place: 'Ag Room',
  meetingType: 'Regular Chapter Meeting',
  officerConducting: '',
  attendance: '',
  approvalOfMinutes: 'Reading and approval of minutes from the previous meeting.',
  officerReports: 'Treasurer’s Report, Secretary’s Report, Reporter & Sentinel updates.',
  specialFeatures: '',
  unfinishedBusiness: '',
  committeeReports: '',
  newBusiness: '',
  timeAdjourned: '',
  submittedBy: '',
};

export default function SecretaryDesk() {
  const { profile } = useAuth();
  const { data: agendas, add: addAgenda, update: updateAgenda, remove: removeAgenda } =
    useCollection('agendas');
  const { data: minutes, add: addMinutes, update: updateMinutes, remove: removeMinutes } =
    useCollection('minutes');
  const { data: attendance, add: addAttendance, update: updateAttendance, remove: removeAttendance } =
    useCollection('attendance');
  const { data: poaActivities } = useCollection('poaActivities');
  const { data: calendarEvents } = useCollection('calendarEvents');
  const {
    data: secretaryReports,
    add: addSecretaryReport,
    update: updateSecretaryReport,
    remove: removeSecretaryReport,
  } = useCollection('secretaryReports');
  const {
    data: meetingPlans,
    add: addMeetingPlan,
    update: updateMeetingPlan,
    remove: removeMeetingPlan,
  } = useCollection('meetingActivityPlans');
  const { data: users } = useCollection('users');

  const canEditAgendas = hasAnyOfficerPosition(profile, ['secretary', 'president', 'vice_president']);
  const canEditSecretaryRecords = hasOfficerPosition(profile, 'secretary');

  const [tab, setTab] = useState('agendas'); // 'agendas' | 'minutes' | 'attendance'

  // Agenda Builder state (matches Fryeburg Academy Sample Meeting Agenda format)
  const [buildingAgenda, setBuildingAgenda] = useState(false);
  const [editingAgendaId, setEditingAgendaId] = useState(null);
  const [selectedAgendaId, setSelectedAgendaId] = useState(null);
  const [agendaForm, setAgendaForm] = useState({
    ...BLANK_AGENDA,
    submittedBy: profile?.role === 'advisor' ? 'Advisor' : profile?.name || '',
  });

  // Minutes state
  const [showMinutesForm, setShowMinutesForm] = useState(false);
  const [minutesForm, setMinutesForm] = useState({
    meetingTitle: '',
    date: new Date().toISOString().slice(0, 10),
    attendeeCount: '',
    quorumMet: true,
    summary: '',
    motions: '',
  });

  // Attendance state
  const [showAttendanceForm, setShowAttendanceForm] = useState(false);
  const [editingAttendanceId, setEditingAttendanceId] = useState(null);
  const [attForm, setAttForm] = useState({
    linkedEventKey: '',
    eventName: '',
    date: new Date().toISOString().slice(0, 10),
    presentMembers: [],
    notes: '',
  });

  // Unified list of Meetings, POA Activities, and Calendar Events (past & upcoming) for syncing
  const linkableEvents = [
    ...agendas.map((a) => ({
      key: `agenda:${a.id}`,
      source: 'Meeting Agenda',
      name: a.title,
      date: a.date || '',
    })),
    ...poaActivities.map((p) => ({
      key: `poa:${p.id}`,
      source: 'POA Activity',
      name: p.title,
      date: p.targetDate || '',
    })),
    ...calendarEvents.map((c) => ({
      key: `cal:${c.id}`,
      source: 'Calendar Event',
      name: c.title,
      date: c.date || '',
    })),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const avgAttendance =
    attendance.length > 0
      ? Math.round(
          attendance.reduce((sum, a) => sum + (a.presentMembers?.length || 0), 0) /
            attendance.length
        )
      : 0;

  const findSyncedAttendanceCount = (agenda) => {
    const match = attendance.find(
      (rec) =>
        rec.linkedEventKey === `agenda:${agenda.id}` ||
        (rec.date === agenda.date &&
          (rec.eventName || '').toLowerCase() === (agenda.title || '').toLowerCase())
    );
    return match ? (match.presentMembers || []).length : null;
  };

  // Secretary's Report state
  const [showReportForm, setShowReportForm] = useState(false);
  const [editingReportId, setEditingReportId] = useState(null);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [reportForm, setReportForm] = useState({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    activeMembers: '',
    duesPaidCount: '',
    minutesStatus: 'Minutes from the previous chapter meeting are recorded and ready for approval.',
    correspondence: '',
    committeeReportsFiled: '',
    activityUpdates: '',
    attachment: null,
  });

  const activeReport =
    secretaryReports.find((r) => r.id === selectedReportId) || secretaryReports[0];

  // Monthly Meeting Activity Planner (Handbook p. 30 — 3-2-1 Week Plan)
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planForm, setPlanForm] = useState({
    meetingDate: new Date().toISOString().slice(0, 10),
    officersInCharge: '',
    theme: '',
    themeDescription: '',
    icebreaker: '',
    mainActivity: '',
    itemsToPurchase: '',
    snacksNeeded: '',
    copiesNeeded: '',
  });

  const handleSaveMeetingPlan = async (e) => {
    e.preventDefault();
    if (!planForm.theme.trim()) return;
    await addMeetingPlan({
      ...planForm,
      checklist: {
        theme: true,
        icebreaker: Boolean(planForm.icebreaker.trim()),
        mainActivity: Boolean(planForm.mainActivity.trim()),
        purchaseList: Boolean(planForm.itemsToPurchase.trim()),
        announcement: false,
        copiesShared: false,
        snackPlanned: Boolean(planForm.snacksNeeded.trim()),
      },
    });
    setPlanForm({
      meetingDate: new Date().toISOString().slice(0, 10),
      officersInCharge: '',
      theme: '',
      themeDescription: '',
      icebreaker: '',
      mainActivity: '',
      itemsToPurchase: '',
      snacksNeeded: '',
      copiesNeeded: '',
    });
    setShowPlanForm(false);
  };

  const activeAgenda = agendas.find((a) => a.id === selectedAgendaId) || agendas[0];

  const startEditAgenda = (ag) => {
    setEditingAgendaId(ag.id);
    setAgendaForm({
      ...BLANK_AGENDA,
      title: ag.title || '',
      date: ag.date || new Date().toISOString().slice(0, 10),
      time: ag.time || '',
      place: ag.place || ag.location || '',
      meetingType: ag.meetingType || 'Regular Chapter Meeting',
      officerConducting: ag.officerConducting || ag.presidingOfficer || '',
      attendance: ag.attendance || '',
      approvalOfMinutes: ag.approvalOfMinutes ?? '',
      officerReports: ag.officerReports ?? '',
      specialFeatures: ag.specialFeatures ?? '',
      unfinishedBusiness: ag.unfinishedBusiness ?? '',
      committeeReports: ag.committeeReports ?? '',
      newBusiness: ag.newBusiness ?? '',
      timeAdjourned: ag.timeAdjourned || '',
      submittedBy: ag.submittedBy || ag.createdBy || '',
    });
    setBuildingAgenda(true);
  };

  const handleSaveAgenda = async (e) => {
    e.preventDefault();
    if (!agendaForm.title.trim()) return;
    if (editingAgendaId) {
      await updateAgenda(editingAgendaId, {
        ...agendaForm,
        updatedAt: new Date().toISOString(),
      });
      setSelectedAgendaId(editingAgendaId);
    } else {
      const saved = await addAgenda({
        ...agendaForm,
        submittedBy:
          agendaForm.submittedBy || (profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Officer'),
        status: 'published',
        createdBy: profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Officer',
      });
      setSelectedAgendaId(saved.id);
    }
    setEditingAgendaId(null);
    setBuildingAgenda(false);
    setAgendaForm({
      ...BLANK_AGENDA,
      submittedBy: profile?.role === 'advisor' ? 'Advisor' : profile?.name || '',
    });
  };

  const handleSaveMinutes = async (e) => {
    e.preventDefault();
    if (!minutesForm.meetingTitle.trim()) return;
    await addMinutes({
      ...minutesForm,
      attendeeCount: Number(minutesForm.attendeeCount) || 0,
      secretaryName: profile?.name || 'Secretary',
      approved: false,
    });
    setMinutesForm({
      meetingTitle: '',
      date: new Date().toISOString().slice(0, 10),
      attendeeCount: '',
      quorumMet: true,
      summary: '',
      motions: '',
    });
    setShowMinutesForm(false);
  };

  const startEditAttendance = (rec) => {
    setEditingAttendanceId(rec.id);
    setAttForm({
      linkedEventKey: rec.linkedEventKey || '',
      eventName: rec.eventName || '',
      date: rec.date || new Date().toISOString().slice(0, 10),
      presentMembers: rec.presentMembers || [],
      notes: rec.notes || '',
    });
    setShowAttendanceForm(true);
  };

  const handleSaveAttendance = async (e) => {
    e.preventDefault();
    if (!attForm.eventName.trim()) return;
    if (editingAttendanceId) {
      await updateAttendance(editingAttendanceId, {
        ...attForm,
        updatedAt: new Date().toISOString(),
      });
    } else {
      await addAttendance(attForm);
    }
    setEditingAttendanceId(null);
    setAttForm({
      linkedEventKey: '',
      eventName: '',
      date: new Date().toISOString().slice(0, 10),
      presentMembers: [],
      notes: '',
    });
    setShowAttendanceForm(false);
  };

  const startEditReport = (rep) => {
    setEditingReportId(rep.id);
    setReportForm({
      title: rep.title || '',
      date: rep.date || new Date().toISOString().slice(0, 10),
      activeMembers: rep.activeMembers || '',
      duesPaidCount: rep.duesPaidCount || '',
      minutesStatus: rep.minutesStatus || '',
      correspondence: rep.correspondence || '',
      committeeReportsFiled: rep.committeeReportsFiled || '',
      activityUpdates: rep.activityUpdates || '',
      attachment: rep.attachment || null,
    });
    setShowReportForm(true);
  };

  const handleSaveSecretaryReport = async (e) => {
    e.preventDefault();
    if (!reportForm.title.trim()) return;
    if (editingReportId) {
      await updateSecretaryReport(editingReportId, {
        ...reportForm,
        activeMembers: reportForm.activeMembers || String(users.length),
        duesPaidCount: reportForm.duesPaidCount || String(users.filter((u) => u.duesPaid).length),
        updatedAt: new Date().toISOString(),
      });
      setSelectedReportId(editingReportId);
    } else {
      const saved = await addSecretaryReport({
        ...reportForm,
        activeMembers: reportForm.activeMembers || String(users.length),
        duesPaidCount: reportForm.duesPaidCount || String(users.filter((u) => u.duesPaid).length),
        preparedBy: profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Chapter Secretary',
      });
      setSelectedReportId(saved.id);
    }
    setEditingReportId(null);
    setReportForm({
      title: '',
      date: new Date().toISOString().slice(0, 10),
      activeMembers: '',
      duesPaidCount: '',
      minutesStatus: 'Minutes from the previous chapter meeting are recorded and ready for approval.',
      correspondence: '',
      committeeReportsFiled: '',
      activityUpdates: '',
      attachment: null,
    });
    setShowReportForm(false);
  };

  const toggleMemberPresent = (memberName) => {
    setAttForm((prev) => {
      const exists = prev.presentMembers.includes(memberName);
      return {
        ...prev,
        presentMembers: exists
          ? prev.presentMembers.filter((m) => m !== memberName)
          : [...prev.presentMembers, memberName],
      };
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Secretary’s Book & Agenda Builder</Badge>}
        title="Agendas, Minutes & Attendance"
        subtitle="Build official Fryeburg Academy FFA meeting agendas (accessible to President, VP, Secretary & Advisors), record minutes, and track attendance."
        actions={
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
            Print / Save PDF
          </Button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 no-print">
        {[
          { id: 'agendas', label: `Agenda Builder (${agendas.length})` },
          { id: 'planner', label: `Meeting Activity Planner (${meetingPlans.length})` },
          { id: 'report', label: `Secretary’s Report (${secretaryReports.length})` },
          { id: 'minutes', label: `Meeting Minutes (${minutes.length})` },
          { id: 'attendance', label: `Attendance & Activity (${attendance.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === t.id
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: AGENDA BUILDER */}
      {tab === 'agendas' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center no-print">
            <h2 className="text-base font-bold">Chapter Meeting Agendas</h2>
            {canEditAgendas && (
              <Button
                icon={Plus}
                onClick={() => {
                  if (buildingAgenda) {
                    setBuildingAgenda(false);
                    setEditingAgendaId(null);
                  } else {
                    setEditingAgendaId(null);
                    setAgendaForm({
                      ...BLANK_AGENDA,
                      submittedBy: profile?.role === 'advisor' ? 'Advisor' : profile?.name || '',
                    });
                    setBuildingAgenda(true);
                  }
                }}
              >
                {buildingAgenda ? 'Cancel Builder' : 'Build New Agenda'}
              </Button>
            )}
          </div>

          {buildingAgenda && canEditAgendas && (
            <Card className="no-print">
              <h3 className="text-base font-bold mb-4">
                {editingAgendaId
                  ? 'Edit Fryeburg Academy FFA Meeting Agenda'
                  : 'New Fryeburg Academy FFA Meeting Agenda'}
              </h3>
              <form onSubmit={handleSaveAgenda} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <Input
                      label="Agenda Title"
                      placeholder="e.g., January Chapter Business Meeting"
                      value={agendaForm.title}
                      onChange={(e) => setAgendaForm({ ...agendaForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <Select
                    label="Type of Meeting"
                    value={agendaForm.meetingType}
                    onChange={(e) => setAgendaForm({ ...agendaForm, meetingType: e.target.value })}
                  >
                    <option value="Regular Chapter Meeting">Regular Chapter Meeting</option>
                    <option value="Officer Meeting">Officer Meeting</option>
                    <option value="Committee Meeting">Committee Meeting</option>
                    <option value="Special Meeting">Special Meeting</option>
                    <option value="Chapter Banquet">Chapter Banquet</option>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <Input
                    label="Date"
                    type="date"
                    value={agendaForm.date}
                    onChange={(e) => setAgendaForm({ ...agendaForm, date: e.target.value })}
                    required
                  />
                  <Input
                    label="Time"
                    type="time"
                    value={agendaForm.time}
                    onChange={(e) => setAgendaForm({ ...agendaForm, time: e.target.value })}
                  />
                  <Input
                    label="Place"
                    placeholder="Ag Room"
                    value={agendaForm.place}
                    onChange={(e) => setAgendaForm({ ...agendaForm, place: e.target.value })}
                  />
                  <Input
                    label="Attendance"
                    placeholder="e.g., 18"
                    value={agendaForm.attendance}
                    onChange={(e) => setAgendaForm({ ...agendaForm, attendance: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Officer Conducting"
                    placeholder="e.g., Chapter President"
                    value={agendaForm.officerConducting}
                    onChange={(e) =>
                      setAgendaForm({ ...agendaForm, officerConducting: e.target.value })
                    }
                  />
                  <Input
                    label="Submitted By"
                    placeholder="Officer name"
                    value={agendaForm.submittedBy}
                    onChange={(e) => setAgendaForm({ ...agendaForm, submittedBy: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <Textarea
                    label="Approval of Previous Minutes"
                    rows={2}
                    value={agendaForm.approvalOfMinutes}
                    onChange={(e) =>
                      setAgendaForm({ ...agendaForm, approvalOfMinutes: e.target.value })
                    }
                  />
                  <Textarea
                    label="Officer Reports"
                    rows={2}
                    value={agendaForm.officerReports}
                    onChange={(e) =>
                      setAgendaForm({ ...agendaForm, officerReports: e.target.value })
                    }
                  />
                  <Textarea
                    label="Special Features"
                    rows={2}
                    placeholder="Guest speaker, icebreaker, recreational activity..."
                    value={agendaForm.specialFeatures}
                    onChange={(e) =>
                      setAgendaForm({ ...agendaForm, specialFeatures: e.target.value })
                    }
                  />
                  <Textarea
                    label="Unfinished Business"
                    rows={2}
                    placeholder="Items carried over from previous meeting..."
                    value={agendaForm.unfinishedBusiness}
                    onChange={(e) =>
                      setAgendaForm({ ...agendaForm, unfinishedBusiness: e.target.value })
                    }
                  />
                  <Textarea
                    label="Committee Meetings / Reports"
                    rows={2}
                    placeholder="POA committee updates..."
                    value={agendaForm.committeeReports}
                    onChange={(e) =>
                      setAgendaForm({ ...agendaForm, committeeReports: e.target.value })
                    }
                  />
                  <Textarea
                    label="New Business"
                    rows={2}
                    placeholder="New motions, CDE/LDE sign-ups, upcoming fundraisers..."
                    value={agendaForm.newBusiness}
                    onChange={(e) => setAgendaForm({ ...agendaForm, newBusiness: e.target.value })}
                  />
                </div>

                <div className="max-w-xs">
                  <Input
                    label="Time Adjourned (optional)"
                    placeholder="e.g., 4:15 PM"
                    value={agendaForm.timeAdjourned}
                    onChange={(e) =>
                      setAgendaForm({ ...agendaForm, timeAdjourned: e.target.value })
                    }
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setBuildingAgenda(false);
                      setEditingAgendaId(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingAgendaId ? 'Save Agenda Changes' : 'Save & Publish Agenda'}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* Saved Agendas + Official Printed Format */}
          {agendas.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No agendas created yet"
              description="The President, Vice President, Secretary, or Advisor can build a meeting agenda here."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-2 no-print">
                {agendas.map((ag) => (
                  <div
                    key={ag.id}
                    onClick={() => setSelectedAgendaId(ag.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-colors flex items-start justify-between gap-2 ${
                      activeAgenda?.id === ag.id
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-ffa-blue dark:border-ffa-gold'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-sm">{ag.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatDate(ag.date)} · {ag.place || ag.location}
                      </p>
                    </div>
                    {canEditAgendas && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditAgenda(ag);
                          }}
                          className="p-1 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                          title="Edit agenda"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeAgenda(ag.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Delete agenda"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {activeAgenda && (
                <Card className="lg:col-span-2 print-sheet space-y-6">
                  {canEditAgendas && (
                    <div className="flex justify-end no-print">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Edit3}
                        onClick={() => startEditAgenda(activeAgenda)}
                      >
                        Edit This Agenda
                      </Button>
                    </div>
                  )}
                  {/* Matches Fryeburg Academy Sample Meeting Agenda layout */}
                  <div className="text-center border-b-2 border-ffa-blue pb-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-ffa-blue dark:text-ffa-gold">
                      Fryeburg Academy FFA Chapter
                    </p>
                    <h3 className="text-2xl font-extrabold mt-1">Meeting Agenda</h3>
                    <p className="text-sm text-slate-500 mt-0.5">{activeAgenda.title}</p>
                  </div>

                  {/* Two-column Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-8 text-sm border-b border-slate-200 dark:border-slate-800 pb-4">
                    <p>
                      <strong>Date:</strong> {formatDate(activeAgenda.date) || '________________'}
                    </p>
                    <p>
                      <strong>Time:</strong> {activeAgenda.time || '________________'}
                    </p>
                    <p>
                      <strong>Place:</strong> {activeAgenda.place || activeAgenda.location || '________________'}
                    </p>
                    <p>
                      <strong>Type of Meeting:</strong>{' '}
                      {activeAgenda.meetingType || 'Regular Chapter Meeting'}
                    </p>
                    <p>
                      <strong>Officer Conducting:</strong>{' '}
                      {activeAgenda.officerConducting || activeAgenda.presidingOfficer || '________________'}
                    </p>
                    <p>
                      <strong>Attendance:</strong>{' '}
                      {activeAgenda.attendance ||
                        (findSyncedAttendanceCount(activeAgenda) !== null
                          ? `${findSyncedAttendanceCount(activeAgenda)} (synced)`
                          : '________')}
                    </p>
                  </div>

                  {/* Structured Sections (supports both new template & legacy items) */}
                  {activeAgenda.approvalOfMinutes !== undefined ? (
                    <div className="space-y-5 text-sm">
                      {[
                        { label: 'Approval of Previous Minutes:', value: activeAgenda.approvalOfMinutes },
                        { label: 'Officer Reports:', value: activeAgenda.officerReports },
                        { label: 'Special Features:', value: activeAgenda.specialFeatures },
                        { label: 'Unfinished Business:', value: activeAgenda.unfinishedBusiness },
                        { label: 'Committee Meetings / Reports:', value: activeAgenda.committeeReports },
                        { label: 'New Business:', value: activeAgenda.newBusiness },
                      ].map((sec) => (
                        <div key={sec.label} className="space-y-1">
                          <h4 className="font-bold text-ffa-blue dark:text-ffa-gold">
                            {sec.label}
                          </h4>
                          <div className="min-h-[36px] whitespace-pre-line text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-slate-200 dark:border-slate-700">
                            {sec.value || '—'}
                          </div>
                        </div>
                      ))}

                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm">
                        <p>
                          <strong>Time Adjourned:</strong>{' '}
                          {activeAgenda.timeAdjourned || '____________________________'}
                        </p>
                        <p>
                          <strong>Submitted by:</strong>{' '}
                          {activeAgenda.submittedBy || activeAgenda.createdBy || '____________________________'}
                        </p>
                      </div>

                      <div className="mt-4 p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2 text-xs">
                        <p>
                          <strong className="text-ffa-blue dark:text-ffa-gold uppercase tracking-wide">
                            Official FFA Salute (Pledge of Allegiance):
                          </strong>{' '}
                          “I pledge allegiance to the Flag of the United States of America and to the Republic for which it stands, one Nation under God, indivisible, with liberty and justice for all.”
                        </p>
                        <p>
                          <strong className="text-ffa-blue dark:text-ffa-gold uppercase tracking-wide">
                            FFA Opening Response (“Why are we here?”):
                          </strong>{' '}
                          “To practice brotherhood, honor agricultural opportunities and responsibilities, and develop those qualities of leadership which an FFA member should possess.”
                        </p>
                        <p>
                          <strong className="text-ffa-blue dark:text-ffa-gold uppercase tracking-wide">
                            FFA Motto:
                          </strong>{' '}
                          “Learning to Do, Doing to Learn, Earning to Live, Living to Serve.”
                        </p>
                      </div>
                    </div>
                  ) : (
                    <ol className="space-y-3">
                      {(activeAgenda.items || []).map((item, idx) => (
                        <li
                          key={item.id || idx}
                          className="flex gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"
                        >
                          <span className="w-6 h-6 rounded-full bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950 text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="flex-1">
                            <span className="font-bold text-sm">{item.title}</span>
                            {item.notes && (
                              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                                {item.notes}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB: MONTHLY MEETING ACTIVITY PLANNER (Handbook p. 30) */}
      {tab === 'planner' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center no-print">
            <div>
              <h2 className="text-base font-bold">Monthly Meeting Activity Planner (3-2-1 Week Plan)</h2>
              <p className="text-xs text-slate-500">
                3 weeks out: Theme & activities · 2 weeks out: Final details & announcement to Advisor · 1 week out: Officer run-through.
              </p>
            </div>
            {canEditAgendas && (
              <Button icon={Plus} onClick={() => setShowPlanForm((s) => !s)}>
                {showPlanForm ? 'Cancel' : 'Plan Chapter Meeting'}
              </Button>
            )}
          </div>

          {showPlanForm && canEditAgendas && (
            <Card className="no-print">
              <form onSubmit={handleSaveMeetingPlan} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Meeting Date"
                    type="date"
                    value={planForm.meetingDate}
                    onChange={(e) => setPlanForm({ ...planForm, meetingDate: e.target.value })}
                    required
                  />
                  <Input
                    label="Officers in Charge"
                    placeholder="e.g., Marley & Paige"
                    value={planForm.officersInCharge}
                    onChange={(e) => setPlanForm({ ...planForm, officersInCharge: e.target.value })}
                  />
                  <Input
                    label="Meeting Theme"
                    placeholder="e.g., Friendsgiving / FFA Week Kickoff"
                    value={planForm.theme}
                    onChange={(e) => setPlanForm({ ...planForm, theme: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Textarea
                    label="Description of Theme"
                    rows={2}
                    value={planForm.themeDescription}
                    onChange={(e) => setPlanForm({ ...planForm, themeDescription: e.target.value })}
                  />
                  <Textarea
                    label="Icebreaker"
                    rows={2}
                    value={planForm.icebreaker}
                    onChange={(e) => setPlanForm({ ...planForm, icebreaker: e.target.value })}
                  />
                  <Textarea
                    label="Main Activity"
                    rows={2}
                    value={planForm.mainActivity}
                    onChange={(e) => setPlanForm({ ...planForm, mainActivity: e.target.value })}
                  />
                  <Textarea
                    label="Items to Purchase"
                    rows={2}
                    value={planForm.itemsToPurchase}
                    onChange={(e) => setPlanForm({ ...planForm, itemsToPurchase: e.target.value })}
                  />
                  <Input
                    label="Snack Items Needed"
                    value={planForm.snacksNeeded}
                    onChange={(e) => setPlanForm({ ...planForm, snacksNeeded: e.target.value })}
                  />
                  <Input
                    label="Copies Needed (share with Advisor 2 weeks out)"
                    value={planForm.copiesNeeded}
                    onChange={(e) => setPlanForm({ ...planForm, copiesNeeded: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setShowPlanForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Save Meeting Plan</Button>
                </div>
              </form>
            </Card>
          )}

          {meetingPlans.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No meeting activity plans yet"
              description="Plan your post-business meeting Theme, Icebreaker, Main Activity, and Snack List here."
            />
          ) : (
            <div className="space-y-4">
              {meetingPlans.map((mp) => {
                const cl = mp.checklist || {};
                const checks = [
                  { key: 'theme', label: 'Theme finalized' },
                  { key: 'icebreaker', label: 'Icebreaker plan' },
                  { key: 'mainActivity', label: 'Main Activity plan' },
                  { key: 'purchaseList', label: 'Items to purchase list' },
                  { key: 'announcement', label: 'Daily Announcement given to Advisor (2 weeks out)' },
                  { key: 'copiesShared', label: 'Items needing copies shared with Advisor' },
                  { key: 'snackPlanned', label: 'Snack planned' },
                ];
                return (
                  <Card key={mp.id} className="print-sheet space-y-4">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div>
                        <Badge tone="gold">{formatDate(mp.meetingDate)}</Badge>
                        <h3 className="text-lg font-bold mt-1">{mp.theme}</h3>
                        {mp.officersInCharge && (
                          <p className="text-xs text-slate-500">
                            Officers in Charge: {mp.officersInCharge}
                          </p>
                        )}
                      </div>
                      {canEditAgendas && (
                        <button
                          onClick={() => removeMeetingPlan(mp.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer no-print"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      {mp.themeDescription && (
                        <p>
                          <strong>Theme Description:</strong> {mp.themeDescription}
                        </p>
                      )}
                      {mp.icebreaker && (
                        <p>
                          <strong>Icebreaker:</strong> {mp.icebreaker}
                        </p>
                      )}
                      {mp.mainActivity && (
                        <p>
                          <strong>Main Activity:</strong> {mp.mainActivity}
                        </p>
                      )}
                      {mp.itemsToPurchase && (
                        <p>
                          <strong>Items to Purchase:</strong> {mp.itemsToPurchase}
                        </p>
                      )}
                      {mp.snacksNeeded && (
                        <p>
                          <strong>Snacks:</strong> {mp.snacksNeeded}
                        </p>
                      )}
                      {mp.copiesNeeded && (
                        <p>
                          <strong>Copies Needed:</strong> {mp.copiesNeeded}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {checks.map((c) => (
                        <label key={c.key} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(cl[c.key])}
                            disabled={!canEditAgendas}
                            onChange={() =>
                              updateMeetingPlan(mp.id, {
                                checklist: { ...cl, [c.key]: !cl[c.key] },
                              })
                            }
                            className="accent-ffa-blue dark:accent-ffa-gold"
                          />
                          <span className={cl[c.key] ? 'line-through text-slate-400' : ''}>
                            {c.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SECRETARY'S REPORT */}
      {tab === 'report' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center no-print">
            <h2 className="text-base font-bold">Official Secretary’s Reports</h2>
            {canEditSecretaryRecords && (
              <Button icon={Plus} onClick={() => setShowReportForm((s) => !s)}>
                {showReportForm ? 'Cancel' : 'New Secretary’s Report'}
              </Button>
            )}
          </div>

          {showReportForm && canEditSecretaryRecords && (
            <Card className="no-print">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-base font-bold">Prepare Monthly / Meeting Secretary’s Report</h3>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const recentAtt = [...attendance]
                      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                      .slice(0, 4)
                      .map(
                        (a) =>
                          `• ${formatDate(a.date)} — ${a.eventName}: ${(a.presentMembers || []).length} present`
                      )
                      .join('\n');
                    setReportForm((prev) => ({
                      ...prev,
                      activeMembers: String(users.length),
                      duesPaidCount: String(users.filter((u) => u.duesPaid).length),
                      activityUpdates:
                        `Average attendance across ${attendance.length} recorded activities: ${avgAttendance} members.\n` +
                        (recentAtt ? `Recent attendance:\n${recentAtt}` : ''),
                    }));
                  }}
                >
                  Auto-Fill Attendance & Roster Stats
                </Button>
              </div>
              <form onSubmit={handleSaveSecretaryReport} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <Input
                      label="Report Title / Month"
                      placeholder="e.g., December 2026 Secretary’s Report"
                      value={reportForm.title}
                      onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <Input
                    label="Report Date"
                    type="date"
                    value={reportForm.date}
                    onChange={(e) => setReportForm({ ...reportForm, date: e.target.value })}
                    required
                  />
                  <Input
                    label="Active Members"
                    placeholder={`${users.length} (auto)`}
                    value={reportForm.activeMembers}
                    onChange={(e) => setReportForm({ ...reportForm, activeMembers: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Textarea
                    label="Minutes Status"
                    rows={2}
                    value={reportForm.minutesStatus}
                    onChange={(e) => setReportForm({ ...reportForm, minutesStatus: e.target.value })}
                  />
                  <Textarea
                    label="Chapter Correspondence (Sent & Received)"
                    rows={2}
                    placeholder="Thank-you notes, invitations, state/national FFA letters..."
                    value={reportForm.correspondence}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, correspondence: e.target.value })
                    }
                  />
                  <Textarea
                    label="Committee & Officer Reports Filed"
                    rows={3}
                    placeholder="Treasurer’s report filed, POA committee updates received..."
                    value={reportForm.committeeReportsFiled}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, committeeReportsFiled: e.target.value })
                    }
                  />
                  <Textarea
                    label="Membership, Attendance & Activity Updates"
                    rows={3}
                    placeholder="Attendance summary, new members, upcoming deadlines..."
                    value={reportForm.activityUpdates}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, activityUpdates: e.target.value })
                    }
                  />
                </div>

                <FileUploadField
                  folder="Secretary Book"
                  label="Supporting Document / Correspondence (Optional — Google Drive)"
                  value={reportForm.attachment}
                  onChange={(file) => setReportForm({ ...reportForm, attachment: file })}
                />

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setShowReportForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Save Secretary’s Report</Button>
                </div>
              </form>
            </Card>
          )}

          {secretaryReports.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No Secretary’s Reports filed yet"
              description="Prepare a Secretary’s Report to summarize minutes status, correspondence, membership counts, and filed committee reports."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-2 no-print">
                {secretaryReports.map((rep) => (
                  <div
                    key={rep.id}
                    onClick={() => setSelectedReportId(rep.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-colors flex items-start justify-between gap-2 ${
                      activeReport?.id === rep.id
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-ffa-blue dark:border-ffa-gold'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-sm">{rep.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{formatDate(rep.date)}</p>
                    </div>
                    {canEditSecretaryRecords && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditReport(rep);
                          }}
                          className="p-1 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                          title="Edit report"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSecretaryReport(rep.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Delete report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {activeReport && (
                <Card className="lg:col-span-2 print-sheet space-y-5">
                  <div className="text-center border-b-2 border-ffa-blue pb-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-ffa-blue dark:text-ffa-gold">
                      Fryeburg Academy FFA Chapter
                    </p>
                    <h3 className="text-2xl font-extrabold mt-1">Secretary’s Report</h3>
                    <p className="text-sm text-slate-500 mt-0.5">{activeReport.title}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm border-b border-slate-200 dark:border-slate-800 pb-4">
                    <p>
                      <strong>Date:</strong> {formatDate(activeReport.date)}
                    </p>
                    <p>
                      <strong>Active Members:</strong> {activeReport.activeMembers || users.length}
                    </p>
                  </div>

                  <div className="space-y-4 text-sm">
                    {[
                      { label: 'Minutes Status', value: activeReport.minutesStatus },
                      { label: 'Chapter Correspondence', value: activeReport.correspondence },
                      { label: 'Committee & Officer Reports Filed', value: activeReport.committeeReportsFiled },
                      { label: 'Membership, Attendance & Activity Updates', value: activeReport.activityUpdates },
                    ].map((sec) => (
                      <div key={sec.label} className="space-y-1">
                        <h4 className="font-bold text-ffa-blue dark:text-ffa-gold">{sec.label}:</h4>
                        <div className="whitespace-pre-line text-slate-700 dark:text-slate-300 pl-2 border-l-2 border-slate-200 dark:border-slate-700">
                          {sec.value || '—'}
                        </div>
                      </div>
                    ))}

                    {activeReport.attachment && (
                      <div className="pt-2 no-print">
                        <a
                          href={activeReport.attachment.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                          {activeReport.attachment.name}
                        </a>
                      </div>
                    )}

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-between text-xs text-slate-500">
                      <span>Submitted by: {activeReport.preparedBy || 'Chapter Secretary'}</span>
                      <span>Filed in Fryeburg Academy FFA Secretary’s Book</span>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MEETING MINUTES */}
      {tab === 'minutes' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center no-print">
            <h2 className="text-base font-bold">Official Meeting Minutes</h2>
            {canEditSecretaryRecords && (
              <Button icon={Plus} onClick={() => setShowMinutesForm((s) => !s)}>
                Record Minutes
              </Button>
            )}
          </div>

          {showMinutesForm && canEditSecretaryRecords && (
            <Card className="no-print">
              <form onSubmit={handleSaveMinutes} className="space-y-4">
                {linkableEvents.length > 0 && (
                  <Select
                    label="Sync From Existing Meeting / Attendance (Optional)"
                    value=""
                    onChange={(e) => {
                      const chosen = linkableEvents.find((ev) => ev.key === e.target.value);
                      if (!chosen) return;
                      const attMatch = attendance.find(
                        (a) =>
                          a.linkedEventKey === chosen.key ||
                          (a.date === chosen.date &&
                            (a.eventName || '').toLowerCase() === (chosen.name || '').toLowerCase())
                      );
                      setMinutesForm((prev) => ({
                        ...prev,
                        meetingTitle: chosen.name,
                        date: chosen.date || prev.date,
                        attendeeCount: attMatch
                          ? String((attMatch.presentMembers || []).length)
                          : prev.attendeeCount,
                      }));
                    }}
                  >
                    <option value="">— Pick a past or upcoming meeting to auto-fill —</option>
                    {linkableEvents.map((ev) => (
                      <option key={ev.key} value={ev.key}>
                        [{ev.source}] {ev.name} {ev.date ? `(${formatDate(ev.date)})` : ''}
                      </option>
                    ))}
                  </Select>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Input
                    label="Meeting Title"
                    placeholder="December Business Meeting"
                    value={minutesForm.meetingTitle}
                    onChange={(e) =>
                      setMinutesForm({ ...minutesForm, meetingTitle: e.target.value })
                    }
                    required
                  />
                  <Input
                    label="Meeting Date"
                    type="date"
                    value={minutesForm.date}
                    onChange={(e) => setMinutesForm({ ...minutesForm, date: e.target.value })}
                  />
                  <Input
                    label="Members Present"
                    type="number"
                    placeholder="18"
                    value={minutesForm.attendeeCount}
                    onChange={(e) =>
                      setMinutesForm({ ...minutesForm, attendeeCount: e.target.value })
                    }
                  />
                </div>
                <Textarea
                  label="Meeting Summary & Officer/Committee Reports"
                  rows={4}
                  value={minutesForm.summary}
                  onChange={(e) => setMinutesForm({ ...minutesForm, summary: e.target.value })}
                  required
                />
                <Textarea
                  label="Official Motions & Votes"
                  rows={3}
                  placeholder="Motion by..., seconded by..., motion carried/failed..."
                  value={minutesForm.motions}
                  onChange={(e) => setMinutesForm({ ...minutesForm, motions: e.target.value })}
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setShowMinutesForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Save to Secretary’s Book</Button>
                </div>
              </form>
            </Card>
          )}

          <div className="space-y-4">
            {minutes.map((m) => (
              <Card key={m.id} className="print-sheet space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold">{m.meetingTitle}</h3>
                      <Badge tone={m.approved ? 'green' : 'gold'}>
                        {m.approved ? 'Approved' : 'Draft / Pending Approval'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDate(m.date)} · {m.attendeeCount} present · Recorded by {m.secretaryName}
                    </p>
                  </div>
                  {canEditSecretaryRecords && (
                    <div className="flex items-center gap-2 no-print">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => updateMinutes(m.id, { approved: !m.approved })}
                      >
                        {m.approved ? 'Mark Draft' : 'Mark Approved'}
                      </Button>
                      <button
                        onClick={() => removeMinutes(m.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {m.summary}
                </p>
                {m.motions && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                    <span className="font-bold uppercase tracking-wide text-ffa-blue dark:text-ffa-gold block mb-1">
                      Motions & Actions
                    </span>
                    {m.motions}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ATTENDANCE */}
      {tab === 'attendance' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center no-print">
            <div>
              <h2 className="text-base font-bold">Attendance & Activity Records</h2>
              <p className="text-xs text-slate-500">
                Average attendance: <strong>{avgAttendance}</strong> across {attendance.length}{' '}
                recorded activities (automatically syncs with Agendas, Minutes & Secretary’s Reports).
              </p>
            </div>
            {canEditSecretaryRecords && (
              <Button
                icon={CheckSquare}
                onClick={() => {
                  if (showAttendanceForm) {
                    setShowAttendanceForm(false);
                    setEditingAttendanceId(null);
                  } else {
                    setEditingAttendanceId(null);
                    setAttForm({
                      linkedEventKey: '',
                      eventName: '',
                      date: new Date().toISOString().slice(0, 10),
                      presentMembers: [],
                      notes: '',
                    });
                    setShowAttendanceForm(true);
                  }
                }}
              >
                {showAttendanceForm ? 'Cancel' : 'Take Attendance'}
              </Button>
            )}
          </div>

          {showAttendanceForm && canEditSecretaryRecords && (
            <Card className="no-print">
              <form onSubmit={handleSaveAttendance} className="space-y-4">
                {linkableEvents.length > 0 && (
                  <Select
                    label="Sync With Existing Meeting, POA Activity, or Calendar Event (Past or Upcoming)"
                    value={attForm.linkedEventKey || ''}
                    onChange={(e) => {
                      const key = e.target.value;
                      const chosen = linkableEvents.find((ev) => ev.key === key);
                      if (chosen) {
                        setAttForm((prev) => ({
                          ...prev,
                          linkedEventKey: key,
                          eventName: chosen.name,
                          date: chosen.date || prev.date,
                        }));
                      } else {
                        setAttForm((prev) => ({ ...prev, linkedEventKey: '' }));
                      }
                    }}
                  >
                    <option value="">— Custom / Manual Event —</option>
                    {linkableEvents.map((ev) => (
                      <option key={ev.key} value={ev.key}>
                        [{ev.source}] {ev.name} {ev.date ? `(${formatDate(ev.date)})` : ''}
                      </option>
                    ))}
                  </Select>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Meeting or Activity Name"
                    placeholder="December Chapter Meeting"
                    value={attForm.eventName}
                    onChange={(e) => setAttForm({ ...attForm, eventName: e.target.value })}
                    required
                  />
                  <Input
                    label="Date (past or current)"
                    type="date"
                    value={attForm.date}
                    onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                    Check Present Members ({attForm.presentMembers.length} selected)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {users.map((u) => {
                      const checked = attForm.presentMembers.includes(u.name);
                      return (
                        <label
                          key={u.id}
                          className={`flex items-center gap-2 p-2.5 rounded-lg border text-sm cursor-pointer ${
                            checked
                              ? 'bg-blue-50 dark:bg-blue-950/40 border-ffa-blue dark:border-ffa-gold font-medium'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMemberPresent(u.name)}
                            className="accent-ffa-blue dark:accent-ffa-gold"
                          />
                          <span>{u.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <Input
                  label="Notes"
                  placeholder="Optional activity notes..."
                  value={attForm.notes}
                  onChange={(e) => setAttForm({ ...attForm, notes: e.target.value })}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowAttendanceForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">Save Attendance</Button>
                </div>
              </form>
            </Card>
          )}

          <div className="space-y-3">
            {attendance.map((rec) => (
              <Card key={rec.id} className="space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold">{rec.eventName}</h3>
                    <p className="text-xs text-slate-500">
                      {formatDate(rec.date)} · {(rec.presentMembers || []).length} present
                    </p>
                  </div>
                  {canEditSecretaryRecords && (
                    <div className="flex items-center gap-1 no-print">
                      <button
                        onClick={() => startEditAttendance(rec)}
                        className="p-1.5 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                        title="Edit attendance"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => removeAttendance(rec.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete attendance"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(rec.presentMembers || []).map((name) => (
                    <Badge key={name} tone="slate">
                      {name}
                    </Badge>
                  ))}
                </div>
                {rec.notes && <p className="text-xs text-slate-500">{rec.notes}</p>}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
