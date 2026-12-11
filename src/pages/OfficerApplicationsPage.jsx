import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2, Send, Trash2, Check, Printer, Lock, Unlock, CheckCircle2, Circle, GraduationCap, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection, setRecord } from '../services/dataStore';
import {
  OFFICER_POSITIONS,
  DEFAULT_SCHOOL_YEAR,
  SCHOOL_YEAR_OPTIONS,
  getNextSchoolYear,
  isAdvisor,
} from '../data/constants';
import { LEADERSHIP_TRAINING_TEMPLATES } from '../data/leadershipTrainingSeed';
import { formatDate } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Textarea,
  PageHeader,
  EmptyState,
} from '../components/UI';

export default function OfficerApplicationsPage() {
  const { profile } = useAuth();
  const { data: applications, add, update, remove } = useCollection('officerApplications');
  const { data: users } = useCollection('users');
  const { data: settingsDocs } = useCollection('chapterSettings');
  const { data: savedTrainingModules } = useCollection('leadershipModules');
  const { data: trainingSubmissions } = useCollection('leadershipSubmissions');

  const trainingModules =
    savedTrainingModules.length > 0 ? savedTrainingModules : LEADERSHIP_TRAINING_TEMPLATES;
  const requiredTrainingModules = trainingModules.filter((m) => m.requiredForOfficers);
  const getPassedTrainingIds = (targetUid) =>
    new Set(
      trainingSubmissions
        .filter((s) => s.userId === targetUid && s.passed)
        .map((s) => s.moduleId)
    );

  const advisorMode = isAdvisor(profile);
  const uid = profile?.uid || profile?.id;

  const settings = settingsDocs.find((d) => d.id === 'main') || settingsDocs[0] || {};
  const activeSchoolYear = settings.activeSchoolYear || DEFAULT_SCHOOL_YEAR;
  const targetTerm = settings.officerAppTerm || getNextSchoolYear(activeSchoolYear);
  const appsOpen = settings.officerAppsOpen !== false; // default true so nothing breaks

  const [termFilter, setTermFilter] = useState('all');
  const [notesDrafts, setNotesDrafts] = useState({});
  const [savingNotesId, setSavingNotesId] = useState(null);

  const getBestPassedScore = (targetUid, modId) => {
    const scores = trainingSubmissions
      .filter((s) => s.userId === targetUid && s.moduleId === modId && s.passed)
      .map((s) => s.percent ?? 0);
    return scores.length > 0 ? Math.max(...scores) : null;
  };

  const handleSaveAdvisorNotes = async (app) => {
    const text = notesDrafts[app.id] ?? app.advisorNotes ?? '';
    setSavingNotesId(app.id);
    try {
      await update(app.id, { advisorNotes: text.trim() });
    } finally {
      setSavingNotesId(null);
    }
  };

  const termOptions = Array.from(
    new Set([
      ...SCHOOL_YEAR_OPTIONS,
      activeSchoolYear,
      targetTerm,
      ...applications.map((a) => a.termYear || DEFAULT_SCHOOL_YEAR),
    ])
  ).sort();

  const myApps = applications.filter((a) => a.userId === uid);
  const advisorFilteredApps =
    termFilter === 'all'
      ? applications
      : applications.filter((a) => (a.termYear || DEFAULT_SCHOOL_YEAR) === termFilter);

  const handleSaveSettings = async (patch) => {
    await setRecord('chapterSettings', 'main', {
      ...settings,
      activeSchoolYear,
      ...patch,
    });
  };

  const [form, setForm] = useState({
    applicantName: profile?.name || '',
    gradYear: profile?.gradYear || '',
    desiredPositions: [],
    gpaConfirmed: false,
    handbookConfirmed: false,
    ethicsConfirmed: false,
    whyServe: '',
    experience: '',
    chapterGoals: '',
  });
  const [submittedMsg, setSubmittedMsg] = useState(false);

  const togglePosition = (posId) => {
    setForm((prev) => {
      const exists = prev.desiredPositions.includes(posId);
      return {
        ...prev,
        desiredPositions: exists
          ? prev.desiredPositions.filter((p) => p !== posId)
          : [...prev.desiredPositions, posId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.desiredPositions.length === 0) {
      alert('Please select at least one officer position you are interested in.');
      return;
    }
    await add({
      ...form,
      userId: uid,
      email: profile?.email || '',
      termYear: targetTerm,
      submittedDate: new Date().toISOString().slice(0, 10),
      status: 'submitted',
    });
    setForm({
      applicantName: profile?.name || '',
      gradYear: profile?.gradYear || '',
      desiredPositions: [],
      gpaConfirmed: false,
      handbookConfirmed: false,
      ethicsConfirmed: false,
      whyServe: '',
      experience: '',
      chapterGoals: '',
    });
    setSubmittedMsg(true);
    setTimeout(() => setSubmittedMsg(false), 4000);
  };

  const statusTone = (st) => {
    if (st === 'accepted') return 'green';
    if (st === 'interview') return 'gold';
    if (st === 'not_selected') return 'red';
    return 'blue';
  };

  const labelForPos = (id) => OFFICER_POSITIONS.find((p) => p.id === id)?.label || id;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="gold">{targetTerm} Officer Team Elections</Badge>
            <Badge tone={appsOpen ? 'green' : 'slate'}>
              {appsOpen ? 'Applications Open' : 'Applications Closed'}
            </Badge>
          </div>
        }
        title={advisorMode ? 'Officer Applications' : 'Apply for Chapter Office'}
        subtitle={
          advisorMode
            ? 'Review submitted Fryeburg Academy FFA Officer candidate applications, control the application window, and filter by officer term.'
            : 'Submit your Fryeburg Academy FFA Officer application and review eligibility requirements from the Officer Handbook.'
        }
        actions={
          advisorMode && (
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print Applications
            </Button>
          )
        }
      />

      {/* Advisor Application Window & Term Controls */}
      {advisorMode && (
        <Card className="no-print bg-slate-50/80 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Application Window &amp; Officer Term
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {appsOpen
                ? `Students can currently submit applications for the ${targetTerm} Officer Team.`
                : 'New student submissions are paused. Past applications remain archived below.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={targetTerm}
              onChange={(e) => handleSaveSettings({ officerAppTerm: e.target.value })}
              aria-label="Target Officer Term"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold"
            >
              {termOptions.map((yr) => (
                <option key={yr} value={yr}>
                  Accepting for: {yr}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant={appsOpen ? 'secondary' : 'success'}
              icon={appsOpen ? Lock : Unlock}
              onClick={() => handleSaveSettings({ officerAppsOpen: !appsOpen })}
            >
              {appsOpen ? 'Close Applications' : 'Open Applications'}
            </Button>
          </div>
        </Card>
      )}

      {/* Eligibility Reminder & Application Form (Students / Officers only — Advisors review applications below) */}
      {!advisorMode && (
        <>
          <Card className="bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900 no-print space-y-4">
            <div>
              <h2 className="text-sm font-bold text-ffa-blue dark:text-ffa-gold mb-2">
                Fryeburg Academy FFA Officer Eligibility Requirements
              </h2>
              <ul className="text-xs text-slate-700 dark:text-slate-300 grid grid-cols-1 md:grid-cols-2 gap-1.5 list-disc pl-4">
                <li>Maintain a C average or better in all classes.</li>
                <li>Maintain a clean discipline and attendance record.</li>
                <li>Be a Fryeburg Academy FFA member in good standing.</li>
                <li>Review the Officer Handbook & abide by the Code of Ethics.</li>
              </ul>
            </div>

            {requiredTrainingModules.length > 0 && (() => {
              const myPassed = getPassedTrainingIds(uid);
              const passedCount = requiredTrainingModules.filter((m) => myPassed.has(m.id)).length;
              return (
                <div className="pt-3 border-t border-blue-200/80 dark:border-blue-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ffa-blue dark:text-ffa-gold flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4" />
                      Required Officer Leadership Training ({passedCount}/{requiredTrainingModules.length} Passed)
                    </span>
                    <Link
                      to="/training"
                      className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                    >
                      Open Leadership Training →
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {requiredTrainingModules.map((mod) => {
                      const done = myPassed.has(mod.id);
                      return (
                        <Link
                          key={mod.id}
                          to="/training"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${done
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                              : 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:border-ffa-blue'
                            }`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          {mod.title}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </Card>

          {!appsOpen ? (
            <Card className="no-print text-center py-8 space-y-2">
              <Lock className="w-7 h-7 mx-auto text-slate-400" />
              <h2 className="text-base font-bold">Officer Applications Are Currently Closed</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Your Advisor will open applications here when it’s time to apply for the {targetTerm} Officer Team. Any applications you previously submitted are shown below.
              </p>
            </Card>
          ) : (
            <Card className="no-print">
              <h2 className="text-base font-bold mb-4">
                Officer Candidate Application ({targetTerm} Term)
              </h2>
              {submittedMsg && (
                <div className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Application submitted! Your Advisor will review it and follow up regarding interviews.
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Candidate Full Name"
                    value={form.applicantName}
                    onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
                    required
                  />
                  <Input
                    label="Graduation Year"
                    placeholder="e.g., 2028"
                    value={form.gradYear}
                    onChange={(e) => setForm({ ...form, gradYear: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                    Office(s) You Are Applying For (select one or more)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {OFFICER_POSITIONS.map((pos) => {
                      const selected = form.desiredPositions.includes(pos.id);
                      return (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() => togglePosition(pos.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${selected
                              ? 'bg-ffa-blue text-white border-ffa-blue dark:bg-ffa-gold dark:text-slate-950 dark:border-ffa-gold'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                          {pos.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Textarea
                  label="1. Why do you want to serve as a Fryeburg Academy FFA Officer?"
                  rows={3}
                  value={form.whyServe}
                  onChange={(e) => setForm({ ...form, whyServe: e.target.value })}
                  required
                />
                <Textarea
                  label="2. What FFA activities, CDEs/LDEs, SAEs, or leadership experiences have prepared you?"
                  rows={3}
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  required
                />
                <Textarea
                  label="3. What is one goal or idea you would like to accomplish for our chapter this year?"
                  rows={3}
                  value={form.chapterGoals}
                  onChange={(e) => setForm({ ...form, chapterGoals: e.target.value })}
                  required
                />

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.gpaConfirmed}
                      onChange={(e) => setForm({ ...form, gpaConfirmed: e.target.checked })}
                      required
                      className="mt-0.5 accent-ffa-blue dark:accent-ffa-gold"
                    />
                    <span>I currently maintain a C average or better and a clean attendance/discipline record.</span>
                  </label>
                  <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.handbookConfirmed}
                      onChange={(e) => setForm({ ...form, handbookConfirmed: e.target.checked })}
                      required
                      className="mt-0.5 accent-ffa-blue dark:accent-ffa-gold"
                    />
                    <span>I have reviewed the Fryeburg Academy FFA Officer Handbook and Absence Policy.</span>
                  </label>
                  <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.ethicsConfirmed}
                      onChange={(e) => setForm({ ...form, ethicsConfirmed: e.target.checked })}
                      required
                      className="mt-0.5 accent-ffa-blue dark:accent-ffa-gold"
                    />
                    <span>I agree to uphold the FFA Code of Ethics and Officer Code of Conduct.</span>
                  </label>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" icon={Send}>
                    Submit Officer Application
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </>
      )}

      {/* Submitted Applications List (Advisor sees all, Member sees own) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            {advisorMode
              ? `Candidate Applications (${advisorFilteredApps.length})`
              : `My Submitted Applications (${myApps.length})`}
          </h2>
          {advisorMode && (
            <select
              value={termFilter}
              onChange={(e) => setTermFilter(e.target.value)}
              aria-label="Filter applications by term"
              className="no-print rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-semibold"
            >
              <option value="all">All Officer Terms ({applications.length})</option>
              {termOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr} Term (
                  {applications.filter((a) => (a.termYear || DEFAULT_SCHOOL_YEAR) === yr).length})
                </option>
              ))}
            </select>
          )}
        </div>

        {(advisorMode ? advisorFilteredApps : myApps).length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No officer applications submitted yet"
            description="Completed candidate applications will appear here for Advisor review."
          />
        ) : (
          <div className="space-y-4">
            {(advisorMode ? advisorFilteredApps : myApps).map((app) => (
              <Card key={app.id} className="print-sheet space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-lg">
                        {users.find((u) => (u.uid || u.id) === app.userId)?.name || app.applicantName}
                      </h3>
                      <Badge tone="slate">{app.termYear || DEFAULT_SCHOOL_YEAR} Term</Badge>
                      {requiredTrainingModules.length > 0 && (() => {
                        const appPassed = getPassedTrainingIds(app.userId);
                        const cnt = requiredTrainingModules.filter((m) => appPassed.has(m.id)).length;
                        return (
                          <Badge tone={cnt === requiredTrainingModules.length ? 'green' : 'gold'}>
                            Training: {cnt}/{requiredTrainingModules.length} Passed
                          </Badge>
                        );
                      })()}
                      <Badge tone={statusTone(app.status)}>
                        {app.status === 'interview'
                          ? 'Interview Scheduled'
                          : app.status === 'accepted'
                            ? 'Selected'
                            : app.status === 'not_selected'
                              ? 'Not Selected'
                              : 'Submitted'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Class of {app.gradYear || '—'} · Submitted {formatDate(app.submittedDate)}
                    </p>
                  </div>

                  {advisorMode && (
                    <div className="flex items-center gap-2 no-print">
                      <select
                        value={app.status || 'submitted'}
                        onChange={(e) => update(app.id, { status: e.target.value })}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="submitted">Submitted</option>
                        <option value="interview">Interview Scheduled</option>
                        <option value="accepted">Selected</option>
                        <option value="not_selected">Not Selected</option>
                      </select>
                      <button
                        onClick={() => remove(app.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(app.desiredPositions || []).map((p) => (
                    <Badge key={p} tone="blue">
                      {labelForPos(p)}
                    </Badge>
                  ))}
                </div>

                <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p>
                    <strong>Why serve:</strong> {app.whyServe}
                  </p>
                  <p>
                    <strong>Experience:</strong> {app.experience}
                  </p>
                  <p>
                    <strong>Chapter goal:</strong> {app.chapterGoals}
                  </p>
                </div>

                {/* Eligibility Confirmations */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold ${app.gpaConfirmed
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                  >
                    {app.gpaConfirmed ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                    C Average &amp; Attendance
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold ${app.handbookConfirmed
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                  >
                    {app.handbookConfirmed ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                    Officer Handbook
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold ${app.ethicsConfirmed
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                  >
                    {app.ethicsConfirmed ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                    Code of Ethics
                  </span>
                </div>

                {/* Required Leadership Training Breakdown */}
                {requiredTrainingModules.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-ffa-blue dark:text-ffa-gold" />
                      Required Officer Leadership Training Breakdown
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {requiredTrainingModules.map((mod) => {
                        const bestScore = getBestPassedScore(app.userId, mod.id);
                        const passed = bestScore !== null;
                        return (
                          <span
                            key={mod.id}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border ${passed
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                              }`}
                          >
                            {passed ? (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            ) : (
                              <Circle className="w-3 h-3 shrink-0" />
                            )}
                            {mod.title}
                            {passed ? ` (${bestScore}%)` : ''}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Advisor-Only Private Interview Notes */}
                {advisorMode && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 no-print">
                    <Textarea
                      label="Private Advisor Interview Notes (Advisor-Only)"
                      rows={2}
                      placeholder="Interview feedback, committee impressions, recommended position..."
                      value={notesDrafts[app.id] ?? app.advisorNotes ?? ''}
                      onChange={(e) =>
                        setNotesDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                    />
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Save}
                        disabled={savingNotesId === app.id}
                        onClick={() => handleSaveAdvisorNotes(app)}
                      >
                        {savingNotesId === app.id ? 'Saving...' : 'Save Interview Notes'}
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
