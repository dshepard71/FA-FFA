import { useState } from 'react';
import {
  FileText,
  Lock,
  Unlock,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Pencil,
  ExternalLink,
  RefreshCw,
  ClipboardList,
  Sparkles,
  Save,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor, CDE_LDE_CATALOG } from '../data/constants';
import { GREENHAND_QUIZ_TEMPLATE } from '../data/greenhandQuizSeed';
import { CDE_TEST_TEMPLATES } from '../data/cdeTestsSeed';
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
      let qBody = mQ[1].trim();
      // Check if options are inline like "Question? A) foo B) bar C) baz D) qux"
      const inlineMatch = qBody.split(/\s+(?=\*?[A-F][\.\)]\s+)/);
      if (inlineMatch.length >= 3) {
        const prompt = inlineMatch[0].trim();
        const opts = [];
        let correctIndex = null;
        inlineMatch.slice(1).forEach((seg) => {
          const mo = seg.match(/^(\*?)([A-F])[\.\)]\s*(.+)$/i);
          if (mo) {
            if (mo[1] === '*') correctIndex = opts.length;
            opts.push(mo[3].trim());
          }
        });
        cur = {
          id: `q_bulk_${Date.now()}_${parsed.length}`,
          prompt,
          options: opts,
          correctIndex,
        };
      } else {
        cur = {
          id: `q_bulk_${Date.now()}_${parsed.length}`,
          prompt: qBody,
          options: [],
          correctIndex: null,
        };
      }
      continue;
    }

    if (cur && cur.options.length === 0) {
      cur.prompt += ' ' + line;
    }
  }
  pushCurrent();
  return parsed;
}

function gradeAnswers(questions = [], answers = {}, passingScore = 70) {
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
  const unkeyedCount = questions.length - keyedCount;
  const percent = keyedCount > 0 ? Math.round((correctCount / keyedCount) * 100) : null;
  const passed = percent !== null ? percent >= (Number(passingScore) || 70) : false;
  return {
    correctCount,
    keyedCount,
    unkeyedCount,
    totalQuestions: questions.length,
    percent,
    passed,
  };
}

export default function TestingCenterPage() {
  const { profile } = useAuth();
  const { data: tests, add: addTest, update: updateTest, remove: removeTest } =
    useCollection('chapterTests');
  const {
    data: submissions,
    add: addSubmission,
    update: updateSubmission,
    remove: removeSubmission,
  } = useCollection('testSubmissions');
  const { data: users } = useCollection('users');
  const { data: cdeSignups } = useCollection('cdeSignups');

  const advisor = isAdvisor(profile);
  const uid = profile?.uid || profile?.id;
  const students = users
    .filter((u) => u.role !== 'advisor' && u.role !== 'parent' && u.role !== 'pending')
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  const mySignedUpEventIds = new Set(
    cdeSignups.filter((s) => s.userId === uid).map((s) => s.eventId)
  );

  const resolveLinkedEventId = (test) => {
    if (test.linkedEventId !== undefined) return test.linkedEventId;
    const t = (test.title || '').toLowerCase();
    if (t.includes('nursery') || t.includes('landscape')) return 'cde-nursery';
    if (t.includes('ag tech') || t.includes('mechanical')) return 'cde-ag-mech';
    if (t.includes('veterinary') || t.includes('vet science')) return 'cde-vet-science';
    if (t.includes('environmental') || t.includes('natural resources')) return 'cde-enr';
    if (t.includes('parliamentary')) return 'lde-parli';
    if (t.includes('farm') || t.includes('agribusiness')) return 'cde-farm-biz';
    if (t.includes('floriculture')) return 'cde-floriculture';
    if (t.includes('forestry')) return 'cde-forestry';
    if (t.includes('agricultural sales') || t.includes('ag sales')) return 'cde-ag-sales';
    return '';
  };

  const [selectedTestId, setSelectedTestId] = useState(null);
  const [showAllStudentTests, setShowAllStudentTests] = useState(false);
  const [advisorTab, setAdvisorTab] = useState('access'); // 'access' | 'edit' | 'grades'
  const [gradesScope, setGradesScope] = useState('all'); // 'all' | 'current'
  const [gradesStudentFilter, setGradesStudentFilter] = useState('all');
  const [draftTest, setDraftTest] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkPasteText, setBulkPasteText] = useState('');

  // Student test-taking state
  const [takingTestId, setTakingTestId] = useState(null);
  const [studentAnswers, setStudentAnswers] = useState({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [expandedSubId, setExpandedSubId] = useState(null);

  const activeTest = tests.find((t) => t.id === selectedTestId) || tests[0] || null;
  const takingTest = tests.find((t) => t.id === takingTestId) || null;

  const getUserName = (userId, fallback) => {
    const found = users.find((u) => (u.uid || u.id) === userId);
    return found?.name || fallback || 'Member';
  };

  const ALL_PREBUILT_TEMPLATES = [GREENHAND_QUIZ_TEMPLATE, ...CDE_TEST_TEMPLATES];

  const outdatedBuiltInTests = CDE_TEST_TEMPLATES.map((tpl) => {
    const existing = tests.find((t) => t.title === tpl.title);
    if (!existing) return null;
    const sameQuestions = JSON.stringify(existing.questions || []) === JSON.stringify(tpl.questions || []);
    return sameQuestions ? null : { existing, tpl };
  }).filter(Boolean);

  const handleSyncOutdatedTemplates = async () => {
    if (outdatedBuiltInTests.length === 0) return;
    if (
      !confirm(
        `Update questions & answer keys for ${outdatedBuiltInTests.length} built-in CDE exam(s)?\n\n` +
          outdatedBuiltInTests.map((x) => `• ${x.tpl.title}`).join('\n') +
          '\n\nStudent unlock settings and practice mode settings will be kept.'
      )
    ) {
      return;
    }
    for (const { existing, tpl } of outdatedBuiltInTests) {
      await updateTest(existing.id, {
        questions: tpl.questions,
        directions: tpl.directions,
      });
    }
    alert(`Updated ${outdatedBuiltInTests.length} exam(s) with the fixed questions & answer keys!`);
  };

  const handleLoadTemplate = async (template) => {
    const existing = tests.find((t) => t.title === template.title);
    if (existing) {
      setSelectedTestId(existing.id);
      return;
    }
    const { id: _ignore, ...payload } = template;
    const created = await addTest(payload);
    setSelectedTestId(created.id);
  };

  const handleLoadAllTemplates = async () => {
    let lastId = selectedTestId;
    for (const tpl of ALL_PREBUILT_TEMPLATES) {
      const existing = tests.find((t) => t.title === tpl.title);
      if (!existing) {
        const { id: _ignore, ...payload } = tpl;
        const created = await addTest(payload);
        lastId = created.id;
      }
    }
    if (lastId) setSelectedTestId(lastId);
  };

  const handleCreateBlankTest = async () => {
    const created = await addTest({
      title: 'New FFA Chapter Test',
      category: 'FFA Degree Test',
      passingScore: 70,
      directions: 'Answer all questions below. Click Submit when finished.',
      referenceUrl: '',
      referenceLabel: '',
      unlockedStudentIds: [],
      questions: [
        {
          id: `q_${Date.now()}`,
          prompt: 'Enter your first question here...',
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctIndex: null,
        },
      ],
    });
    setSelectedTestId(created.id);
    setDraftTest(JSON.parse(JSON.stringify(created)));
    setAdvisorTab('edit');
  };

  const startEditingTest = (test) => {
    setDraftTest(JSON.parse(JSON.stringify(test)));
    setAdvisorTab('edit');
  };

  const handleSaveDraft = async () => {
    if (!draftTest) return;
    setSavingDraft(true);
    try {
      const { id, ...rest } = draftTest;
      await updateTest(id, rest);
      alert('Test & answer key saved!');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleRegradeAll = async (test) => {
    const testSubs = submissions.filter((s) => s.testId === test.id);
    if (testSubs.length === 0) {
      alert('No student submissions to re-grade yet.');
      return;
    }
    for (const sub of testSubs) {
      const result = gradeAnswers(test.questions, sub.answers, test.passingScore);
      await updateSubmission(sub.id, result);
    }
    alert(`Re-graded ${testSubs.length} submission(s) using the latest answer key!`);
  };

  const toggleStudentUnlock = async (test, studentUid) => {
    const current = Array.isArray(test.unlockedStudentIds) ? test.unlockedStudentIds : [];
    const next = current.includes(studentUid)
      ? current.filter((id) => id !== studentUid)
      : [...current, studentUid];
    await updateTest(test.id, { unlockedStudentIds: next });
  };

  const [bulkUpdatingLock, setBulkUpdatingLock] = useState(false);

  const isGreenhandTest = (test) => (test?.title || '').toLowerCase().includes('greenhand');

  const handleBulkUnlockExceptGreenhand = async () => {
    if (tests.length === 0) return;
    setBulkUpdatingLock(true);
    try {
      let unlockedCount = 0;
      let lockedCount = 0;
      for (const t of tests) {
        if (isGreenhandTest(t)) {
          await updateTest(t.id, { openPractice: false, unlockedStudentIds: [] });
          lockedCount += 1;
        } else {
          await updateTest(t.id, { openPractice: true });
          unlockedCount += 1;
        }
      }
      alert(
        `Done! Unlocked ${unlockedCount} test(s) for all students` +
          (lockedCount > 0 ? ` and kept ${lockedCount} Greenhand test locked.` : '.')
      );
    } finally {
      setBulkUpdatingLock(false);
    }
  };

  const handleBulkLockAllTests = async () => {
    if (tests.length === 0) return;
    if (!confirm(`Lock all ${tests.length} tests so students must be unlocked individually?`)) {
      return;
    }
    setBulkUpdatingLock(true);
    try {
      for (const t of tests) {
        await updateTest(t.id, { openPractice: false, unlockedStudentIds: [] });
      }
      alert(`All ${tests.length} test(s) are now Advisor-Locked.`);
    } finally {
      setBulkUpdatingLock(false);
    }
  };

  const setAllStudentsUnlock = async (test, unlock) => {
    const next = unlock ? students.map((s) => s.uid || s.id) : [];
    await updateTest(test.id, { unlockedStudentIds: next });
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    if (!takingTest) return;
    const answeredCount = Object.keys(studentAnswers).length;
    if (
      answeredCount < (takingTest.questions?.length || 0) &&
      !confirm(
        `You answered ${answeredCount} of ${takingTest.questions.length} questions. Submit anyway?`
      )
    ) {
      return;
    }
    setSubmittingQuiz(true);
    try {
      const graded = gradeAnswers(takingTest.questions, studentAnswers, takingTest.passingScore);
      await addSubmission({
        testId: takingTest.id,
        testTitle: takingTest.title,
        userId: uid,
        studentName: profile?.name || 'Member',
        submittedDate: new Date().toISOString().slice(0, 10),
        answers: studentAnswers,
        ...graded,
      });
      // Re-lock test for this student after submission (unless it's Open Practice Mode)
      if (!takingTest.openPractice) {
        const currentUnlocked = Array.isArray(takingTest.unlockedStudentIds)
          ? takingTest.unlockedStudentIds
          : [];
        await updateTest(takingTest.id, {
          unlockedStudentIds: currentUnlocked.filter((id) => id !== uid),
        });
      }
      setTakingTestId(null);
      setStudentAnswers({});
    } finally {
      setSubmittingQuiz(false);
    }
  };

  // Student taking a test full-screen view
  if (takingTest) {
    const answeredCount = Object.keys(studentAnswers).length;
    const totalQ = takingTest.questions?.length || 0;
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <PageHeader
          badge={<Badge tone="gold">{takingTest.category || 'FFA Test'}</Badge>}
          title={takingTest.title}
          subtitle={takingTest.directions}
          actions={
            <Button
              variant="secondary"
              onClick={() => {
                if (confirm('Exit this test without submitting?')) {
                  setTakingTestId(null);
                  setStudentAnswers({});
                }
              }}
            >
              Exit Test
            </Button>
          }
        />

        {takingTest.referenceUrl && (() => {
          const urls = String(takingTest.referenceUrl)
            .split(/(?:\r?\n|,\s*(?=https?:\/\/|\/|www\.))/i)
            .map((u) => u.trim())
            .filter(Boolean);
          const labels = String(takingTest.referenceLabel || '')
            .split(/[\r\n,]+/)
            .map((l) => l.trim())
            .filter(Boolean);
          if (urls.length === 0) return null;
          return (
            <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium text-ffa-blue dark:text-blue-200">
                Allowed Reference {urls.length > 1 ? 'Resources' : 'Resource'}:
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {urls.map((rawUrl, i) => {
                  const href = /^www\./i.test(rawUrl) ? `https://${rawUrl}` : rawUrl;
                  const label = labels[i] || (urls.length === 1 ? labels[0] : '') || rawUrl;
                  return (
                    <a
                      key={i}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-bold text-ffa-blue dark:text-ffa-gold hover:underline"
                    >
                      {label}
                      <ExternalLink className="w-4 h-4 shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {takingTest.referenceImageUrl && (
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">
                {takingTest.referenceImageLabel || 'Reference Plan / Diagram'}
              </h2>
              <a
                href={takingTest.referenceImageUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
              >
                Open Full-Size Diagram in New Tab <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <a href={takingTest.referenceImageUrl} target="_blank" rel="noreferrer" className="block">
              <img
                src={takingTest.referenceImageUrl}
                alt={takingTest.referenceImageLabel || 'Reference diagram'}
                className="w-full max-h-[520px] object-contain rounded-lg border border-slate-200 dark:border-slate-700 bg-white"
              />
            </a>
          </Card>
        )}

        <form onSubmit={handleSubmitQuiz} className="space-y-4">
          {(takingTest.questions || []).map((q, qIdx) => (
            <Card key={q.id} className="space-y-3">
              <p className="font-semibold text-sm sm:text-base whitespace-pre-line">
                <span className="text-ffa-blue dark:text-ffa-gold font-extrabold mr-2">
                  {qIdx + 1}.
                </span>
                {q.prompt}
              </p>
              <div className="space-y-2">
                {(q.options || []).map((opt, optIdx) => {
                  const selected = Number(studentAnswers[q.id]) === optIdx;
                  return (
                    <label
                      key={optIdx}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${selected
                          ? 'border-ffa-blue bg-blue-50/70 dark:border-ffa-gold dark:bg-blue-950/40 font-semibold'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                    >
                      <input
                        type="radio"
                        name={`q_${q.id}`}
                        checked={selected}
                        onChange={() =>
                          setStudentAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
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
              Answered {answeredCount} of {totalQ} questions · Passing score:{' '}
              {takingTest.passingScore || 70}%
            </span>
            <Button type="submit" disabled={submittingQuiz} icon={CheckCircle2}>
              {submittingQuiz ? 'Grading...' : 'Submit Test for Auto-Grading'}
            </Button>
          </Card>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Advisor-Unlocked &amp; Auto-Graded</Badge>}
        title="FFA Degree &amp; CDE Testing Center"
        subtitle={
          advisor
            ? 'Unlock tests per student, edit questions or answer keys anytime, and review auto-graded results.'
            : 'Take your Greenhand, Chapter, and CDE tests once your Advisor unlocks them for you.'
        }
        actions={
          advisor && (
            <div className="flex flex-wrap gap-2">
              {outdatedBuiltInTests.length > 0 && (
                <Button variant="gold" icon={RefreshCw} onClick={handleSyncOutdatedTemplates}>
                  Sync Fixed Exams ({outdatedBuiltInTests.length})
                </Button>
              )}
              {ALL_PREBUILT_TEMPLATES.some((tpl) => !tests.some((t) => t.title === tpl.title)) && (
                <Button variant="gold" icon={Sparkles} onClick={handleLoadAllTemplates}>
                  Load All Ready FFA Exams ({ALL_PREBUILT_TEMPLATES.filter((tpl) => !tests.some((t) => t.title === tpl.title)).length})
                </Button>
              )}
              <Button icon={Plus} onClick={handleCreateBlankTest}>
                Create New Test
              </Button>
            </div>
          )
        }
      />

      {advisor && ALL_PREBUILT_TEMPLATES.some((tpl) => !tests.some((t) => t.title === tpl.title)) && (
        <Card className="bg-amber-50/60 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
            Ready-to-Load FFA Exams (Click any exam to add it to your Testing Center)
          </p>
          <div className="flex flex-wrap gap-2">
            {ALL_PREBUILT_TEMPLATES.filter((tpl) => !tests.some((t) => t.title === tpl.title)).map(
              (tpl) => (
                <Button
                  key={tpl.id}
                  size="sm"
                  variant="secondary"
                  icon={Plus}
                  onClick={() => handleLoadTemplate(tpl)}
                >
                  {tpl.title} ({tpl.questions.length} Qs)
                </Button>
              )
            )}
          </div>
        </Card>
      )}

      {tests.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No tests in the Testing Center yet"
          description={
            advisor
              ? 'Click "Load All Ready FFA Exams" above to add your Greenhand Quiz, Nursery & Landscape 2025 Exams, and Ag Tech & Mechanical Systems 2024 Exam right away!'
              : 'Your Advisor has not published any tests yet. Check back soon!'
          }
          action={
            advisor && (
              <Button variant="gold" icon={Sparkles} onClick={handleLoadAllTemplates}>
                Load All Ready FFA Exams
              </Button>
            )
          }
        />
      ) : advisor ? (
        /* ADVISOR MANAGEMENT VIEW */
        <div className="space-y-5">
          {/* Quick Bulk Lock / Unlock Controls */}
          <Card className="p-3.5 bg-slate-50/80 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Quick Lock / Unlock All Tests
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Open tests are available to all students anytime. Lock any test individually below when testing as a group.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="success"
                icon={Unlock}
                disabled={bulkUpdatingLock}
                onClick={handleBulkUnlockExceptGreenhand}
              >
                {bulkUpdatingLock ? 'Updating...' : 'Unlock All Except Greenhand'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={Lock}
                disabled={bulkUpdatingLock}
                onClick={handleBulkLockAllTests}
              >
                Lock All Tests
              </Button>
            </div>
          </Card>

          {/* Test Selector Pills */}
          <div className="flex flex-wrap gap-2">
            {tests.map((t) => {
              const keyed = (t.questions || []).filter(
                (q) => q.correctIndex !== null && q.correctIndex !== undefined
              ).length;
              const isOpen = Boolean(t.openPractice);
              const unlockedCount = (t.unlockedStudentIds || []).length;
              const subCount = submissions.filter((s) => s.testId === t.id).length;
              const isSelected = activeTest?.id === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelectedTestId(t.id);
                    setDraftTest(null);
                    if (advisorTab === 'edit') setAdvisorTab('access');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${isSelected
                      ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  title={
                    isOpen
                      ? 'Open for all students'
                      : unlockedCount > 0
                        ? `Locked (unlocked for ${unlockedCount} student${unlockedCount === 1 ? '' : 's'})`
                        : 'Locked for all students'
                  }
                >
                  {isOpen ? (
                    <Unlock className={`w-3.5 h-3.5 shrink-0 ${isSelected ? '' : 'text-emerald-600 dark:text-emerald-400'}`} />
                  ) : (
                    <Lock className={`w-3.5 h-3.5 shrink-0 ${isSelected ? '' : unlockedCount > 0 ? 'text-amber-500' : 'text-slate-400'}`} />
                  )}
                  <span>
                    {t.title} ({keyed}/{t.questions?.length || 0} keyed)
                  </span>
                  {subCount > 0 && (
                    <span
                      className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                        isSelected
                          ? 'bg-white/25 text-white dark:bg-slate-950/20 dark:text-slate-950'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200'
                      }`}
                    >
                      {subCount} taken
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTest && (
            <>
              {/* Active Test Sub-tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setAdvisorTab('access')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${advisorTab === 'access'
                        ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    1. Unlock for Students
                  </button>
                  <button
                    onClick={() => startEditingTest(activeTest)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${advisorTab === 'edit'
                        ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    2. Edit Questions &amp; Answer Key
                  </button>
                  <button
                    onClick={() => setAdvisorTab('grades')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${advisorTab === 'grades'
                        ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    3. Submissions &amp; Grades ({submissions.length})
                  </button>
                </div>

                <button
                  onClick={() => {
                    if (confirm(`Delete test "${activeTest.title}" permanently?`)) {
                      removeTest(activeTest.id);
                      setSelectedTestId(null);
                    }
                  }}
                  className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  Delete Test
                </button>
              </div>

              {/* Unkeyed Warning Banner */}
              {(() => {
                const unkeyed = (activeTest.questions || []).filter(
                  (q) => q.correctIndex === null || q.correctIndex === undefined
                ).length;
                if (unkeyed === 0) return null;
                return (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
                    <span>
                      <strong>{unkeyed} question(s)</strong> do not have an answer key marked yet
                      (such as current State/National officers). You can set or edit any answer key
                      anytime and re-grade submissions in 1 click.
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={Pencil}
                      onClick={() => startEditingTest(activeTest)}
                    >
                      Set Answer Key
                    </Button>
                  </div>
                );
              })()}

              {/* TAB 1: UNLOCK FOR STUDENTS */}
              {advisorTab === 'access' && (
                <Card className="space-y-4">
                  <div
                    className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                      activeTest.openPractice
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                        : 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800'
                    }`}
                  >
                    <div>
                      <p
                        className={`text-sm font-bold ${
                          activeTest.openPractice
                            ? 'text-emerald-800 dark:text-emerald-300'
                            : 'text-ffa-blue dark:text-ffa-gold'
                        }`}
                      >
                        Access Mode:{' '}
                        {activeTest.openPractice
                          ? 'Unlocked for Everyone (Open Practice)'
                          : 'Advisor-Locked (Unlock Per Student or Group)'}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {activeTest.openPractice
                          ? 'All students (including newly registered members) can take and retake this test anytime. Lock it anytime for group testing.'
                          : 'Students must wait for you to unlock this test individually (or click Unlock All below) before starting.'}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={activeTest.openPractice ? 'secondary' : 'success'}
                      icon={activeTest.openPractice ? Lock : Unlock}
                      onClick={() =>
                        updateTest(activeTest.id, {
                          openPractice: !activeTest.openPractice,
                          ...(activeTest.openPractice ? { unlockedStudentIds: [] } : {}),
                        })
                      }
                    >
                      {activeTest.openPractice
                        ? 'Lock This Test (Advisor-Locked)'
                        : 'Unlock for Everyone'}
                    </Button>
                  </div>

                  {!activeTest.openPractice && (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold">Student Unlock Controls</h2>
                        <p className="text-xs text-slate-500">
                          Tests stay locked until you unlock them per student. Once submitted, the
                          test automatically re-locks until you unlock a retake.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="success"
                          icon={Unlock}
                          onClick={() => setAllStudentsUnlock(activeTest, true)}
                        >
                          Unlock All Current Students
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Lock}
                          onClick={() => setAllStudentsUnlock(activeTest, false)}
                        >
                          Lock All
                        </Button>
                      </div>
                    </div>
                  )}

                  {students.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4 text-center">
                      No student accounts registered yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {students.map((stu) => {
                        const sUid = stu.uid || stu.id;
                        const isUnlocked = (activeTest.unlockedStudentIds || []).includes(sUid);
                        const stuSubs = submissions
                          .filter((s) => s.testId === activeTest.id && s.userId === sUid)
                          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
                        const latest = stuSubs[0];
                        return (
                          <div
                            key={stu.id}
                            className="py-3 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-semibold text-sm">{stu.name}</p>
                              <p className="text-xs text-slate-500">
                                {stu.gradYear ? `Class of ${stu.gradYear}` : 'Member'}
                                {latest
                                  ? ` · Last score: ${latest.correctCount}/${latest.keyedCount} (${latest.percent ?? '—'
                                  }%)`
                                  : ' · Not taken yet'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {latest && (
                                <Badge tone={latest.passed ? 'green' : 'amber'}>
                                  {latest.passed ? 'Passed' : 'Needs Retake'}
                                </Badge>
                              )}
                              {activeTest.openPractice ? (
                                <Badge tone="green">Unlocked (Open to All)</Badge>
                              ) : (
                                <Button
                                  size="sm"
                                  variant={isUnlocked ? 'secondary' : 'primary'}
                                  icon={isUnlocked ? Lock : Unlock}
                                  onClick={() => toggleStudentUnlock(activeTest, sUid)}
                                >
                                  {isUnlocked ? 'Unlocked (Click to Lock)' : 'Unlock Test'}
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>
              )}

              {/* TAB 2: EDIT QUESTIONS & ANSWER KEY */}
              {advisorTab === 'edit' && draftTest && (
                <div className="space-y-4">
                  <Card className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-bold">Test Settings &amp; Directions</h2>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={RefreshCw}
                          onClick={() => handleRegradeAll(draftTest)}
                        >
                          Re-Grade Submissions
                        </Button>
                        <Button
                          size="sm"
                          icon={Save}
                          onClick={handleSaveDraft}
                          disabled={savingDraft}
                        >
                          {savingDraft ? 'Saving...' : 'Save Test & Answer Key'}
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <Input
                        label="Test Title"
                        value={draftTest.title}
                        onChange={(e) => setDraftTest({ ...draftTest, title: e.target.value })}
                      />
                      <Select
                        label="Category"
                        value={draftTest.category || 'FFA Degree Test'}
                        onChange={(e) => setDraftTest({ ...draftTest, category: e.target.value })}
                      >
                        <option value="FFA Degree Test">FFA Degree Test</option>
                        <option value="CDE / LDE Quiz">CDE / LDE Quiz</option>
                        <option value="Officer Knowledge Test">Officer Knowledge Test</option>
                        <option value="Chapter Quiz">Chapter Quiz</option>
                      </Select>
                      <Select
                        label="Linked CDE / LDE (Optional Filter)"
                        value={draftTest.linkedEventId ?? resolveLinkedEventId(draftTest)}
                        onChange={(e) =>
                          setDraftTest({ ...draftTest, linkedEventId: e.target.value })
                        }
                      >
                        <option value="">All Students (Degree / General Test)</option>
                        {CDE_LDE_CATALOG.slice()
                          .sort((a, b) => a.name.localeCompare(b.name))
                          .map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.name} ({ev.type})
                            </option>
                          ))}
                      </Select>
                      <Input
                        label="Passing Score (%)"
                        type="number"
                        min="0"
                        max="100"
                        value={draftTest.passingScore ?? 70}
                        onChange={(e) =>
                          setDraftTest({ ...draftTest, passingScore: Number(e.target.value) })
                        }
                      />
                    </div>

                    <Textarea
                      label="Directions for Students"
                      rows={Math.min(
                        8,
                        Math.max(
                          2,
                          Math.ceil((draftTest.directions || '').length / 95) +
                            ((draftTest.directions || '').match(/\n/g) || []).length
                        )
                      )}
                      value={draftTest.directions || ''}
                      onChange={(e) => setDraftTest({ ...draftTest, directions: e.target.value })}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Allowed Reference Link Label(s) (Optional — separate with commas)"
                        placeholder="e.g., Marigold Sheet, AzaMax Label"
                        value={draftTest.referenceLabel || ''}
                        onChange={(e) =>
                          setDraftTest({ ...draftTest, referenceLabel: e.target.value })
                        }
                      />
                      <Input
                        label="Allowed Reference URL(s) (Optional — separate with commas)"
                        placeholder="https://link1.pdf, https://link2.pdf"
                        value={draftTest.referenceUrl || ''}
                        onChange={(e) =>
                          setDraftTest({ ...draftTest, referenceUrl: e.target.value })
                        }
                      />
                    </div>
                  </Card>

                  {/* Bulk Paste Questions Importer */}
                  <Card className="bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-ffa-blue dark:text-ffa-gold">
                          Bulk Paste Questions from Word or Google Docs
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Paste numbered questions with A/B/C/D options (put a <code>*</code> before
                          the right answer, or add <code>Answer: B</code> below each question).
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setShowBulkPaste((s) => !s)}
                      >
                        {showBulkPaste ? 'Hide Bulk Paste' : 'Open Bulk Paste'}
                      </Button>
                    </div>

                    {showBulkPaste && (() => {
                      const previewQs = parseBulkQuestionsText(bulkPasteText);
                      const keyedPreview = previewQs.filter((q) => q.correctIndex !== null).length;
                      return (
                        <div className="space-y-3 pt-2 border-t border-blue-200 dark:border-blue-800">
                          <Textarea
                            label="Paste Questions Here"
                            rows={7}
                            placeholder={`1. What is the FFA Motto?\nA. Learning to lead\n*B. Learning to Do, Doing to Learn, Earning to Live, Living to Serve\nC. Agriculture is our future\nD. Blue and Gold\n\n2. What year was FFA founded?\nA. 1917\nB. 1928\nC. 1933\nD. 1969\nAnswer: B`}
                            value={bulkPasteText}
                            onChange={(e) => setBulkPasteText(e.target.value)}
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                              {previewQs.length > 0
                                ? `Detected ${previewQs.length} question${previewQs.length === 1 ? '' : 's'} (${keyedPreview} with answer keys)`
                                : 'Paste formatted questions above to preview count'}
                            </span>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                disabled={previewQs.length === 0}
                                onClick={() => {
                                  const existing = (draftTest.questions || []).filter(
                                    (q) => q.prompt !== 'Enter your first question here...'
                                  );
                                  setDraftTest({
                                    ...draftTest,
                                    questions: [...existing, ...previewQs],
                                  });
                                  setBulkPasteText('');
                                  setShowBulkPaste(false);
                                }}
                              >
                                Append {previewQs.length || ''} Question{previewQs.length === 1 ? '' : 's'}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={previewQs.length === 0}
                                onClick={() => {
                                  if (
                                    (draftTest.questions || []).length > 1 &&
                                    !window.confirm('Replace all existing questions in this draft with the pasted questions?')
                                  ) {
                                    return;
                                  }
                                  setDraftTest({ ...draftTest, questions: previewQs });
                                  setBulkPasteText('');
                                  setShowBulkPaste(false);
                                }}
                              >
                                Replace All ({previewQs.length || 0})
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </Card>

                  {/* Questions List */}
                  <div className="space-y-3">
                    {(draftTest.questions || []).map((q, qIdx) => {
                      const needsKey = q.correctIndex === null || q.correctIndex === undefined;
                      return (
                        <Card
                          key={q.id}
                          className={`space-y-3 ${needsKey ? 'border-amber-400 dark:border-amber-600' : ''
                            }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <Badge tone="blue">Question {qIdx + 1}</Badge>
                              {needsKey ? (
                                <Badge tone="amber">Answer Key Not Set</Badge>
                              ) : (
                                <Badge tone="green">
                                  Correct: {LETTERS[q.correctIndex] || q.correctIndex + 1}
                                </Badge>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const next = draftTest.questions.filter((_, i) => i !== qIdx);
                                setDraftTest({ ...draftTest, questions: next });
                              }}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              title="Delete question"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <Textarea
                            label="Question Prompt"
                            rows={Math.min(
                              12,
                              Math.max(
                                2,
                                Math.ceil((q.prompt || '').length / 90) +
                                  ((q.prompt || '').match(/\n/g) || []).length
                              )
                            )}
                            value={q.prompt}
                            onChange={(e) => {
                              const next = [...draftTest.questions];
                              next[qIdx] = { ...q, prompt: e.target.value };
                              setDraftTest({ ...draftTest, questions: next });
                            }}
                          />

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-slate-500">
                                Answer Choices (Click circle to mark the correct answer)
                              </span>
                              {!needsKey && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...draftTest.questions];
                                    next[qIdx] = { ...q, correctIndex: null };
                                    setDraftTest({ ...draftTest, questions: next });
                                  }}
                                  className="text-[11px] text-slate-500 hover:underline cursor-pointer"
                                >
                                  Clear Answer Key
                                </button>
                              )}
                            </div>

                            {(q.options || []).map((opt, optIdx) => {
                              const isCorrect = Number(q.correctIndex) === optIdx && !needsKey;
                              return (
                                <div key={optIdx} className="flex items-start gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...draftTest.questions];
                                      next[qIdx] = { ...q, correctIndex: optIdx };
                                      setDraftTest({ ...draftTest, questions: next });
                                    }}
                                    className={`w-7 h-7 mt-1 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 cursor-pointer transition-colors ${isCorrect
                                        ? 'bg-emerald-600 border-emerald-600 text-white'
                                        : 'border-slate-300 dark:border-slate-600 text-slate-500 hover:border-emerald-500'
                                      }`}
                                    title="Mark as correct answer"
                                  >
                                    {LETTERS[optIdx] || optIdx + 1}
                                  </button>
                                  <textarea
                                    rows={Math.min(5, Math.max(1, Math.ceil((opt || '').length / 80)))}
                                    value={opt}
                                    onChange={(e) => {
                                      const next = [...draftTest.questions];
                                      const opts = [...q.options];
                                      opts[optIdx] = e.target.value;
                                      next[qIdx] = { ...q, options: opts };
                                      setDraftTest({ ...draftTest, questions: next });
                                    }}
                                    className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 resize-y"
                                  />
                                  {q.options.length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = [...draftTest.questions];
                                        const opts = q.options.filter((_, i) => i !== optIdx);
                                        let nextCorrect = q.correctIndex;
                                        if (nextCorrect === optIdx) nextCorrect = null;
                                        else if (nextCorrect > optIdx) nextCorrect -= 1;
                                        next[qIdx] = { ...q, options: opts, correctIndex: nextCorrect };
                                        setDraftTest({ ...draftTest, questions: next });
                                      }}
                                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                      title="Remove option"
                                    >
                                      <XCircle className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}

                            <button
                              type="button"
                              onClick={() => {
                                const next = [...draftTest.questions];
                                next[qIdx] = { ...q, options: [...q.options, ''] };
                                setDraftTest({ ...draftTest, questions: next });
                              }}
                              className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline cursor-pointer"
                            >
                              + Add Option
                            </button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <Button
                      type="button"
                      variant="secondary"
                      icon={Plus}
                      onClick={() => {
                        setDraftTest({
                          ...draftTest,
                          questions: [
                            ...(draftTest.questions || []),
                            {
                              id: `q_${Date.now()}`,
                              prompt: '',
                              options: ['', '', '', ''],
                              correctIndex: null,
                            },
                          ],
                        });
                      }}
                    >
                      Add Question
                    </Button>
                    <Button icon={Save} onClick={handleSaveDraft} disabled={savingDraft}>
                      {savingDraft ? 'Saving...' : 'Save Test & Answer Key'}
                    </Button>
                  </div>
                </div>
              )}

              {/* TAB 3: SUBMISSIONS & GRADES */}
              {advisorTab === 'grades' && (() => {
                const currentTestSubCount = submissions.filter((s) => s.testId === activeTest.id).length;
                const scopedSubs =
                  gradesScope === 'current'
                    ? submissions.filter((s) => s.testId === activeTest.id)
                    : submissions;
                const visibleSubs = (
                  gradesStudentFilter === 'all'
                    ? scopedSubs
                    : scopedSubs.filter((s) => s.userId === gradesStudentFilter)
                )
                  .slice()
                  .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

                const submitterIds = Array.from(new Set(submissions.map((s) => s.userId).filter(Boolean)));
                const submitterOptions = submitterIds
                  .map((id) => ({
                    id,
                    name: getUserName(
                      id,
                      submissions.find((s) => s.userId === id)?.studentName || 'Member'
                    ),
                  }))
                  .sort((a, b) => a.name.localeCompare(b.name));

                return (
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold">
                        {gradesScope === 'all'
                          ? `All Student Submissions & Grades (${visibleSubs.length})`
                          : `Student Submissions — ${activeTest.title}`}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {gradesScope === 'all'
                          ? 'Showing attempts across all exams, newest first.'
                          : 'Showing attempts for the currently selected exam only.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
                        <button
                          type="button"
                          onClick={() => setGradesScope('all')}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                            gradesScope === 'all'
                              ? 'bg-white dark:bg-slate-950 text-ffa-blue dark:text-ffa-gold shadow-xs'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          All Tests ({submissions.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setGradesScope('current')}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                            gradesScope === 'current'
                              ? 'bg-white dark:bg-slate-950 text-ffa-blue dark:text-ffa-gold shadow-xs'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          This Test Only ({currentTestSubCount})
                        </button>
                      </div>

                      {submitterOptions.length > 0 && (
                        <select
                          value={gradesStudentFilter}
                          onChange={(e) => setGradesStudentFilter(e.target.value)}
                          aria-label="Filter submissions by student"
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold"
                        >
                          <option value="all">All Students</option>
                          {submitterOptions.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      )}

                      {gradesScope === 'current' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={RefreshCw}
                          onClick={() => handleRegradeAll(activeTest)}
                        >
                          Re-Grade All
                        </Button>
                      )}
                    </div>
                  </div>

                  {visibleSubs.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-6">
                      {gradesScope === 'all'
                        ? 'No students have submitted any tests yet.'
                        : 'No students have submitted this test yet.'}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {visibleSubs.map((sub) => {
                          const isOpen = expandedSubId === sub.id;
                          const subTest = tests.find((t) => t.id === sub.testId) || activeTest;
                          return (
                            <div
                              key={sub.id}
                              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-bold text-sm">
                                      {getUserName(sub.userId, sub.studentName)}
                                    </p>
                                    {gradesScope === 'all' && (
                                      <Badge tone="blue">{subTest?.title || sub.testTitle || 'FFA Exam'}</Badge>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    Submitted {formatDate(sub.submittedDate)} · {sub.correctCount} /{' '}
                                    {sub.keyedCount} keyed correct
                                    {sub.unkeyedCount > 0
                                      ? ` (${sub.unkeyedCount} unkeyed)`
                                      : ''}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge tone={sub.passed ? 'green' : 'gold'}>
                                    {sub.percent !== null ? `${sub.percent}%` : 'Pending Key'} ·{' '}
                                    {sub.passed ? 'PASSED' : 'Below Passing'}
                                  </Badge>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => setExpandedSubId(isOpen ? null : sub.id)}
                                  >
                                    {isOpen ? 'Hide Answers' : 'Review Answers'}
                                  </Button>
                                  <button
                                    onClick={() => {
                                      if (confirm('Delete this submission?')) {
                                        removeSubmission(sub.id);
                                      }
                                    }}
                                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                    title="Delete submission"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {isOpen && (
                                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                                  {(subTest?.questions || []).map((q, idx) => {
                                    const chosenIdx = sub.answers?.[q.id];
                                    const hasKey =
                                      q.correctIndex !== null && q.correctIndex !== undefined;
                                    const isRight =
                                      hasKey && Number(chosenIdx) === Number(q.correctIndex);
                                    return (
                                      <div
                                        key={q.id}
                                        className="flex flex-wrap items-start justify-between gap-2 py-1"
                                      >
                                        <span className="font-medium">
                                          {idx + 1}. {q.prompt}
                                        </span>
                                        <span
                                          className={
                                            !hasKey
                                              ? 'text-amber-600 font-semibold'
                                              : isRight
                                                ? 'text-emerald-600 font-semibold'
                                                : 'text-red-600 font-semibold'
                                          }
                                        >
                                          Answered:{' '}
                                          {chosenIdx !== undefined
                                            ? `${LETTERS[chosenIdx]}) ${q.options?.[chosenIdx] || ''}`
                                            : 'Blank'}
                                          {hasKey && !isRight
                                            ? ` (Key: ${LETTERS[q.correctIndex]})`
                                            : ''}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  )}
                </Card>
                );
              })()}
            </>
          )}
        </div>
      ) : (
        /* STUDENT VIEW */
        (() => {
          const myRelevantTests = tests.filter((test) => {
            const linkedId = resolveLinkedEventId(test);
            return !linkedId || mySignedUpEventIds.has(linkedId);
          });
          const displayedTests = showAllStudentTests ? tests : myRelevantTests;

          return (
            <div className="space-y-4">
              {tests.length > myRelevantTests.length && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    Showing <strong>{displayedTests.length}</strong> test
                    {displayedTests.length === 1 ? '' : 's'} for your Degree &amp; signed-up CDEs/LDEs.
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllStudentTests((s) => !s)}
                    className="font-semibold text-ffa-blue dark:text-ffa-gold hover:underline cursor-pointer"
                  >
                    {showAllStudentTests
                      ? `Show Only My Events (${myRelevantTests.length})`
                      : `Show All Chapter Practice Exams (${tests.length})`}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {displayedTests.map((test) => {
            const isOpenPractice = Boolean(test.openPractice);
            const isUnlocked = isOpenPractice || (test.unlockedStudentIds || []).includes(uid);
            const mySubs = submissions
              .filter((s) => s.testId === test.id && s.userId === uid)
              .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            const latest = mySubs[0];

            return (
              <Card key={test.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="blue">{test.category || 'FFA Test'}</Badge>
                    {isOpenPractice ? (
                      <Badge tone="green">Open Practice</Badge>
                    ) : isUnlocked ? (
                      <Badge tone="green">Unlocked</Badge>
                    ) : (
                      <Badge tone="slate">Locked</Badge>
                    )}
                  </div>
                  <h3 className="font-bold text-base">{test.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {test.questions?.length || 0} questions · Passing score:{' '}
                    {test.passingScore || 70}%
                  </p>
                  {latest && (
                    <div
                      className={`p-3 rounded-xl text-xs border ${latest.passed
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                          : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                        }`}
                    >
                      <p className="font-bold">
                        Latest ({formatDate(latest.submittedDate)}):{' '}
                        {latest.percent !== null
                          ? `${latest.percent}% (${latest.correctCount}/${latest.keyedCount})`
                          : 'Submitted — Pending Advisor Key'}
                        {mySubs.length > 1 && (
                          <span className="ml-2 font-normal">
                            · Attempts: {mySubs.length} · Best:{' '}
                            {Math.max(...mySubs.map((s) => s.percent ?? 0))}%
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5">
                        {latest.passed
                          ? 'Congratulations — you passed!'
                          : isOpenPractice
                            ? 'Keep practicing — you can retake this practice exam anytime!'
                            : 'Ask your Advisor to unlock a retake when you are ready.'}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  {isUnlocked ? (
                    <Button
                      icon={ClipboardList}
                      onClick={() => {
                        setStudentAnswers({});
                        setTakingTestId(test.id);
                      }}
                      className="w-full"
                    >
                      {isOpenPractice
                        ? latest
                          ? 'Retake Practice Exam'
                          : 'Start Practice Exam'
                        : latest
                          ? 'Start Retake'
                          : 'Start Test'}
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-slate-500 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>Locked — ask your Advisor to unlock this test for you.</span>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
              </div>
            </div>
          );
        })()
      )}
    </div>
  );
}
