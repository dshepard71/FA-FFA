import { useState } from 'react';
import {
  GraduationCap,
  PlayCircle,
  ClipboardList,
  CheckCircle2,
  XCircle,
  Plus,
  Pencil,
  Trash2,
  Save,
  Sparkles,
  Award,
  ExternalLink,
  Users,
  Star,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection, setRecord } from '../services/dataStore';
import { isAdvisor } from '../data/constants';
import { LEADERSHIP_TRAINING_TEMPLATES } from '../data/leadershipTrainingSeed';
import { formatDate } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Textarea,
  Select,
  PageHeader,
  EmptyState,
} from '../components/UI';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const CATEGORIES = ['Leadership', 'Communication', 'Teamwork', 'Personal Growth', 'Officer Skills'];

function parseBulkQuestionsText(rawText = '') {
  const lines = String(rawText)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const parsed = [];
  let cur = null;

  const pushCurrent = () => {
    if (!cur || !cur.prompt.trim()) return;
    if (cur.options.length === 0 && /true\s+or\s+false/i.test(cur.prompt)) {
      cur.options = ['True', 'False'];
    }
    if (cur.options.length >= 2) {
      parsed.push(cur);
    }
  };

  for (const line of lines) {
    const mAns = line.match(/^(?:Answer|Key|Correct(?:\s+Answer)?)\s*[:\-]\s*([A-F]|True|False)\b/i);
    if (mAns && cur) {
      const val = mAns[1].toUpperCase();
      if (val === 'TRUE') cur.correctIndex = 0;
      else if (val === 'FALSE') cur.correctIndex = 1;
      else cur.correctIndex = val.charCodeAt(0) - 65;
      continue;
    }
    const mOpt = line.match(/^(\*?)\s*([A-F])[\.\)]\s*(.+)$/i);
    if (mOpt && cur) {
      const isStarred = mOpt[1] === '*';
      let optText = mOpt[3].trim();
      const trailingStar = /\*$/.test(optText);
      if (trailingStar) optText = optText.replace(/\*+$/, '').trim();
      const idx = cur.options.length;
      cur.options.push(optText);
      if (isStarred || trailingStar) cur.correctIndex = idx;
      continue;
    }
    const mQ = line.match(/^(?:Q?\d+[\.\)]\s*)(.+)$/i);
    if (mQ) {
      pushCurrent();
      cur = {
        id: `q_lt_${Date.now()}_${parsed.length}`,
        prompt: mQ[1].trim(),
        options: [],
        correctIndex: null,
      };
      continue;
    }
    if (cur && cur.options.length === 0) {
      cur.prompt += ' ' + line;
    }
  }
  pushCurrent();
  return parsed;
}

function gradeModule(questions = [], answers = {}, passingScore = 70) {
  let keyedCount = 0;
  let correctCount = 0;
  questions.forEach((q) => {
    if (q.correctIndex !== null && q.correctIndex !== undefined && q.correctIndex !== '') {
      keyedCount += 1;
      if (Number(answers[q.id]) === Number(q.correctIndex)) {
        correctCount += 1;
      }
    }
  });
  const percent = keyedCount > 0 ? Math.round((correctCount / keyedCount) * 100) : 100;
  const passed = percent >= (Number(passingScore) || 70);
  return { correctCount, keyedCount, totalQuestions: questions.length, percent, passed };
}

export default function LeadershipTrainingPage() {
  const { profile } = useAuth();
  const {
    data: savedModules,
    add: addModule,
    update: updateModule,
    remove: removeModule,
  } = useCollection('leadershipModules');
  const {
    data: submissions,
    add: addSubmission,
    remove: removeSubmission,
  } = useCollection('leadershipSubmissions');
  const { data: users } = useCollection('users');

  const advisor = isAdvisor(profile);
  const uid = profile?.uid || profile?.id;

  // Use Firestore modules if loaded, otherwise show built-in 10 templates immediately
  const isUsingSeedFallback = savedModules.length === 0;
  const modules = (isUsingSeedFallback ? LEADERSHIP_TRAINING_TEMPLATES : savedModules)
    .slice()
    .sort((a, b) => (a.order || 999) - (b.order || 999) || (a.title || '').localeCompare(b.title || ''));

  const [advisorTab, setAdvisorTab] = useState('modules'); // 'modules' | 'tracker'
  const [filter, setFilter] = useState('all'); // 'all' | 'officer' | 'completed' | 'todo'
  const [takingModule, setTakingModule] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null); // { module, graded, answers }

  // Advisor editor state
  const [editingMod, setEditingMod] = useState(null);
  const [savingMod, setSavingMod] = useState(false);
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [seeding, setSeeding] = useState(false);

  const ensureSeededInFirestore = async () => {
    if (!isUsingSeedFallback) return;
    for (const tpl of LEADERSHIP_TRAINING_TEMPLATES) {
      const { id, ...rest } = tpl;
      await setRecord('leadershipModules', id, rest);
    }
  };

  const handleLoadAllSeed = async () => {
    setSeeding(true);
    try {
      const existingTitles = new Set(savedModules.map((m) => (m.title || '').toLowerCase()));
      for (const tpl of LEADERSHIP_TRAINING_TEMPLATES) {
        if (!existingTitles.has(tpl.title.toLowerCase())) {
          const { id, ...rest } = tpl;
          await setRecord('leadershipModules', id, rest);
        }
      }
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleOfficerRequired = async (mod) => {
    if (isUsingSeedFallback) {
      await ensureSeededInFirestore();
    }
    await setRecord('leadershipModules', mod.id, {
      requiredForOfficers: !mod.requiredForOfficers,
    });
  };

  const getExternalTestUrl = (mod) => {
    if (mod?.externalTestUrl !== undefined) return mod.externalTestUrl;
    const tpl = LEADERSHIP_TRAINING_TEMPLATES.find((t) => t.id === mod?.id || t.title === mod?.title);
    return tpl?.externalTestUrl || '';
  };

  const handleCreateBlankModule = async () => {
    if (isUsingSeedFallback) {
      await ensureSeededInFirestore();
    }
    const created = await addModule({
      order: modules.length + 1,
      title: 'New Leadership Module',
      category: 'Leadership',
      videoUrl: '',
      externalTestUrl: '',
      passingScore: 70,
      requiredForOfficers: false,
      directions:
        'Watch the training video first, then answer all questions below. Score 70% or higher to earn completion credit.',
      questions: [
        {
          id: `q_lt_${Date.now()}`,
          prompt: 'Enter your first question here...',
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctIndex: 0,
        },
      ],
    });
    setEditingMod(JSON.parse(JSON.stringify(created)));
    setShowBulkPaste(false);
    setBulkText('');
  };

  const handleStartEdit = async (mod) => {
    if (isUsingSeedFallback) {
      await ensureSeededInFirestore();
    }
    setEditingMod(
      JSON.parse(
        JSON.stringify({
          ...mod,
          externalTestUrl: getExternalTestUrl(mod),
        })
      )
    );
    setShowBulkPaste(false);
    setBulkText('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveEdit = async () => {
    if (!editingMod || !editingMod.title.trim()) return;
    setSavingMod(true);
    try {
      const { id, ...rest } = editingMod;
      await updateModule(id, rest);
      setEditingMod(null);
    } finally {
      setSavingMod(false);
    }
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    if (!takingModule) return;
    const totalQ = takingModule.questions?.length || 0;
    const answeredCount = Object.keys(answers).length;
    if (
      answeredCount < totalQ &&
      !window.confirm(`You answered ${answeredCount} of ${totalQ} questions. Submit anyway?`)
    ) {
      return;
    }
    setSubmitting(true);
    try {
      const graded = gradeModule(takingModule.questions, answers, takingModule.passingScore);
      await addSubmission({
        moduleId: takingModule.id,
        moduleTitle: takingModule.title,
        userId: uid,
        studentName: profile?.name || 'Member',
        submittedDate: new Date().toISOString().slice(0, 10),
        answers,
        ...graded,
      });
      setLastResult({ module: takingModule, graded, answers: { ...answers } });
      setTakingModule(null);
      setAnswers({});
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  // Compute current user's pass status per module
  const mySubsByModule = (modId) =>
    submissions
      .filter((s) => s.userId === uid && s.moduleId === modId)
      .sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0));

  const requiredModules = modules.filter((m) => m.requiredForOfficers);
  const myPassedIds = new Set(
    modules.filter((m) => mySubsByModule(m.id).some((s) => s.passed)).map((m) => m.id)
  );
  const myPassedRequiredCount = requiredModules.filter((m) => myPassedIds.has(m.id)).length;

  const filteredModules = modules.filter((m) => {
    if (filter === 'officer') return Boolean(m.requiredForOfficers);
    if (filter === 'completed') return myPassedIds.has(m.id);
    if (filter === 'todo') return !myPassedIds.has(m.id);
    return true;
  });

  // Taking a quiz full view
  if (takingModule) {
    const totalQ = takingModule.questions?.length || 0;
    const answeredCount = Object.keys(answers).length;
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <PageHeader
          badge={
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{takingModule.category || 'Leadership Training'}</Badge>
              {takingModule.requiredForOfficers && (
                <Badge tone="gold">Required for Officer Applicants</Badge>
              )}
            </div>
          }
          title={takingModule.title}
          subtitle={
            takingModule.directions ||
            'Watch the training video first, then answer all questions below.'
          }
          actions={
            <Button
              variant="secondary"
              onClick={() => {
                if (window.confirm('Exit this quiz without submitting?')) {
                  setTakingModule(null);
                  setAnswers({});
                }
              }}
            >
              Back to Modules
            </Button>
          }
        />

        {takingModule.videoUrl && (
          <Card className="bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PlayCircle className="w-8 h-8 text-ffa-blue dark:text-ffa-gold shrink-0" />
              <div>
                <p className="text-sm font-bold text-ffa-blue dark:text-ffa-gold">
                  Step 1: Watch the Training Video
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Open the video in a new tab, watch it, and come back here to answer the questions below.
                </p>
              </div>
            </div>
            <a
              href={takingModule.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ffa-blue text-white text-xs font-bold hover:brightness-110"
            >
              <PlayCircle className="w-4 h-4" />
              Watch Training Video
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </Card>
        )}

        <form onSubmit={handleSubmitQuiz} className="space-y-4">
          {(takingModule.questions || []).map((q, qIdx) => (
            <Card key={q.id} className="space-y-3">
              <p className="font-semibold text-sm sm:text-base">
                <span className="text-ffa-blue dark:text-ffa-gold font-extrabold mr-2">
                  {qIdx + 1}.
                </span>
                {q.prompt}
              </p>
              <div className="space-y-2">
                {(q.options || []).map((opt, optIdx) => {
                  const selected = Number(answers[q.id]) === optIdx;
                  return (
                    <label
                      key={optIdx}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        selected
                          ? 'border-ffa-blue bg-blue-50/70 dark:border-ffa-gold dark:bg-blue-950/40 font-semibold'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`lt_${q.id}`}
                        checked={selected}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className="accent-ffa-blue w-4 h-4 shrink-0"
                      />
                      <span className="text-xs font-bold text-slate-500 w-5">
                        {LETTERS[optIdx] || optIdx + 1})
                      </span>
                      <span className="text-sm">{opt}</span>
                    </label>
                  );
                })}
              </div>
            </Card>
          ))}

          <Card className="flex flex-wrap items-center justify-between gap-3 sticky bottom-4 shadow-lg border-ffa-blue/30">
            <span className="text-sm font-semibold">
              Answered {answeredCount} of {totalQ} · Passing score: {takingModule.passingScore || 70}%
            </span>
            <Button type="submit" disabled={submitting} icon={CheckCircle2}>
              {submitting ? 'Grading...' : 'Submit Quiz for Auto-Grading'}
            </Button>
          </Card>
        </form>
      </div>
    );
  }

  // Advisor Module Editor View
  if (advisor && editingMod) {
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <PageHeader
          badge={<Badge tone="gold">Advisor Module Editor</Badge>}
          title={`Edit: ${editingMod.title}`}
          subtitle="Update video link, Officer Applicant requirement, questions, or answer keys."
          actions={
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setEditingMod(null)}>
                Cancel
              </Button>
              <Button icon={Save} disabled={savingMod} onClick={handleSaveEdit}>
                {savingMod ? 'Saving...' : 'Save Module'}
              </Button>
            </div>
          }
        />

        <Card className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <Input
                label="Unit / Module Title"
                value={editingMod.title}
                onChange={(e) => setEditingMod({ ...editingMod, title: e.target.value })}
              />
            </div>
            <Select
              label="Category"
              value={editingMod.category || 'Leadership'}
              onChange={(e) => setEditingMod({ ...editingMod, category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <div className="md:col-span-2">
              <Input
                label="Training Video URL (MyCareerTech, YouTube, etc.)"
                type="url"
                placeholder="https://mycareertech.com/v/..."
                value={editingMod.videoUrl || ''}
                onChange={(e) => setEditingMod({ ...editingMod, videoUrl: e.target.value })}
              />
            </div>
            <Input
              label="Passing Score (%)"
              type="number"
              min="0"
              max="100"
              value={editingMod.passingScore ?? 70}
              onChange={(e) =>
                setEditingMod({ ...editingMod, passingScore: Number(e.target.value) })
              }
            />
            <div className="md:col-span-3">
              <Input
                label="External Test / Certificate Link (Optional — e.g., MyCareerTech /t/... link)"
                type="url"
                placeholder="https://mycareertech.com/t/..."
                value={editingMod.externalTestUrl || ''}
                onChange={(e) => setEditingMod({ ...editingMod, externalTestUrl: e.target.value })}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-ffa-blue dark:text-ffa-gold cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(editingMod.requiredForOfficers)}
              onChange={(e) =>
                setEditingMod({ ...editingMod, requiredForOfficers: e.target.checked })
              }
              className="accent-ffa-blue w-4 h-4"
            />
            Required for Officer Applicants (automatically shows on Apply for Office checklist)
          </label>

          <Textarea
            label="Directions"
            rows={2}
            value={editingMod.directions || ''}
            onChange={(e) => setEditingMod({ ...editingMod, directions: e.target.value })}
          />
        </Card>

        {/* Bulk Paste Box */}
        <Card className="bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ffa-blue dark:text-ffa-gold">
                Bulk Paste Questions (Quick Add for Future Units)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Paste numbered questions with A/B/C/D options and put <code>*</code> before the right answer (or <code>Answer: B</code>).
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowBulkPaste((s) => !s)}
            >
              {showBulkPaste ? 'Hide Bulk Paste' : 'Open Bulk Paste'}
            </Button>
          </div>
          {showBulkPaste && (() => {
            const preview = parseBulkQuestionsText(bulkText);
            return (
              <div className="space-y-3 pt-2 border-t border-blue-200 dark:border-blue-800">
                <Textarea
                  label="Paste Questions Here"
                  rows={6}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`1. Question text here?\nA. First choice\n*B. Correct choice\nC. Third choice`}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Detected {preview.length} question{preview.length === 1 ? '' : 's'}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={preview.length === 0}
                      onClick={() => {
                        setEditingMod({
                          ...editingMod,
                          questions: [...(editingMod.questions || []), ...preview],
                        });
                        setBulkText('');
                        setShowBulkPaste(false);
                      }}
                    >
                      Append ({preview.length})
                    </Button>
                    <Button
                      size="sm"
                      disabled={preview.length === 0}
                      onClick={() => {
                        setEditingMod({ ...editingMod, questions: preview });
                        setBulkText('');
                        setShowBulkPaste(false);
                      }}
                    >
                      Replace All ({preview.length})
                    </Button>
                  </div>
                </div>
              </div>
            );
          })()}
        </Card>

        <div className="space-y-3">
          {(editingMod.questions || []).map((q, qIdx) => (
            <Card key={q.id} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone="blue">Question {qIdx + 1}</Badge>
                  {q.correctIndex !== null && q.correctIndex !== undefined ? (
                    <Badge tone="green">Correct: {LETTERS[q.correctIndex] || q.correctIndex + 1}</Badge>
                  ) : (
                    <Badge tone="amber">Key Not Set</Badge>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingMod({
                      ...editingMod,
                      questions: editingMod.questions.filter((_, i) => i !== qIdx),
                    })
                  }
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <Textarea
                label="Question Prompt"
                rows={2}
                value={q.prompt}
                onChange={(e) => {
                  const next = [...editingMod.questions];
                  next[qIdx] = { ...q, prompt: e.target.value };
                  setEditingMod({ ...editingMod, questions: next });
                }}
              />
              <div className="space-y-2">
                {(q.options || []).map((opt, optIdx) => {
                  const isCorrect = Number(q.correctIndex) === optIdx;
                  return (
                    <div key={optIdx} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...editingMod.questions];
                          next[qIdx] = { ...q, correctIndex: optIdx };
                          setEditingMod({ ...editingMod, questions: next });
                        }}
                        className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 cursor-pointer ${
                          isCorrect
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 text-slate-500'
                        }`}
                        title="Mark as correct answer"
                      >
                        {LETTERS[optIdx] || optIdx + 1}
                      </button>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const next = [...editingMod.questions];
                          const opts = [...q.options];
                          opts[optIdx] = e.target.value;
                          next[qIdx] = { ...q, options: opts };
                          setEditingMod({ ...editingMod, questions: next });
                        }}
                        className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <Button
            variant="secondary"
            icon={Plus}
            onClick={() =>
              setEditingMod({
                ...editingMod,
                questions: [
                  ...(editingMod.questions || []),
                  {
                    id: `q_lt_${Date.now()}`,
                    prompt: '',
                    options: ['', '', '', ''],
                    correctIndex: 0,
                  },
                ],
              })
            }
          >
            Add Question
          </Button>
          <Button icon={Save} disabled={savingMod} onClick={handleSaveEdit}>
            {savingMod ? 'Saving...' : 'Save Module'}
          </Button>
        </div>
      </div>
    );
  }

  // Main Page View (Students & Advisors)
  const studentRoster = users
    .filter((u) => u.role === 'member' || u.role === 'officer')
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Member &amp; Officer Development</Badge>}
        title="Leadership Training"
        subtitle="Watch short career-tech leadership videos and complete auto-graded quizzes to build chapter & officer skills."
        actions={
          advisor && (
            <div className="flex flex-wrap gap-2">
              {savedModules.length < LEADERSHIP_TRAINING_TEMPLATES.length && (
                <Button
                  variant="gold"
                  icon={Sparkles}
                  disabled={seeding}
                  onClick={handleLoadAllSeed}
                >
                  {seeding ? 'Saving...' : 'Save All 10 Built-In Modules'}
                </Button>
              )}
              <Button icon={Plus} onClick={handleCreateBlankModule}>
                Add Training Module
              </Button>
            </div>
          )
        }
      />

      {/* Instant Quiz Result Banner */}
      {lastResult && (
        <Card
          className={`space-y-3 ${
            lastResult.graded.passed
              ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30'
              : 'border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {lastResult.graded.passed ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <XCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              )}
              <h2 className="font-bold text-base">
                {lastResult.module.title}: {lastResult.graded.percent}% (
                {lastResult.graded.correctCount}/{lastResult.graded.keyedCount}) —{' '}
                {lastResult.graded.passed ? 'PASSED!' : 'Keep Practicing'}
              </h2>
            </div>
            <div className="flex gap-2">
              {!lastResult.graded.passed && (
                <Button
                  size="sm"
                  onClick={() => {
                    setTakingModule(lastResult.module);
                    setAnswers({});
                    setLastResult(null);
                  }}
                >
                  Retake Quiz
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => setLastResult(null)}>
                Dismiss
              </Button>
            </div>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300">
            {lastResult.graded.passed
              ? 'Great job! Your completion has been saved automatically (and counts toward Officer Application training requirements).'
              : `You need at least ${lastResult.module.passingScore || 70}% to earn completion credit. Review the video and try again anytime!`}
          </p>
        </Card>
      )}

      {/* Student Progress Summary */}
      {!advisor && (
        <Card className="bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-ffa-blue dark:text-ffa-gold flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              My Leadership Training Progress
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Completed <strong>{myPassedIds.size}</strong> of <strong>{modules.length}</strong>{' '}
              total modules
              {requiredModules.length > 0 && (
                <>
                  {' '}
                  · Officer Candidate Required:{' '}
                  <strong>
                    {myPassedRequiredCount}/{requiredModules.length} Passed
                  </strong>
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: `All (${modules.length})` },
              { id: 'officer', label: `Officer Required (${requiredModules.length})` },
              { id: 'todo', label: `To Do (${modules.length - myPassedIds.size})` },
              { id: 'completed', label: `Passed (${myPassedIds.size})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  filter === tab.id
                    ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Advisor Tabs */}
      {advisor && (
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setAdvisorTab('modules')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              advisorTab === 'modules'
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Modules &amp; Officer Requirements ({modules.length})
          </button>
          <button
            type="button"
            onClick={() => setAdvisorTab('tracker')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              advisorTab === 'tracker'
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Student Completion Tracker ({submissions.length} attempts)
          </button>
        </div>
      )}

      {/* ADVISOR COMPLETION TRACKER */}
      {advisor && advisorTab === 'tracker' ? (
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold">Member &amp; Officer Training Completion</h2>
            <p className="text-xs text-slate-500">
              Officer Required modules: <strong>{requiredModules.length}</strong> (
              {requiredModules.map((m) => m.title).join(', ') || 'None marked yet'}).
            </p>
          </div>
          {studentRoster.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No students registered yet"
              description="As members complete Leadership Training modules, their scores and status will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Officer Required</th>
                    <th className="py-2 pr-3">Total Passed</th>
                    <th className="py-2">Completed Modules</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {studentRoster.map((stu) => {
                    const sUid = stu.uid || stu.id;
                    const stuSubs = submissions.filter((s) => s.userId === sUid && s.passed);
                    const passedModIds = new Set(stuSubs.map((s) => s.moduleId));
                    const reqPassed = requiredModules.filter((m) => passedModIds.has(m.id)).length;
                    const allReqDone =
                      requiredModules.length > 0 && reqPassed === requiredModules.length;
                    return (
                      <tr key={stu.id}>
                        <td className="py-2.5 pr-3 font-semibold">
                          {stu.name} {stu.gradYear ? `(${stu.gradYear})` : ''}
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge tone={allReqDone ? 'green' : reqPassed > 0 ? 'gold' : 'slate'}>
                            {reqPassed}/{requiredModules.length}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-3 font-semibold">
                          {passedModIds.size}/{modules.length}
                        </td>
                        <td className="py-2.5">
                          {passedModIds.size === 0 ? (
                            <span className="text-slate-400">None yet</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {modules
                                .filter((m) => passedModIds.has(m.id))
                                .map((m) => {
                                  const best = Math.max(
                                    ...stuSubs
                                      .filter((s) => s.moduleId === m.id)
                                      .map((s) => s.percent ?? 0)
                                  );
                                  return (
                                    <Badge key={m.id} tone="green">
                                      {m.title} ({best}%)
                                    </Badge>
                                  );
                                })}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {submissions.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Recent Quiz Submissions ({submissions.length})
              </h3>
              <div className="space-y-1.5">
                {[...submissions]
                  .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
                  .slice(0, 20)
                  .map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-xs"
                    >
                      <div>
                        <strong>{sub.studentName}</strong> · {sub.moduleTitle} ·{' '}
                        <span className="text-slate-500">{formatDate(sub.submittedDate)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={sub.passed ? 'green' : 'amber'}>
                          {sub.percent}% ({sub.correctCount}/{sub.keyedCount}) ·{' '}
                          {sub.passed ? 'Passed' : 'Retry'}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('Delete this quiz submission?')) {
                              removeSubmission(sub.id);
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Delete submission"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </Card>
      ) : (
        /* MODULE CARDS GRID */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(advisor ? modules : filteredModules).map((mod) => {
            const subs = mySubsByModule(mod.id);
            const best = subs[0];
            const passed = subs.some((s) => s.passed);
            const passedStudentsCount = new Set(
              submissions.filter((s) => s.moduleId === mod.id && s.passed).map((s) => s.userId)
            ).size;

            return (
              <Card
                key={mod.id}
                className={`flex flex-col justify-between gap-4 ${
                  mod.requiredForOfficers
                    ? 'border-amber-300/80 dark:border-amber-700/70'
                    : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="blue">{mod.category || 'Leadership'}</Badge>
                      {mod.requiredForOfficers && (
                        <Badge tone="gold">
                          <Star className="w-3 h-3 mr-1 inline" />
                          Officer Required
                        </Badge>
                      )}
                    </div>
                    {!advisor && passed && (
                      <Badge tone="green">Passed ({best?.percent}%) ✓</Badge>
                    )}
                    {!advisor && !passed && best && (
                      <Badge tone="amber">Best: {best.percent}%</Badge>
                    )}
                    {advisor && (
                      <Badge tone="slate">
                        {passedStudentsCount} student{passedStudentsCount === 1 ? '' : 's'} passed
                      </Badge>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {mod.questions?.length || 0} auto-graded questions · Passing score:{' '}
                      {mod.passingScore || 70}%
                    </p>
                  </div>

                  {advisor && (
                    <div className="pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(mod.requiredForOfficers)}
                          onChange={() => handleToggleOfficerRequired(mod)}
                          className="accent-ffa-blue w-4 h-4"
                        />
                        Required for Officer Applicants
                      </label>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {mod.videoUrl && (
                    <a
                      href={mod.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      Watch Video
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <Button
                    size="sm"
                    icon={ClipboardList}
                    onClick={() => {
                      setLastResult(null);
                      setAnswers({});
                      setTakingModule(mod);
                    }}
                  >
                    {advisor ? 'Preview Quiz' : passed ? 'Retake Quiz' : 'Take Quiz'}
                  </Button>
                  {getExternalTestUrl(mod) && (
                    <a
                      href={getExternalTestUrl(mod)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-ffa-blue dark:hover:border-ffa-gold transition-colors"
                      title="Open external test / certificate link"
                    >
                      Official Test Link
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {advisor && (
                    <div className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(mod)}
                        className="p-1.5 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                        title="Edit module & answer key"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {!isUsingSeedFallback && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete module "${mod.title}"?`)) {
                              removeModule(mod.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Delete module"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
