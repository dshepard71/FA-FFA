import { useState } from 'react';
import {
  CalendarRange,
  Plus,
  Trash2,
  Sparkles,
  Printer,
  Edit3,
  CheckCircle2,
  Circle,
  Copy,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import {
  POA_DIVISIONS,
  POA_QUALITY_STANDARDS,
  DEFAULT_SCHOOL_YEAR,
  SCHOOL_YEAR_OPTIONS,
  getNextSchoolYear,
  hasAnyOfficerPosition,
} from '../data/constants';
import { FRYEBURG_2026_2027_POA, SAMPLE_POA_ACTIVITIES } from '../data/poaSampleSeed';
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

export default function POAPage() {
  const { profile } = useAuth();
  const { data: activities, add, update, remove } = useCollection('poaActivities');
  const { data: settingsDocs } = useCollection('chapterSettings');
  const { add: addCalendarEvent } = useCollection('calendarEvents');
  const canManage = hasAnyOfficerPosition(profile, ['president', 'vice_president']);

  const settings = settingsDocs.find((d) => d.id === 'main') || settingsDocs[0] || {};
  const activeSchoolYear = settings.activeSchoolYear || DEFAULT_SCHOOL_YEAR;
  const chapterTheme = settings.poaTheme || 'Let your learning lead to action.';

  const [selectedYear, setSelectedYear] = useState('');
  const viewingYear = selectedYear || activeSchoolYear;
  const [showTracker, setShowTracker] = useState(true);
  const [divisionFilter, setDivisionFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [form, setForm] = useState({
    title: '',
    schoolYear: DEFAULT_SCHOOL_YEAR,
    division: 'Growing Leaders',
    qualityStandard: 'Leadership',
    committee: '',
    lead: profile?.role === 'advisor' ? 'Advisor' : profile?.name || '',
    targetDate: '',
    budget: '',
    notes: '',
    smartGoalsText: '',
    actionStepsText: '',
    evaluation: '',
  });

  // Collect all known years (active + options + any year present on existing activities)
  const yearOptions = Array.from(
    new Set([
      ...SCHOOL_YEAR_OPTIONS,
      activeSchoolYear,
      ...activities.map((a) => a.schoolYear || DEFAULT_SCHOOL_YEAR),
    ])
  ).sort();

  const yearActivities = activities.filter(
    (a) => (a.schoolYear || DEFAULT_SCHOOL_YEAR) === viewingYear
  );

  const filtered =
    divisionFilter === 'All'
      ? yearActivities
      : yearActivities.filter((a) => a.division === divisionFilter);

  // Coverage stats for the 15 National FFA Quality Standards
  const normalizeStd = (s = '') => s.trim().toLowerCase();
  const coverageByDivision = POA_DIVISIONS.map((div) => {
    const standards = POA_QUALITY_STANDARDS[div.id] || [];
    const divActivities = yearActivities.filter((a) => a.division === div.id);
    const items = standards.map((std) => {
      const matches = divActivities.filter(
        (a) => normalizeStd(a.qualityStandard) === normalizeStd(std)
      );
      return { name: std, count: matches.length, covered: matches.length > 0 };
    });
    return {
      division: div.id,
      color: div.color,
      items,
      coveredCount: items.filter((i) => i.covered).length,
      totalCount: items.length,
    };
  });
  const totalCoveredStandards = coverageByDivision.reduce((acc, d) => acc + d.coveredCount, 0);
  const totalStandards = coverageByDivision.reduce((acc, d) => acc + d.totalCount, 0);

  const startNewForStandard = (division, qualityStandard) => {
    setEditingId(null);
    setForm({
      title: '',
      schoolYear: viewingYear,
      division,
      qualityStandard,
      committee: '',
      lead: profile?.role === 'advisor' ? 'Advisor' : profile?.name || '',
      targetDate: '',
      budget: '',
      notes: '',
      smartGoalsText: '',
      actionStepsText: '',
      evaluation: '',
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    const stepsLines = Array.isArray(item.actionSteps)
      ? item.actionSteps.map((s) => (typeof s === 'string' ? s : s.text || '')).filter(Boolean)
      : [];
    setForm({
      title: item.title || '',
      schoolYear: item.schoolYear || DEFAULT_SCHOOL_YEAR,
      division: item.division || 'Growing Leaders',
      qualityStandard: item.qualityStandard || '',
      committee: item.committee || '',
      lead: item.lead || '',
      targetDate: item.targetDate || '',
      budget: item.budget || '',
      notes: item.notes || '',
      smartGoalsText: Array.isArray(item.smartGoals) ? item.smartGoals.join('\n') : '',
      actionStepsText: stepsLines.join('\n'),
      evaluation: item.evaluation || '',
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      title: '',
      schoolYear: viewingYear,
      division: 'Growing Leaders',
      qualityStandard: 'Leadership',
      committee: '',
      lead: profile?.role === 'advisor' ? 'Advisor' : profile?.name || '',
      targetDate: '',
      budget: '',
      notes: '',
      smartGoalsText: '',
      actionStepsText: '',
      evaluation: '',
    });
    setShowForm(false);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const smartGoals = form.smartGoalsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const existingItem = editingId ? activities.find((a) => a.id === editingId) : null;
    const existingDoneMap = new Map(
      (Array.isArray(existingItem?.actionSteps) ? existingItem.actionSteps : []).map((s) => [
        typeof s === 'string' ? s : s.text,
        typeof s === 'string' ? false : Boolean(s.done),
      ])
    );
    const actionSteps = form.actionStepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text) => ({ text, done: existingDoneMap.get(text) || false }));

    const payload = {
      title: form.title,
      schoolYear: form.schoolYear || viewingYear,
      division: form.division,
      qualityStandard: form.qualityStandard,
      committee: form.committee,
      lead: form.lead,
      targetDate: form.targetDate,
      budget: form.budget,
      notes: form.notes,
      smartGoals,
      actionSteps,
      evaluation: form.evaluation.trim(),
    };
    if (editingId) {
      await update(editingId, payload);
    } else {
      await add({
        ...payload,
        status: 'planned',
        progress: 0,
      });
    }
    resetForm();
  };

  const handleToggleActionStep = async (item, stepIdx) => {
    if (!canManage) return;
    const currentSteps = (Array.isArray(item.actionSteps) ? item.actionSteps : []).map((s) =>
      typeof s === 'string' ? { text: s, done: false } : { ...s }
    );
    if (!currentSteps[stepIdx]) return;
    currentSteps[stepIdx].done = !currentSteps[stepIdx].done;
    await update(item.id, { actionSteps: currentSteps });
  };

  const handleCopyToNextYear = async (item) => {
    const nextYr = getNextSchoolYear(item.schoolYear || viewingYear);
    if (
      !window.confirm(
        `Copy "${item.title}" to the ${nextYr} Program of Activities (resetting progress to 0% and unchecking action steps)?`
      )
    ) {
      return;
    }
    const resetSteps = (Array.isArray(item.actionSteps) ? item.actionSteps : []).map((s) => ({
      text: typeof s === 'string' ? s : s.text,
      done: false,
    }));
    await add({
      title: item.title,
      schoolYear: nextYr,
      division: item.division || 'Growing Leaders',
      qualityStandard: item.qualityStandard || '',
      committee: item.committee || '',
      lead: item.lead || '',
      targetDate: '',
      budget: item.budget || '',
      notes: item.notes || '',
      smartGoals: Array.isArray(item.smartGoals) ? item.smartGoals : [],
      actionSteps: resetSteps,
      evaluation: '',
      status: 'planned',
      progress: 0,
    });
    alert(`Copied "${item.title}" to ${nextYr}!`);
  };

  const handleSendToCalendar = async (item) => {
    if (!item.targetDate) {
      alert('Set a Target Date on this POA activity first to add it to the Chapter Calendar.');
      return;
    }
    if (!window.confirm(`Add "${item.title}" (${formatDate(item.targetDate)}) to the Chapter Calendar?`)) {
      return;
    }
    await addCalendarEvent({
      title: item.title,
      date: item.targetDate,
      time: '',
      location: item.committee ? `POA: ${item.committee}` : 'Fryeburg Academy FFA',
      category: 'Chapter Event',
      notes: item.notes || `POA Activity (${item.division}${item.qualityStandard ? ` — ${item.qualityStandard}` : ''})`,
      publicVisible: true,
    });
    alert(`Added "${item.title}" to the Chapter Calendar!`);
  };

  const handleLoadFryeburgPOA = async () => {
    if (
      !window.confirm(
        `Load the Fryeburg Academy FFA Program of Activities (9 chapter activities) into ${viewingYear}?`
      )
    ) {
      return;
    }
    setLoadingSample(true);
    try {
      const existingTitles = new Set(yearActivities.map((a) => a.title?.toLowerCase()));
      for (const item of FRYEBURG_2026_2027_POA) {
        if (!existingTitles.has(item.title.toLowerCase())) {
          await add({ ...item, schoolYear: viewingYear });
        }
      }
    } finally {
      setLoadingSample(false);
    }
  };

  const handleLoadSamplePOA = async () => {
    if (
      !window.confirm(
        `Load all 15 sample POA activities (covering every FFA Quality Standard across all 3 divisions) into ${viewingYear}? You can edit or delete any of them afterward.`
      )
    ) {
      return;
    }
    setLoadingSample(true);
    try {
      const existingTitles = new Set(yearActivities.map((a) => a.title?.toLowerCase()));
      for (const item of SAMPLE_POA_ACTIVITIES) {
        if (!existingTitles.has(item.title.toLowerCase())) {
          await add({ ...item, schoolYear: viewingYear });
        }
      }
    } finally {
      setLoadingSample(false);
    }
  };

  const statusTone = (status) => {
    if (status === 'completed') return 'green';
    if (status === 'in_progress') return 'gold';
    return 'blue';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">
              {viewingYear} Theme: “{chapterTheme}”
            </Badge>
            {viewingYear !== activeSchoolYear && <Badge tone="amber">Viewing Archive / Other Year</Badge>}
          </div>
        }
        title="Program of Activities (POA)"
        subtitle="Fryeburg Academy FFA goals organized across Growing Leaders, Building Communities, and Strengthening Agriculture."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={viewingYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Select School Year"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                  {yr === activeSchoolYear ? ' (Active)' : ''}
                </option>
              ))}
            </select>
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print POA
            </Button>
            {canManage && (
              <>
                <Button
                  variant="gold"
                  icon={Sparkles}
                  onClick={handleLoadFryeburgPOA}
                  disabled={loadingSample}
                >
                  {loadingSample ? 'Loading...' : 'Load Fryeburg POA'}
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleLoadSamplePOA}
                  disabled={loadingSample}
                >
                  Load National Sample
                </Button>
                <Button
                  icon={Plus}
                  onClick={() => {
                    if (showForm) {
                      resetForm();
                    } else {
                      setEditingId(null);
                      setForm((prev) => ({ ...prev, schoolYear: viewingYear }));
                      setShowForm(true);
                    }
                  }}
                >
                  {showForm ? 'Close Form' : 'Add POA Activity'}
                </Button>
              </>
            )}
          </div>
        }
      />

      {/* 15 National FFA Quality Standards Coverage Tracker */}
      <Card className="space-y-3 border-blue-200 dark:border-blue-900/70 bg-blue-50/40 dark:bg-blue-950/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-ffa-blue dark:text-ffa-gold">
                National FFA 15 Quality Standards Tracker ({viewingYear})
              </h2>
              <Badge tone={totalCoveredStandards === totalStandards ? 'green' : 'gold'}>
                {totalCoveredStandards} / {totalStandards} Covered
              </Badge>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {totalCoveredStandards === totalStandards
                ? 'All 15 National FFA Quality Standards are covered for this school year!'
                : `${totalStandards - totalCoveredStandards} Quality Standard${totalStandards - totalCoveredStandards === 1 ? '' : 's'} still needed.${canManage ? ' Click any open standard below to add an activity for it.' : ''}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowTracker((s) => !s)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline cursor-pointer no-print"
          >
            {showTracker ? 'Hide Details' : 'Show All 15'}
            {showTracker ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="w-full h-2 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${Math.round((totalCoveredStandards / Math.max(1, totalStandards)) * 100)}%` }}
          />
        </div>

        {showTracker && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {coverageByDivision.map((div) => (
              <div
                key={div.division}
                className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {div.division}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {div.coveredCount}/{div.totalCount}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {div.items.map((std) =>
                    std.covered ? (
                      <span
                        key={std.name}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                      >
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        {std.name}
                        {std.count > 1 ? ` (${std.count})` : ''}
                      </span>
                    ) : canManage ? (
                      <button
                        key={std.name}
                        type="button"
                        onClick={() => startNewForStandard(div.division, std.name)}
                        title={`Add a POA activity for ${std.name}`}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-dashed border-amber-400 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3 h-3 shrink-0" />
                        {std.name}
                      </button>
                    ) : (
                      <span
                        key={std.name}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                      >
                        <Circle className="w-3 h-3 shrink-0" />
                        {std.name}
                      </span>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {showForm && canManage && (
        <Card className="no-print">
          <h2 className="text-base font-bold mb-4">
            {editingId ? 'Edit POA Activity' : 'New POA Activity'}
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Activity Title"
                placeholder="e.g., Spring Plant Sale & Community Day"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <Select
                label="School Year"
                value={form.schoolYear || viewingYear}
                onChange={(e) => setForm({ ...form, schoolYear: e.target.value })}
              >
                {yearOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </Select>
              <Select
                label="POA Division"
                value={form.division}
                onChange={(e) => {
                  const nextDiv = e.target.value;
                  const firstStd = (POA_QUALITY_STANDARDS[nextDiv] || [])[0] || '';
                  setForm({ ...form, division: nextDiv, qualityStandard: firstStd });
                }}
              >
                {POA_DIVISIONS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id}
                  </option>
                ))}
              </Select>
              <Select
                label="National FFA Quality Standard"
                value={form.qualityStandard}
                onChange={(e) => setForm({ ...form, qualityStandard: e.target.value })}
              >
                <option value="">Select Quality Standard...</option>
                {(POA_QUALITY_STANDARDS[form.division] || []).map((std) => (
                  <option key={std} value={std}>
                    {std}
                  </option>
                ))}
                {form.qualityStandard &&
                  !(POA_QUALITY_STANDARDS[form.division] || []).includes(form.qualityStandard) && (
                    <option value={form.qualityStandard}>{form.qualityStandard}</option>
                  )}
              </Select>
              <Input
                label="Committee"
                placeholder="e.g., Community Service"
                value={form.committee}
                onChange={(e) => setForm({ ...form, committee: e.target.value })}
              />
              <Input
                label="Lead / Chair"
                value={form.lead}
                onChange={(e) => setForm({ ...form, lead: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2 md:col-span-3">
                <Input
                  label="Target Date"
                  type="date"
                  value={form.targetDate}
                  onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                />
                <Input
                  label="Est. Budget"
                  placeholder="$150"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                />
              </div>
            </div>
            <Textarea
              label="Activity Description"
              placeholder="Overview of the activity, volunteers needed, and impact..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Textarea
                label="SMART Goals (one per line)"
                rows={3}
                placeholder="Goal #1: ...&#10;Goal #2: ...&#10;Goal #3: ..."
                value={form.smartGoalsText}
                onChange={(e) => setForm({ ...form, smartGoalsText: e.target.value })}
              />
              <Textarea
                label="Action Steps / Plan of Action (one per line)"
                rows={3}
                placeholder="Reserve venue & date&#10;Create flyers & parent sign-up&#10;Confirm volunteers & supplies"
                value={form.actionStepsText}
                onChange={(e) => setForm({ ...form, actionStepsText: e.target.value })}
              />
            </div>
            <Textarea
              label="Results & Post-Event Evaluation (Optional — for NCA & next year’s officers)"
              rows={2}
              placeholder="Attendance count, funds raised, hours served, and what to improve next year..."
              value={form.evaluation}
              onChange={(e) => setForm({ ...form, evaluation: e.target.value })}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit">{editingId ? 'Save Changes' : 'Save Activity'}</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Division Filter Tabs */}
      <div className="flex flex-wrap gap-2 no-print">
        {['All', ...POA_DIVISIONS.map((d) => d.id)].map((div) => (
          <button
            key={div}
            onClick={() => setDivisionFilter(div)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              divisionFilter === div
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {div}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title="No POA activities in this division yet"
          description="Click 'Load Sample POA' above to start with 15 National POA template activities, or add your own!"
          action={
            canManage && (
              <Button icon={Sparkles} onClick={handleLoadSamplePOA}>
                Load Sample POA (15 Activities)
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <Card key={item.id} className="print-sheet flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="blue">{item.division}</Badge>
                    {item.qualityStandard && <Badge tone="slate">{item.qualityStandard}</Badge>}
                  </div>
                  <Badge tone={statusTone(item.status)}>
                    {item.status === 'in_progress'
                      ? 'In Progress'
                      : item.status === 'completed'
                      ? 'Completed'
                      : 'Planned'}
                  </Badge>
                </div>

                <div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.committee ? `${item.committee} · ` : ''}
                    Lead: {item.lead || 'Unassigned'}
                    {item.targetDate ? ` · Target: ${formatDate(item.targetDate)}` : ''}
                    {item.budget ? ` · Budget: ${item.budget}` : ''}
                  </p>
                </div>

                {item.notes && (
                  <p className="text-sm text-slate-600 dark:text-slate-300">{item.notes}</p>
                )}

                {Array.isArray(item.smartGoals) && item.smartGoals.length > 0 && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-ffa-blue dark:text-ffa-gold">
                      SMART Goals
                    </span>
                    <ul className="text-xs text-slate-600 dark:text-slate-300 list-disc pl-4 space-y-1">
                      {item.smartGoals.map((g, idx) => (
                        <li key={idx}>{g}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {Array.isArray(item.actionSteps) && item.actionSteps.length > 0 && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      Action Steps (
                      {item.actionSteps.filter((s) => typeof s === 'object' && s.done).length}/
                      {item.actionSteps.length})
                    </span>
                    <ul className="space-y-1">
                      {item.actionSteps.map((step, idx) => {
                        const text = typeof step === 'string' ? step : step.text;
                        const done = typeof step === 'object' && Boolean(step.done);
                        return (
                          <li key={idx} className="flex items-start gap-2 text-xs">
                            <button
                              type="button"
                              disabled={!canManage}
                              onClick={() => handleToggleActionStep(item, idx)}
                              className={`mt-0.5 shrink-0 ${canManage ? 'cursor-pointer' : 'cursor-default'}`}
                            >
                              {done ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-slate-400" />
                              )}
                            </button>
                            <span
                              className={
                                done
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-700 dark:text-slate-200'
                              }
                            >
                              {text}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {item.evaluation && (
                  <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900 space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                      Results &amp; Evaluation
                    </span>
                    <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line">
                      {item.evaluation}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Progress</span>
                  <span>{item.progress || 0}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-ffa-gold transition-all"
                    style={{ width: `${item.progress || 0}%` }}
                  />
                </div>

                {canManage && (
                  <div className="flex items-center justify-between gap-2 pt-2 no-print">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={item.progress || 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        update(item.id, {
                          progress: val,
                          status: val === 100 ? 'completed' : val > 0 ? 'in_progress' : 'planned',
                        });
                      }}
                      className="flex-1 accent-ffa-blue dark:accent-ffa-gold cursor-pointer"
                    />
                    {item.targetDate && (
                      <button
                        onClick={() => handleSendToCalendar(item)}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                        title="Add target date to Chapter Calendar"
                      >
                        <CalendarPlus className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleCopyToNextYear(item)}
                      className="p-1.5 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                      title={`Copy to ${getNextSchoolYear(item.schoolYear || viewingYear)} POA`}
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => startEdit(item)}
                      className="p-1.5 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                      title="Edit activity"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => remove(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      title="Delete activity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
