import { useState } from 'react';
import {
  Sprout,
  Plus,
  Clock,
  Paperclip,
  Trash2,
  Printer,
  DollarSign,
  BookOpen,
  ArrowLeft,
  ExternalLink,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { SAE_TYPES, isAdvisor } from '../data/constants';
import { formatDate, formatCurrency, getDisplayImageUrl } from '../utils/format';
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

export default function SaePage() {
  const { profile } = useAuth();
  const { data: projects, add, update, remove } = useCollection('saeProjects');
  const { data: users } = useCollection('users');
  const resolveName = (uId, fallback) =>
    users.find((u) => (u.uid || u.id) === uId)?.name || fallback;

  const uid = profile?.uid || profile?.id;
  const advisorMode = isAdvisor(profile);
  const [studentFilter, setStudentFilter] = useState('All');
  const [showAetGuide, setShowAetGuide] = useState(false);
  const [notebookProjectId, setNotebookProjectId] = useState(null);

  const studentUsers = users.filter((u) => u.role !== 'advisor');

  const visibleProjects = advisorMode
    ? studentFilter === 'All'
      ? projects
      : projects.filter((p) => p.userId === studentFilter)
    : projects.filter((p) => p.userId === uid);

  const [showNewForm, setShowNewForm] = useState(false);
  const [newProject, setNewProject] = useState({
    title: '',
    type: SAE_TYPES[0],
    startDate: new Date().toISOString().slice(0, 10),
    supervisor: '',
    description: '',
    goals: '',
    skills: '',
  });

  const [activeLogProjectId, setActiveLogProjectId] = useState(null);
  const [entryForm, setEntryForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    hours: '',
    summary: '',
    attachment: null,
  });

  const [activeFinanceProjectId, setActiveFinanceProjectId] = useState(null);
  const [finForm, setFinForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'income',
    description: '',
    amount: '',
  });

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProject.title.trim()) return;
    await add({
      ...newProject,
      userId: uid,
      userName: profile?.name || 'Member',
      totalHours: 0,
      entries: [],
      finances: [],
    });
    setNewProject({
      title: '',
      type: SAE_TYPES[0],
      startDate: new Date().toISOString().slice(0, 10),
      supervisor: '',
      description: '',
      goals: '',
      skills: '',
    });
    setShowNewForm(false);
  };

  const handleAddEntry = async (e, project) => {
    e.preventDefault();
    const hrs = Number(entryForm.hours) || 0;
    const entry = {
      id: `entry_${Date.now()}`,
      date: entryForm.date,
      hours: hrs,
      summary: entryForm.summary.trim(),
      attachment: entryForm.attachment,
    };
    const nextEntries = [entry, ...(project.entries || [])];
    const nextHours = nextEntries.reduce((sum, item) => sum + (Number(item.hours) || 0), 0);
    await update(project.id, {
      entries: nextEntries,
      totalHours: nextHours,
    });
    setEntryForm({
      date: new Date().toISOString().slice(0, 10),
      hours: '',
      summary: '',
      attachment: null,
    });
    setActiveLogProjectId(null);
  };

  const handleAddFinance = async (e, project) => {
    e.preventDefault();
    if (!finForm.description.trim() || !finForm.amount) return;
    const item = {
      id: `fin_${Date.now()}`,
      date: finForm.date,
      type: finForm.type,
      description: finForm.description.trim(),
      amount: Number(finForm.amount),
    };
    const nextFin = [item, ...(project.finances || [])];
    await update(project.id, { finances: nextFin });
    setFinForm({
      date: new Date().toISOString().slice(0, 10),
      type: 'income',
      description: '',
      amount: '',
    });
    setActiveFinanceProjectId(null);
  };

  const getFinanceStats = (project) => {
    const fin = project.finances || [];
    const income = fin.filter((f) => f.type === 'income').reduce((s, f) => s + (Number(f.amount) || 0), 0);
    const expense = fin.filter((f) => f.type === 'expense').reduce((s, f) => s + (Number(f.amount) || 0), 0);
    return { income, expense, net: income - expense };
  };

  // Dedicated Printable SAE Notebook View
  const notebookProject = projects.find((p) => p.id === notebookProjectId);
  if (notebookProject) {
    const stats = getFinanceStats(notebookProject);
    const photoEntries = (notebookProject.entries || []).filter((e) =>
      Boolean(getDisplayImageUrl(e.attachment))
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 no-print">
          <Button
            variant="secondary"
            icon={ArrowLeft}
            onClick={() => setNotebookProjectId(null)}
          >
            Back to SAE Tracker
          </Button>
          <Button icon={Printer} onClick={() => window.print()}>
            Print / Save SAE Notebook PDF
          </Button>
        </div>

        <Card className="print-sheet space-y-6">
          {/* Cover Header */}
          <div className="text-center border-b-2 border-ffa-blue pb-5">
            <p className="text-xs font-bold uppercase tracking-widest text-ffa-blue dark:text-ffa-gold">
              Fryeburg Academy FFA Chapter — Official SAE Record Book
            </p>
            <h1 className="text-3xl font-extrabold mt-1">{notebookProject.title}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Student: <strong>{resolveName(notebookProject.userId, notebookProject.userName)}</strong> · Type:{' '}
              <strong>{notebookProject.type}</strong>
              {notebookProject.startDate ? ` · Started: ${formatDate(notebookProject.startDate)}` : ''}
            </p>
            {notebookProject.supervisor && (
              <p className="text-xs text-slate-500 mt-0.5">
                Supervisor / Mentor: {notebookProject.supervisor}
              </p>
            )}
          </div>

          {/* Summary Totals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <p className="text-xs text-slate-500">Total Hours</p>
              <p className="text-xl font-extrabold text-ffa-blue dark:text-ffa-gold">
                {(Number(notebookProject.totalHours) || 0).toFixed(1)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
              <p className="text-xs text-emerald-700 dark:text-emerald-300">SAE Income</p>
              <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                {formatCurrency(stats.income)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900">
              <p className="text-xs text-red-700 dark:text-red-300">SAE Expenses</p>
              <p className="text-xl font-extrabold text-red-700 dark:text-red-300">
                {formatCurrency(stats.expense)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <p className="text-xs text-ffa-blue dark:text-blue-300">Net SAE Earnings</p>
              <p className="text-xl font-extrabold text-ffa-blue dark:text-ffa-gold">
                {formatCurrency(stats.net)}
              </p>
            </div>
          </div>

          {/* Plan, Goals & Skills */}
          <div className="space-y-3 text-sm">
            {notebookProject.description && (
              <div>
                <h2 className="font-bold text-ffa-blue dark:text-ffa-gold uppercase text-xs tracking-wider">
                  Project Description
                </h2>
                <p className="mt-1 whitespace-pre-line">{notebookProject.description}</p>
              </div>
            )}
            {notebookProject.goals && (
              <div>
                <h2 className="font-bold text-ffa-blue dark:text-ffa-gold uppercase text-xs tracking-wider">
                  SAE Goals
                </h2>
                <p className="mt-1 whitespace-pre-line">{notebookProject.goals}</p>
              </div>
            )}
            {notebookProject.skills && (
              <div>
                <h2 className="font-bold text-ffa-blue dark:text-ffa-gold uppercase text-xs tracking-wider">
                  Skills & Competencies Learned
                </h2>
                <p className="mt-1 whitespace-pre-line">{notebookProject.skills}</p>
              </div>
            )}
          </div>

          {/* Financial Ledger Table */}
          <div className="space-y-2">
            <h2 className="font-bold text-ffa-blue dark:text-ffa-gold uppercase text-xs tracking-wider">
              SAE Financial Record ({(notebookProject.finances || []).length} entries)
            </h2>
            {(notebookProject.finances || []).length === 0 ? (
              <p className="text-xs text-slate-500">No financial entries recorded.</p>
            ) : (
              <table className="w-full text-xs border border-slate-300 dark:border-slate-700">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800">
                    <th className="p-2 border border-slate-300 dark:border-slate-700 text-left">Date</th>
                    <th className="p-2 border border-slate-300 dark:border-slate-700 text-left">Description</th>
                    <th className="p-2 border border-slate-300 dark:border-slate-700 text-right">Income</th>
                    <th className="p-2 border border-slate-300 dark:border-slate-700 text-right">Expense</th>
                  </tr>
                </thead>
                <tbody>
                  {(notebookProject.finances || []).map((f) => (
                    <tr key={f.id}>
                      <td className="p-2 border border-slate-300 dark:border-slate-700">{formatDate(f.date)}</td>
                      <td className="p-2 border border-slate-300 dark:border-slate-700">{f.description}</td>
                      <td className="p-2 border border-slate-300 dark:border-slate-700 text-right">
                        {f.type === 'income' ? formatCurrency(f.amount) : ''}
                      </td>
                      <td className="p-2 border border-slate-300 dark:border-slate-700 text-right">
                        {f.type === 'expense' ? formatCurrency(f.amount) : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Chronological Journal & Hours Table */}
          <div className="space-y-2">
            <h2 className="font-bold text-ffa-blue dark:text-ffa-gold uppercase text-xs tracking-wider">
              Hours & Journal Log ({(notebookProject.entries || []).length} entries)
            </h2>
            {(notebookProject.entries || []).length === 0 ? (
              <p className="text-xs text-slate-500">No journal entries logged yet.</p>
            ) : (
              <table className="w-full text-xs border border-slate-300 dark:border-slate-700">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800">
                    <th className="p-2 border border-slate-300 dark:border-slate-700 text-left">Date</th>
                    <th className="p-2 border border-slate-300 dark:border-slate-700 text-left">Activity / Reflection</th>
                    <th className="p-2 border border-slate-300 dark:border-slate-700 text-right">Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {(notebookProject.entries || []).map((e) => (
                    <tr key={e.id}>
                      <td className="p-2 border border-slate-300 dark:border-slate-700 whitespace-nowrap">
                        {formatDate(e.date)}
                      </td>
                      <td className="p-2 border border-slate-300 dark:border-slate-700">{e.summary}</td>
                      <td className="p-2 border border-slate-300 dark:border-slate-700 text-right font-semibold">
                        {e.hours}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Photo Documentation */}
          {photoEntries.length > 0 && (
            <div className="space-y-2">
              <h2 className="font-bold text-ffa-blue dark:text-ffa-gold uppercase text-xs tracking-wider">
                Photo Documentation
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photoEntries.map((e) => (
                  <div key={e.id} className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                    <img
                      src={getDisplayImageUrl(e.attachment)}
                      alt={e.summary}
                      className="w-full h-36 object-cover"
                    />
                    <p className="p-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                      {formatDate(e.date)} — {e.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Signatures */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600">
            <div>
              <div className="border-b border-slate-400 h-6" />
              <p className="mt-1">Student Signature & Date</p>
            </div>
            <div>
              <div className="border-b border-slate-400 h-6" />
              <p className="mt-1">Parent / Supervisor Signature & Date</p>
            </div>
            <div>
              <div className="border-b border-slate-400 h-6" />
              <p className="mt-1">FFA Advisor Signature & Date</p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="green">Supervised Agricultural Experience</Badge>}
        title={advisorMode ? 'Chapter SAE Tracker & Record Books' : 'SAE Tracker & Record Book'}
        subtitle={
          advisorMode
            ? 'Review every student’s SAE projects, hours, earnings, journal entries, and printable SAE Notebooks.'
            : 'Track SAE goals, skills, hours, income/expenses, and Google Drive photos—and print your complete SAE Notebook anytime.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              icon={HelpCircle}
              onClick={() => setShowAetGuide((s) => !s)}
            >
              {showAetGuide ? 'Hide AET Guide' : 'AET Login & Guide'}
            </Button>
            <a href="https://www.theaet.com/" target="_blank" rel="noreferrer">
              <Button variant="gold" icon={ExternalLink}>
                Open AET
              </Button>
            </a>
            {!advisorMode && (
              <Button icon={Plus} onClick={() => setShowNewForm((s) => !s)}>
                New SAE Project
              </Button>
            )}
          </div>
        }
      />

      {/* AET (Agricultural Experience Tracker) Quick Guide */}
      {showAetGuide && (
        <Card className="bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ffa-blue dark:text-ffa-gold">
                Using AET (The Agricultural Experience Tracker)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                AET is the official online FFA record book used for Maine State FFA Degrees, American FFA Degrees, and Proficiency Awards.
              </p>
            </div>
            <a href="https://www.theaet.com/" target="_blank" rel="noreferrer">
              <Button size="sm" icon={ExternalLink}>
                Go to theaet.com
              </Button>
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700 dark:text-slate-300">
            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <h3 className="font-bold text-sm text-ffa-blue dark:text-ffa-gold">
                1. How to Log In to AET
              </h3>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  Visit <strong>theaet.com</strong> and click <strong>Login</strong> (top right) → select <strong>Student</strong>.
                </li>
                <li>
                  Enter Fryeburg Academy’s <strong>Chapter Number</strong>, your <strong>Username</strong>, and your <strong>Password</strong> (ask your FFA Advisor if you need your login reset).
                </li>
                <li>
                  Open the <strong>Profile</strong> tab first to verify your contact info, courses, and FFA Degree dates.
                </li>
              </ol>
            </div>

            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <h3 className="font-bold text-sm text-ffa-blue dark:text-ffa-gold">
                2. Weekly AET Workflow
              </h3>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  <strong>Experience Manager:</strong> Add each SAE project (Foundational, Entrepreneurship, Placement, or Research) and complete your SAE Plan.
                </li>
                <li>
                  <strong>Journal Tab:</strong> Log weekly SAE hours, FFA activities, and community service hours (and upload photos to your AET Portfolio).
                </li>
                <li>
                  <strong>Finances Tab:</strong> Record SAE income, expenses, and inventory—these auto-fill your <strong>Chapter, State & American Degree</strong> applications under the <strong>Reports</strong> tab!
                </li>
              </ol>
            </div>
          </div>
        </Card>
      )}

      {/* Advisor Student Filter Bar */}
      {advisorMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            Showing <strong>{visibleProjects.length}</strong> student SAE project
            {visibleProjects.length === 1 ? '' : 's'}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Filter by Student:</span>
            <select
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold"
            >
              <option value="All">All Chapter Students ({projects.length})</option>
              {studentUsers.map((u) => (
                <option key={u.id} value={u.uid || u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {showNewForm && (
        <Card>
          <h2 className="text-base font-bold mb-4">Start a New SAE Project</h2>
          <form onSubmit={handleCreateProject} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="md:col-span-2">
                <Input
                  label="Project Title"
                  placeholder="e.g., Greenhouse Hydroponic Lettuce Production"
                  value={newProject.title}
                  onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                  required
                />
              </div>
              <Select
                label="SAE Type"
                value={newProject.type}
                onChange={(e) => setNewProject({ ...newProject, type: e.target.value })}
              >
                {SAE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <Input
                label="Start Date"
                type="date"
                value={newProject.startDate}
                onChange={(e) => setNewProject({ ...newProject, startDate: e.target.value })}
              />
            </div>
            <Input
              label="Supervisor / Employer / Mentor (optional)"
              placeholder="e.g., Farm Manager, Parent, or Self"
              value={newProject.supervisor}
              onChange={(e) => setNewProject({ ...newProject, supervisor: e.target.value })}
            />
            <Textarea
              label="Project Description"
              placeholder="Describe what you're raising, building, researching, or working on..."
              value={newProject.description}
              onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Textarea
                label="SAE Goals"
                rows={2}
                placeholder="What do you want to achieve or earn this year?"
                value={newProject.goals}
                onChange={(e) => setNewProject({ ...newProject, goals: e.target.value })}
              />
              <Textarea
                label="Skills & Competencies to Learn"
                rows={2}
                placeholder="e.g., Budgeting, animal nutrition, plant propagation, customer service..."
                value={newProject.skills}
                onChange={(e) => setNewProject({ ...newProject, skills: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowNewForm(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Project</Button>
            </div>
          </form>
        </Card>
      )}

      {visibleProjects.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title={advisorMode ? 'No student SAE projects logged yet' : 'No SAE projects logged yet'}
          description={
            advisorMode
              ? 'Once students create SAE projects, you can review their hours, finances, and printable SAE Notebooks here.'
              : 'Create your first SAE project to track hours, income/expenses, goals, and print your SAE Record Book.'
          }
          action={!advisorMode && <Button onClick={() => setShowNewForm(true)}>Create SAE Project</Button>}
        />
      ) : (
        <div className="space-y-6">
          {visibleProjects.map((project) => {
            const stats = getFinanceStats(project);
            return (
              <Card key={project.id} className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="green">{project.type}</Badge>
                      {advisorMode && (
                        <Badge tone="slate">{resolveName(project.userId, project.userName)}</Badge>
                      )}
                      {project.startDate && (
                        <span className="text-xs text-slate-500">
                          Started {formatDate(project.startDate)}
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold">{project.title}</h3>
                    {project.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {project.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={BookOpen}
                      onClick={() => setNotebookProjectId(project.id)}
                    >
                      Print SAE Notebook
                    </Button>
                    {project.userId === uid && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={DollarSign}
                          onClick={() =>
                            setActiveFinanceProjectId(
                              activeFinanceProjectId === project.id ? null : project.id
                            )
                          }
                        >
                          Log Income/Expense
                        </Button>
                        <Button
                          size="sm"
                          icon={Plus}
                          onClick={() =>
                            setActiveLogProjectId(
                              activeLogProjectId === project.id ? null : project.id
                            )
                          }
                        >
                          Log Hours
                        </Button>
                      </>
                    )}
                    {(project.userId === uid || advisorMode) && (
                      <button
                        onClick={() => remove(project.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Metrics Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">Hours Logged</div>
                    <div className="text-lg font-extrabold text-ffa-blue dark:text-ffa-gold">
                      {(Number(project.totalHours) || 0).toFixed(1)} hrs
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">SAE Income</div>
                    <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(stats.income)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">SAE Expenses</div>
                    <div className="text-lg font-bold text-red-600 dark:text-red-400">
                      {formatCurrency(stats.expense)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500">Net Earnings</div>
                    <div className="text-lg font-extrabold">{formatCurrency(stats.net)}</div>
                  </div>
                </div>

                {/* Log Financial Entry Form */}
                {activeFinanceProjectId === project.id && (
                  <form
                    onSubmit={(e) => handleAddFinance(e, project)}
                    className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-3"
                  >
                    <h4 className="text-sm font-bold">Log SAE Income or Expense</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <Input
                        label="Date"
                        type="date"
                        value={finForm.date}
                        onChange={(e) => setFinForm({ ...finForm, date: e.target.value })}
                        required
                      />
                      <Select
                        label="Type"
                        value={finForm.type}
                        onChange={(e) => setFinForm({ ...finForm, type: e.target.value })}
                      >
                        <option value="income">Income (+)</option>
                        <option value="expense">Expense (-)</option>
                      </Select>
                      <Input
                        label="Amount ($)"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="25.00"
                        value={finForm.amount}
                        onChange={(e) => setFinForm({ ...finForm, amount: e.target.value })}
                        required
                      />
                      <Input
                        label="Description"
                        placeholder="Feed, seeds, syrup sales..."
                        value={finForm.description}
                        onChange={(e) => setFinForm({ ...finForm, description: e.target.value })}
                        required
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setActiveFinanceProjectId(null)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" size="sm">
                        Save Financial Entry
                      </Button>
                    </div>
                  </form>
                )}

                {/* Add Hours / Journal Entry Form */}
                {activeLogProjectId === project.id && (
                  <form
                    onSubmit={(e) => handleAddEntry(e, project)}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                  >
                    <h4 className="text-sm font-bold">New SAE Journal Entry</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Date"
                        type="date"
                        value={entryForm.date}
                        onChange={(e) => setEntryForm({ ...entryForm, date: e.target.value })}
                        required
                      />
                      <Input
                        label="Hours Worked"
                        type="number"
                        step="0.5"
                        min="0"
                        placeholder="2.5"
                        value={entryForm.hours}
                        onChange={(e) => setEntryForm({ ...entryForm, hours: e.target.value })}
                        required
                      />
                    </div>
                    <Textarea
                      label="What did you accomplish?"
                      placeholder="Describe tasks completed, skills learned, or observations..."
                      value={entryForm.summary}
                      onChange={(e) => setEntryForm({ ...entryForm, summary: e.target.value })}
                      required
                    />
                    <FileUploadField
                      folder={`SAEs/${profile?.name || 'Member'}`}
                      label="Photo or Document (Google Drive)"
                      value={entryForm.attachment}
                      onChange={(file) => setEntryForm({ ...entryForm, attachment: file })}
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setActiveLogProjectId(null)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" size="sm">
                        Save Entry
                      </Button>
                    </div>
                  </form>
                )}

                {/* Recent Journal Entries */}
                {(project.entries || []).length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {(project.entries || []).map((entry) => {
                      const thumb = getDisplayImageUrl(entry.attachment);
                      return (
                        <div
                          key={entry.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {formatDate(entry.date)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {entry.hours} hrs
                              </span>
                            </div>
                            <p className="text-sm">{entry.summary}</p>
                          </div>
                          {thumb ? (
                            <a href={entry.attachment.url} target="_blank" rel="noreferrer" className="shrink-0">
                              <img
                                src={thumb}
                                alt={entry.summary}
                                className="w-16 h-12 object-cover rounded border border-slate-200 dark:border-slate-700"
                              />
                            </a>
                          ) : entry.attachment ? (
                            <a
                              href={entry.attachment.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-ffa-blue dark:text-ffa-gold hover:underline shrink-0"
                            >
                              <Paperclip className="w-3.5 h-3.5" />
                              {entry.attachment.name}
                            </a>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
