import { useEffect, useState } from 'react';
import {
  UserCheck,
  Award,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Download,
  Save,
  ArrowLeft,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor, isOfficer } from '../data/constants';
import { formatDate, formatCurrency } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  PageHeader,
} from '../components/UI';

const DEGREES = [
  'None Yet',
  'Discovery FFA Degree',
  'Greenhand FFA Degree',
  'Chapter FFA Degree',
  'State FFA Degree',
  'American FFA Degree',
];

const JACKET_SIZES = [
  'Not Measured',
  '32', '34', '36', '38', '40', '42', '44', '46', '48', '50', '52',
  'Small', 'Medium', 'Large', 'XL', '2XL',
];

const DEGREE_ORDER = {
  'None Yet': 0,
  'Discovery FFA Degree': 1,
  'Greenhand FFA Degree': 2,
  'Chapter FFA Degree': 3,
  'State FFA Degree': 4,
  'American FFA Degree': 5,
};

export default function ProfilePage() {
  const { profile } = useAuth();
  const { data: users, update: updateUser } = useCollection('users');
  const { data: saeProjects } = useCollection('saeProjects');
  const { data: serviceLogs, add: addService, remove: removeService } =
    useCollection('serviceHours');
  const { data: testSubmissions } = useCollection('testSubmissions');

  const uid = profile?.uid || profile?.id;
  const advisorMode = isAdvisor(profile);

  // Students only (exclude advisors, parents, and pending accounts)
  const studentUsers = users.filter(
    (u) => u.role !== 'advisor' && u.role !== 'parent' && u.role !== 'pending'
  );

  // Advisors land directly on the Chapter Roster; clicking a student opens that student's checklist
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [degreeTab, setDegreeTab] = useState('chapter'); // 'greenhand' | 'chapter' | 'state' | 'american'
  const [savedBanner, setSavedBanner] = useState(false);

  // Active target user: either the selected student (for Advisors) or the logged-in member
  const targetUser = advisorMode
    ? studentUsers.find((u) => (u.uid || u.id) === selectedStudentId) || null
    : users.find((u) => (u.uid || u.id) === uid) || profile;

  const targetUid = targetUser?.uid || targetUser?.id;

  const [dressForm, setDressForm] = useState({
    jacketSize: 'Not Measured',
    tieOrScarf: 'Tie',
    dressStatus: 'Need to Order',
    currentDegree: 'None Yet',
    gradYear: '',
    parentName: '',
    parentEmail: '',
    parentPhone: '',
    medicalNotes: '',
  });

  useEffect(() => {
    if (targetUser) {
      setDressForm({
        jacketSize: targetUser.jacketSize || 'Not Measured',
        tieOrScarf: targetUser.tieOrScarf || 'Tie',
        dressStatus: targetUser.dressStatus || 'Need to Order',
        currentDegree: targetUser.currentDegree || 'None Yet',
        gradYear: targetUser.gradYear || '',
        parentName: targetUser.parentName || '',
        parentEmail: targetUser.parentEmail || '',
        parentPhone: targetUser.parentPhone || '',
        medicalNotes: targetUser.medicalNotes || '',
      });
    }
  }, [
    targetUid,
    targetUser?.jacketSize,
    targetUser?.tieOrScarf,
    targetUser?.dressStatus,
    targetUser?.currentDegree,
    targetUser?.gradYear,
    targetUser?.parentName,
    targetUser?.parentEmail,
    targetUser?.parentPhone,
    targetUser?.medicalNotes,
  ]);

  const [serviceForm, setServiceForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    activity: '',
    hours: '',
    notes: '',
  });

  // Live auto-tracked metrics for targetUser
  const targetSaes = saeProjects.filter((s) => s.userId === targetUid);
  const targetSaeHours = targetSaes.reduce((sum, s) => sum + (Number(s.totalHours) || 0), 0);
  const targetSaeEarnings = targetSaes.reduce((sum, s) => {
    const inc = (s.finances || [])
      .filter((f) => f.type === 'income')
      .reduce((acc, f) => acc + (Number(f.amount) || 0), 0);
    return sum + inc;
  }, 0);

  const targetServiceLogs = serviceLogs.filter((l) => l.userId === targetUid);
  const targetServiceHours = targetServiceLogs.reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
  const targetServiceActivityCount = targetServiceLogs.length;

  const targetTestSubs = testSubmissions.filter((s) => s.userId === targetUid);
  const passedGreenhandQuiz = targetTestSubs.find(
    (s) => s.passed && (s.testTitle || '').toLowerCase().includes('greenhand')
  );
  const passedChapterQuiz = targetTestSubs.find(
    (s) => s.passed && (s.testTitle || '').toLowerCase().includes('chapter')
  );

  const degreeRank = DEGREE_ORDER[targetUser?.currentDegree || 'None Yet'] || 0;
  const degreeChecks = targetUser?.degreeChecks || {};

  const toggleDegreeCheck = async (key) => {
    if (!targetUser?.id) return;
    await updateUser(targetUser.id, {
      degreeChecks: {
        ...degreeChecks,
        [key]: !degreeChecks[key],
      },
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!targetUser?.id) return;
    await updateUser(targetUser.id, dressForm);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!serviceForm.activity.trim() || !serviceForm.hours || !targetUid) return;
    await addService({
      ...serviceForm,
      hours: Number(serviceForm.hours),
      userId: targetUid,
      userName: targetUser?.name || 'Member',
    });
    setServiceForm({
      date: new Date().toISOString().slice(0, 10),
      activity: '',
      hours: '',
      notes: '',
    });
  };

  const handleExportDressCsv = () => {
    const header = [
      'Name',
      'Grad Year',
      'Current Degree',
      'Jacket Size',
      'Tie/Scarf',
      'Official Dress Status',
      'SAE Hours',
      'SAE Earnings ($)',
      'Service Hours',
    ];
    const rows = studentUsers.map((u) => {
      const uId = u.uid || u.id;
      const uSaes = saeProjects.filter((s) => s.userId === uId);
      const saeHrs = uSaes.reduce((sum, s) => sum + (Number(s.totalHours) || 0), 0);
      const saeEarn = uSaes.reduce(
        (sum, s) =>
          sum +
          (s.finances || [])
            .filter((f) => f.type === 'income')
            .reduce((a, f) => a + (Number(f.amount) || 0), 0),
        0
      );
      const srvHrs = serviceLogs
        .filter((l) => l.userId === uId)
        .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
      return [
        u.name || '',
        u.gradYear || '',
        u.currentDegree || 'None Yet',
        u.jacketSize || 'Not Measured',
        u.tieOrScarf || '',
        u.dressStatus || '',
        saeHrs.toFixed(1),
        saeEarn.toFixed(2),
        srvHrs.toFixed(1),
      ];
    });
    const csv = [header, ...rows].map((row) => row.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fryeburg-ffa-official-dress-degrees.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Official FFA Degree Checklists for targetUser
  const degreeDefinitions = {
    greenhand: {
      title: 'Greenhand FFA Degree',
      subtitle: 'First-year high school FFA members (Grades 9–12).',
      items: [
        { key: 'gh_enrolled', label: 'Enrolled in agricultural education class', auto: false },
        {
          key: 'gh_sae_plan',
          label: `Have satisfactory plans for an SAE (${targetSaes.length} SAE project${targetSaes.length === 1 ? '' : 's'} logged)`,
          auto: true,
          met: targetSaes.length > 0,
        },
        { key: 'gh_creed', label: 'Learn & explain the FFA Creed, Motto, Salute, and Mission Statement', auto: false },
        { key: 'gh_emblem', label: 'Describe and explain the FFA Emblem and Colors', auto: false },
        { key: 'gh_ethics', label: 'Demonstrate knowledge of FFA Code of Ethics & proper FFA Jacket use', auto: false },
        { key: 'gh_history', label: 'Demonstrate knowledge of FFA history, constitution/bylaws, and chapter POA', auto: false },
        {
          key: 'gh_quiz',
          label: passedGreenhandQuiz
            ? `Pass Fryeburg Academy FFA Greenhand Quiz (${passedGreenhandQuiz.percent}% — Auto-Verified from Testing Center)`
            : 'Pass Fryeburg Academy FFA Greenhand Quiz (70%+ in Testing Center)',
          auto: true,
          met: Boolean(passedGreenhandQuiz),
        },
        { key: 'gh_manual', label: 'Own or have access to the Official FFA Manual & Student Handbook', auto: false },
      ],
    },
    chapter: {
      title: 'Chapter FFA Degree',
      subtitle: 'Highest degree a chapter can bestow.',
      items: [
        {
          key: 'ch_greenhand',
          label: `Received the Greenhand FFA Degree (Current: ${targetUser?.currentDegree || 'None Yet'})`,
          auto: true,
          met: degreeRank >= 2,
        },
        { key: 'ch_180hrs', label: 'Completed 180+ hours of high school ag ed instruction & currently enrolled', auto: false },
        { key: 'ch_poa', label: 'Participated in planning & conducting at least 3 official chapter POA functions', auto: false },
        {
          key: 'ch_sae',
          label: `SAE: Earned & invested $150+ OR worked 45+ hours (Logged: ${targetSaeHours.toFixed(1)} hrs / ${formatCurrency(targetSaeEarnings)})`,
          auto: true,
          met: targetSaeHours >= 45 || targetSaeEarnings >= 150,
        },
        { key: 'ch_discussion', label: 'Effectively led a group discussion for 15 minutes', auto: false },
        { key: 'ch_parli', label: 'Demonstrated 5 procedures of parliamentary law', auto: false },
        { key: 'ch_grades', label: 'Satisfactory scholastic record & progress in FFA award programs', auto: false },
        {
          key: 'ch_service',
          label: `Completed 10+ hours of community service separate from SAE (Logged: ${targetServiceHours.toFixed(1)} / 10 hrs)`,
          auto: true,
          met: targetServiceHours >= 10,
        },
        {
          key: 'ch_quiz',
          label: passedChapterQuiz
            ? `Pass Chapter FFA Degree Quiz (${passedChapterQuiz.percent}% — Auto-Verified from Testing Center)`
            : 'Pass Chapter FFA Degree Quiz (when assigned in Testing Center)',
          auto: true,
          met: Boolean(passedChapterQuiz),
        },
      ],
    },
    state: {
      title: 'State FFA Degree (Maine FFA)',
      subtitle: 'Awarded by the Maine FFA Association at State Convention.',
      items: [
        {
          key: 'st_chapter',
          label: `Received the Chapter FFA Degree (Current: ${targetUser?.currentDegree || 'None Yet'})`,
          auto: true,
          met: degreeRank >= 3,
        },
        { key: 'st_24mo', label: 'Active FFA member for at least 2 years (24 months)', auto: false },
        { key: 'st_360hrs', label: 'Completed 2+ years (360+ hours) of high school ag ed instruction', auto: false },
        {
          key: 'st_sae',
          label: `SAE: Earned & invested $1,000+ OR worked 300+ hours (Logged: ${targetSaeHours.toFixed(1)} hrs / ${formatCurrency(targetSaeEarnings)})`,
          auto: true,
          met: targetSaeHours >= 300 || targetSaeEarnings >= 1000,
        },
        { key: 'st_parli10', label: 'Performed 10 procedures of parliamentary law', auto: false },
        { key: 'st_speech', label: 'Gave a 6-minute speech on an agriculture or FFA topic', auto: false },
        {
          key: 'st_officer',
          label: 'Served as a chapter officer, committee chair, or committee member',
          auto: isOfficer(targetUser),
          met: isOfficer(targetUser) || Boolean(degreeChecks.st_officer),
        },
        { key: 'st_above', label: 'Participated in 5+ FFA activities above the chapter level (Orono, States, Big E, etc.)', auto: false },
        {
          key: 'st_service',
          label: `Completed 25+ community service hours across 2+ activities (Logged: ${targetServiceHours.toFixed(1)} hrs / ${targetServiceActivityCount} activities)`,
          auto: true,
          met: targetServiceHours >= 25 && targetServiceActivityCount >= 2,
        },
      ],
    },
    american: {
      title: 'American FFA Degree',
      subtitle: 'Highest degree awarded by the National FFA Organization (post-high school).',
      items: [
        {
          key: 'am_state',
          label: `Received the State FFA Degree (Current: ${targetUser?.currentDegree || 'None Yet'})`,
          auto: true,
          met: degreeRank >= 4,
        },
        { key: 'am_36mo', label: 'Active FFA member for 36+ months & graduated 12+ months prior to National Convention', auto: false },
        { key: 'am_540hrs', label: 'Completed 3+ years (540+ hours) of secondary ag ed (or 2 yrs + 1 yr post-secondary)', auto: false },
        {
          key: 'am_sae',
          label: `SAE: Earned $10,000+ (invested $7,500+) OR earned $2,000+ & 2,250+ hrs (Logged: ${targetSaeHours.toFixed(1)} hrs / ${formatCurrency(targetSaeEarnings)})`,
          auto: true,
          met: targetSaeEarnings >= 10000 || (targetSaeEarnings >= 2000 && targetSaeHours >= 2250),
        },
        {
          key: 'am_service',
          label: `Completed 50+ community service hours across 3+ activities (Logged: ${targetServiceHours.toFixed(1)} hrs / ${targetServiceActivityCount} activities)`,
          auto: true,
          met: targetServiceHours >= 50 && targetServiceActivityCount >= 3,
        },
        { key: 'am_gpa', label: 'High school scholastic record of C or better', auto: false },
      ],
    },
  };

  const activeDegree = degreeDefinitions[degreeTab];
  const activeMetCount = activeDegree.items.filter((i) =>
    i.auto ? i.met : Boolean(degreeChecks[i.key])
  ).length;
  const activePct = Math.round((activeMetCount / activeDegree.items.length) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Official Dress & Degrees</Badge>}
        title={advisorMode ? 'Chapter Degrees & Official Dress Tracker' : 'Member Profile & FFA Degree Tracker'}
        subtitle={
          advisorMode
            ? 'Track every student’s Official Dress, SAE hours & earnings, Community Service hours, and Greenhand/Chapter/State/American Degree checklists.'
            : 'Track Official Dress sizes, log community service hours, and check off requirements for Greenhand, Chapter, State, and American FFA Degrees.'
        }
        actions={
          advisorMode && !selectedStudentId && (
            <Button variant="secondary" icon={Download} onClick={handleExportDressCsv}>
              Export Roster CSV
            </Button>
          )
        }
      />

      {/* ADVISOR VIEW: CHAPTER ROSTER (default when no student selected) */}
      {advisorMode && !selectedStudentId && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">
                All Chapter Members ({studentUsers.length})
              </h2>
              <p className="text-xs text-slate-500">
                Click <strong>Track Checklist</strong> on any student to view and check off their Greenhand, Chapter, State, or American FFA Degree requirements.
              </p>
            </div>
          </div>

          {studentUsers.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No student members have created accounts yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-3">Member</th>
                    <th className="py-2.5 pr-3">Current Degree</th>
                    <th className="py-2.5 pr-3">Official Dress</th>
                    <th className="py-2.5 pr-3 text-right">SAE Hrs</th>
                    <th className="py-2.5 pr-3 text-right">SAE Earnings</th>
                    <th className="py-2.5 pr-3 text-right">Service Hrs</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {studentUsers.map((u) => {
                    const uId = u.uid || u.id;
                    const uSaes = saeProjects.filter((s) => s.userId === uId);
                    const saeHrs = uSaes.reduce((sum, s) => sum + (Number(s.totalHours) || 0), 0);
                    const saeEarn = uSaes.reduce(
                      (sum, s) =>
                        sum +
                        (s.finances || [])
                          .filter((f) => f.type === 'income')
                          .reduce((a, f) => a + (Number(f.amount) || 0), 0),
                      0
                    );
                    const srvHrs = serviceLogs
                      .filter((l) => l.userId === uId)
                      .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
                    return (
                      <tr key={u.id}>
                        <td className="py-3 pr-3">
                          <div className="font-semibold">{u.name}</div>
                          <div className="text-xs text-slate-500">
                            {u.gradYear ? `Class of ${u.gradYear}` : u.email}
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-xs font-medium">
                          {u.currentDegree || 'None Yet'}
                        </td>
                        <td className="py-3 pr-3 text-xs">
                          <div>
                            {u.jacketSize || '—'} {u.tieOrScarf ? `(${u.tieOrScarf})` : ''}
                          </div>
                          <Badge tone={u.dressStatus === 'Have Own' ? 'green' : 'gold'} className="mt-0.5">
                            {u.dressStatus || 'Not Set'}
                          </Badge>
                        </td>
                        <td className="py-3 pr-3 text-right font-semibold">{saeHrs.toFixed(1)}</td>
                        <td className="py-3 pr-3 text-right font-semibold">
                          {formatCurrency(saeEarn)}
                        </td>
                        <td className="py-3 pr-3 text-right font-semibold">{srvHrs.toFixed(1)}</td>
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            icon={ClipboardList}
                            onClick={() => setSelectedStudentId(uId)}
                          >
                            Track Checklist
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* MEMBER VIEW OR ADVISOR INSPECTING A SPECIFIC STUDENT */}
      {targetUser && (!advisorMode || selectedStudentId) && (
        <div className="space-y-6">
          {advisorMode && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={ArrowLeft}
                  onClick={() => setSelectedStudentId(null)}
                >
                  Back to Roster
                </Button>
                <div>
                  <p className="text-xs uppercase font-bold text-ffa-blue dark:text-blue-300">
                    Advisor Tracking Student
                  </p>
                  <p className="font-bold text-sm">{targetUser.name}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Switch Student:
                </span>
                <select
                  value={selectedStudentId || ''}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
                >
                  {studentUsers.map((u) => (
                    <option key={u.id} value={u.uid || u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Official Dress & Degree Form */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
                  Official Dress & Degree
                </h2>
                {savedBanner && <Badge tone="green">Saved!</Badge>}
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-3">
                <Select
                  label="Current FFA Degree"
                  value={dressForm.currentDegree}
                  onChange={(e) => setDressForm({ ...dressForm, currentDegree: e.target.value })}
                >
                  {DEGREES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Graduation Year"
                  placeholder="e.g., 2028"
                  value={dressForm.gradYear}
                  onChange={(e) => setDressForm({ ...dressForm, gradYear: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    label="FFA Jacket Size"
                    value={dressForm.jacketSize}
                    onChange={(e) => setDressForm({ ...dressForm, jacketSize: e.target.value })}
                  >
                    {JACKET_SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Tie or Scarf"
                    value={dressForm.tieOrScarf}
                    onChange={(e) => setDressForm({ ...dressForm, tieOrScarf: e.target.value })}
                  >
                    <option value="Tie">Official FFA Tie</option>
                    <option value="Scarf">Official FFA Scarf</option>
                  </Select>
                </div>

                <Select
                  label="Official Dress Status"
                  value={dressForm.dressStatus}
                  onChange={(e) => setDressForm({ ...dressForm, dressStatus: e.target.value })}
                >
                  <option value="Have Own">Has own Official Dress</option>
                  <option value="Borrowing from Chapter">Borrowing from Chapter</option>
                  <option value="Need to Order">Needs to order FFA Jacket / Tie / Scarf</option>
                </Select>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Parent / Guardian & Emergency Contact
                  </p>
                  <Input
                    label="Parent / Guardian Name"
                    placeholder="e.g., Jane Smith"
                    value={dressForm.parentName}
                    onChange={(e) => setDressForm({ ...dressForm, parentName: e.target.value })}
                  />
                  <Input
                    label="Parent Email"
                    type="email"
                    placeholder="parent@example.com"
                    value={dressForm.parentEmail}
                    onChange={(e) => setDressForm({ ...dressForm, parentEmail: e.target.value })}
                  />
                  <Input
                    label="Emergency Phone"
                    placeholder="(207) 555-0199"
                    value={dressForm.parentPhone}
                    onChange={(e) => setDressForm({ ...dressForm, parentPhone: e.target.value })}
                  />
                  <Input
                    label="Allergies / Dietary Notes (optional)"
                    placeholder="e.g., Peanut allergy, Vegetarian"
                    value={dressForm.medicalNotes}
                    onChange={(e) => setDressForm({ ...dressForm, medicalNotes: e.target.value })}
                  />
                </div>

                <Button type="submit" icon={Save} className="w-full">
                  Save {advisorMode ? `${targetUser.name.split(' ')[0]}’s` : ''} Profile
                </Button>
              </form>
            </Card>

            {/* Interactive FFA Degree Checklist */}
            <Card className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Award className="w-5 h-5 text-ffa-gold-dark dark:text-ffa-gold" />
                  {advisorMode ? `${targetUser.name} — Degree Checklists` : 'FFA Degree Checklists'}
                </h2>
                <Badge tone={activePct === 100 ? 'green' : 'blue'}>
                  {activeMetCount} / {activeDegree.items.length} ({activePct}%)
                </Badge>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'greenhand', label: 'Greenhand' },
                  { id: 'chapter', label: 'Chapter' },
                  { id: 'state', label: 'State (Maine)' },
                  { id: 'american', label: 'American' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDegreeTab(d.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      degreeTab === d.id
                        ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-ffa-gold transition-all"
                  style={{ width: `${activePct}%` }}
                />
              </div>

              <p className="text-xs text-slate-500">{activeDegree.subtitle}</p>

              <div className="space-y-2">
                {activeDegree.items.map((item) => {
                  const checked = item.auto ? item.met : Boolean(degreeChecks[item.key]);
                  if (item.auto) {
                    return (
                      <div
                        key={item.key}
                        className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-sm"
                      >
                        {checked ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300 mt-0.5 shrink-0" />
                        )}
                        <div className="flex-1">
                          <span className={checked ? 'font-medium' : 'text-slate-600 dark:text-slate-400'}>
                            {item.label}
                          </span>
                          <span className="ml-2 text-[10px] uppercase font-bold text-ffa-blue dark:text-ffa-gold">
                            Auto-Tracked
                          </span>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <label
                      key={item.key}
                      className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40 text-sm cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDegreeCheck(item.key)}
                        className="mt-1 accent-ffa-blue dark:accent-ffa-gold"
                      />
                      <span className={checked ? 'line-through text-slate-400' : ''}>
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Community Service Hours Log */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">
                  {advisorMode
                    ? `${targetUser.name}’s Community Service Hours`
                    : 'Community Service Hours Log'}
                </h2>
                <p className="text-xs text-slate-500">
                  Tracked separately from SAE hours (automatically updates Chapter, State, and American Degree checklists!).
                </p>
              </div>
              <Badge tone="green">{targetServiceHours.toFixed(1)} Total Service Hours</Badge>
            </div>

            {!advisorMode && (
              <form
                onSubmit={handleAddService}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              >
                <Input
                  label="Date"
                  type="date"
                  value={serviceForm.date}
                  onChange={(e) => setServiceForm({ ...serviceForm, date: e.target.value })}
                  required
                />
                <div className="lg:col-span-2">
                  <Input
                    label="Service Activity"
                    placeholder="e.g., Food Pantry Greenhouse Harvest"
                    value={serviceForm.activity}
                    onChange={(e) => setServiceForm({ ...serviceForm, activity: e.target.value })}
                    required
                  />
                </div>
                <Input
                  label="Hours"
                  type="number"
                  step="0.5"
                  min="0.5"
                  placeholder="2.0"
                  value={serviceForm.hours}
                  onChange={(e) => setServiceForm({ ...serviceForm, hours: e.target.value })}
                  required
                />
                <Button type="submit" icon={Plus}>
                  Log Hours
                </Button>
              </form>
            )}

            {targetServiceLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No community service hours logged yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
                {targetServiceLogs.map((l) => (
                  <div key={l.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm">{l.activity}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(l.date)} · {l.hours} hrs {l.notes ? `· ${l.notes}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => removeService(l.id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
