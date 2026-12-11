import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  Users,
  BookOpen,
  ExternalLink,
  HelpCircle,
  CheckSquare,
  Link as LinkIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { CDE_LDE_CATALOG, isAdvisor, isOfficer } from '../data/constants';
import { OFFICIAL_FFA_HUB_LINKS, getStudyDataForEvent } from '../data/cdeResources';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  PageHeader,
  EmptyState,
  FileUploadField,
} from '../components/UI';

export default function CdeLdePage() {
  const { profile } = useAuth();
  const { data: signups, add, update, remove } = useCollection('cdeSignups');
  const { data: users } = useCollection('users');
  const { data: cdeConfig } = useCollection('cdeCatalogConfig');
  const {
    data: customResources,
    add: addResource,
    remove: removeResource,
  } = useCollection('cdeResources');

  const uid = profile?.uid || profile?.id;
  const canAddResources = isAdvisor(profile) || isOfficer(profile);
  const mySignups = signups.filter((s) => s.userId === uid);
  const myEventIds = new Set(mySignups.map((s) => s.eventId));

  // Build active catalog respecting Advisor 3-state availability
  const configMap = new Map(cdeConfig.map((c) => [c.id, c]));
  const resolveAvailability = (cfg, fallback = 'offered') => {
    if (!cfg) return fallback;
    if (cfg.availability) return cfg.availability;
    return cfg.enabled === false ? 'not_in_maine' : fallback;
  };
  const visibleDefaults = CDE_LDE_CATALOG.map((ev) => ({
    ...ev,
    availability: resolveAvailability(configMap.get(ev.id), ev.defaultAvailability || 'offered'),
  })).filter((ev) => ev.availability !== 'hidden');

  const visibleCustom = cdeConfig
    .filter((c) => c.custom)
    .map((c) => ({ ...c, availability: resolveAvailability(c) }))
    .filter((c) => c.availability !== 'hidden');

  const allVisibleCatalog = [...visibleCustom, ...visibleDefaults];
  const notInMaineCount = allVisibleCatalog.filter((e) => e.availability === 'not_in_maine').length;

  const [tab, setTab] = useState('my'); // 'my' | 'catalog' | 'roster'
  const [typeFilter, setTypeFilter] = useState('All');
  const [showNotInMaine, setShowNotInMaine] = useState(false);
  const [query, setQuery] = useState('');

  // Interactive Study & Quiz UI state
  const [expandedStudyId, setExpandedStudyId] = useState(null);
  const [activeQuizSignupId, setActiveQuizSignupId] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Advisor/Officer add custom resource state
  const [resourceEventId, setResourceEventId] = useState(null);
  const [resForm, setResForm] = useState({ title: '', url: '', file: null });

  const activeCatalog = showNotInMaine
    ? allVisibleCatalog
    : allVisibleCatalog.filter((e) => e.availability === 'offered');

  const formatBadgeInfo = (ev) => {
    const size = ev.teamSize || '';
    if (/individual/i.test(size) && /team/i.test(size)) {
      return { label: 'Individual / Team', tone: 'blue' };
    }
    if (/individual/i.test(size)) {
      return { label: 'Individual', tone: 'gold' };
    }
    return { label: 'Team', tone: 'green' };
  };

  const filteredCatalog = activeCatalog
    .filter((ev) => {
      const matchesType = typeFilter === 'All' || ev.type === typeFilter;
      const matchesQuery =
        !query.trim() ||
        ev.name.toLowerCase().includes(query.toLowerCase()) ||
        (ev.summary || '').toLowerCase().includes(query.toLowerCase());
      return matchesType && matchesQuery;
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  const filteredCdes = filteredCatalog.filter((ev) => ev.type === 'CDE');
  const filteredLdes = filteredCatalog.filter((ev) => ev.type === 'LDE');

  const handleSignUp = async (ev) => {
    if (myEventIds.has(ev.id)) return;
    await add({
      eventId: ev.id,
      eventName: ev.name,
      eventType: ev.type,
      userId: uid,
      userName: profile?.name || 'Member',
      status: 'interested',
      progress: 0,
      completedSteps: [],
      bestQuizScore: null,
      notes: '',
      updatedAt: new Date().toISOString(),
    });
    setTab('my');
  };

  const toggleChecklistStep = async (signup, stepIndex, totalSteps) => {
    const current = signup.completedSteps || [];
    const next = current.includes(stepIndex)
      ? current.filter((i) => i !== stepIndex)
      : [...current, stepIndex];
    const pct = totalSteps > 0 ? Math.round((next.length / totalSteps) * 100) : signup.progress || 0;
    await update(signup.id, {
      completedSteps: next,
      progress: pct,
      status: pct === 100 ? 'ready' : pct > 0 ? 'practicing' : 'interested',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleGradeQuiz = async (signup, quizQuestions) => {
    let correct = 0;
    quizQuestions.forEach((q, idx) => {
      if (Number(quizAnswers[idx]) === q.answer) correct += 1;
    });
    const scorePct = Math.round((correct / quizQuestions.length) * 100);
    setQuizSubmitted(true);
    const best = Math.max(scorePct, signup.bestQuizScore || 0);
    await update(signup.id, {
      bestQuizScore: best,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddResource = async (e, eventId) => {
    e.preventDefault();
    if (!resForm.title.trim() || (!resForm.url.trim() && !resForm.file)) return;
    await addResource({
      eventId,
      title: resForm.title.trim(),
      url: resForm.file?.url || resForm.url.trim(),
      addedBy: profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Officer',
    });
    setResForm({ title: '', url: '', file: null });
    setResourceEventId(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Career & Leadership Development</Badge>}
        title="CDEs & LDEs"
        subtitle="Sign up for Maine & National FFA events, study official handbooks, check off competencies to track progress, and take practice quizzes."
        actions={
          <Button icon={Plus} onClick={() => setTab('catalog')}>
            Browse & Sign Up
          </Button>
        }
      />

      {/* Official FFA Study Hubs Bar */}
      <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <BookOpen className="w-4 h-4 text-ffa-blue dark:text-ffa-gold shrink-0" />
          <span className="font-bold text-ffa-blue dark:text-blue-200">Official FFA Resources:</span>
          {OFFICIAL_FFA_HUB_LINKS.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-ffa-blue dark:text-ffa-gold font-semibold hover:underline"
            >
              {link.label} <ExternalLink className="w-3 h-3" />
            </a>
          ))}
          {customResources
            .filter((r) => r.eventId === '__official__')
            .map((r) => (
              <span
                key={r.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-ffa-blue dark:text-ffa-gold font-semibold"
              >
                <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                  {r.title} <ExternalLink className="w-3 h-3" />
                </a>
                {canAddResources && (
                  <button
                    onClick={() => removeResource(r.id)}
                    className="text-slate-400 hover:text-red-600 ml-1 cursor-pointer"
                    title="Remove link"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-300">
          <strong>How to use the National FFA CDE &amp; LDE Handbooks link:</strong> Open the link
          above, find your event in the list, and click the <strong>+</strong> next to the event
          name to expand its official <strong>Handbook</strong>, <strong>Past Tests &amp; Practicums</strong>,
          and study materials.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'my', label: `My Events & Study Hub (${mySignups.length})` },
          { id: 'catalog', label: `Event Catalog (${activeCatalog.length})` },
          { id: 'resources', label: `Study Resources Library` },
          { id: 'roster', label: `Chapter Sign-Ups (${signups.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: My Events & Study Hub */}
      {tab === 'my' && (
        mySignups.length === 0 ? (
          <EmptyState
            icon={Award}
            title="You haven’t signed up for a CDE or LDE yet"
            description="Open the Event Catalog to join an event, unlock its study checklist, and take practice quizzes."
            action={<Button onClick={() => setTab('catalog')}>Explore CDEs & LDEs</Button>}
          />
        ) : (
          <div className="space-y-4">
            {mySignups.map((item) => {
              const study = getStudyDataForEvent(item.eventId, item.eventName);
              const eventCustomRes = customResources.filter((r) => r.eventId === item.eventId);
              const isStudyOpen = expandedStudyId === item.id;
              const isQuizOpen = activeQuizSignupId === item.id;
              const completed = item.completedSteps || [];

              return (
                <Card key={item.id} className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <Badge tone={item.eventType === 'LDE' ? 'purple' : 'blue'}>
                          {item.eventType}
                        </Badge>
                        <select
                          value={item.status}
                          onChange={(e) =>
                            update(item.id, {
                              status: e.target.value,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          className="text-xs font-semibold rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5"
                        >
                          <option value="interested">Interested</option>
                          <option value="practicing">Practicing</option>
                          <option value="ready">Contest Ready</option>
                          <option value="competed">Competed</option>
                        </select>
                        {item.bestQuizScore !== null && item.bestQuizScore !== undefined && (
                          <Badge tone="green">Best Quiz: {item.bestQuizScore}%</Badge>
                        )}
                      </div>
                      <h3 className="text-xl font-bold">{item.eventName}</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant={isStudyOpen ? 'primary' : 'secondary'}
                        icon={CheckSquare}
                        onClick={() => setExpandedStudyId(isStudyOpen ? null : item.id)}
                      >
                        Study Checklist & Links
                      </Button>
                      {study.quiz.length > 0 && (
                        <Button
                          size="sm"
                          variant={isQuizOpen ? 'gold' : 'secondary'}
                          icon={HelpCircle}
                          onClick={() => {
                            if (isQuizOpen) {
                              setActiveQuizSignupId(null);
                            } else {
                              setActiveQuizSignupId(item.id);
                              setQuizAnswers({});
                              setQuizSubmitted(false);
                            }
                          }}
                        >
                          Practice Quiz ({study.quiz.length})
                        </Button>
                      )}
                      <button
                        onClick={() => remove(item.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Drop event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>
                        Preparation Progress ({completed.length}/{study.checklist.length} competencies)
                      </span>
                      <span>{item.progress || 0}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-ffa-gold transition-all"
                        style={{ width: `${item.progress || 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Expanded Study Checklist + Resources */}
                  {isStudyOpen && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4">
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-ffa-blue dark:text-ffa-gold">
                          Study Checklist (Check off as you master each skill)
                        </h4>
                        {study.checklist.map((step, idx) => {
                          const done = completed.includes(idx);
                          return (
                            <label
                              key={idx}
                              className="flex items-start gap-2.5 text-sm cursor-pointer p-1.5 rounded hover:bg-white dark:hover:bg-slate-900"
                            >
                              <input
                                type="checkbox"
                                checked={done}
                                onChange={() =>
                                  toggleChecklistStep(item, idx, study.checklist.length)
                                }
                                className="mt-1 accent-ffa-blue dark:accent-ffa-gold"
                              />
                              <span className={done ? 'line-through text-slate-400' : ''}>
                                {step}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      {/* Chapter / Advisor Study Links */}
                      <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Chapter Study Guides & Practice Links
                          </h4>
                          {canAddResources && (
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={Plus}
                              onClick={() =>
                                setResourceEventId(
                                  resourceEventId === item.eventId ? null : item.eventId
                                )
                              }
                            >
                              Add Resource
                            </Button>
                          )}
                        </div>

                        {resourceEventId === item.eventId && canAddResources && (
                          <form
                            onSubmit={(e) => handleAddResource(e, item.eventId)}
                            className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <Input
                                label="Resource Title"
                                placeholder="e.g., Maine Tree ID Quizlet / Past Exam PDF"
                                value={resForm.title}
                                onChange={(e) => setResForm({ ...resForm, title: e.target.value })}
                                required
                              />
                              <Input
                                label="Web Link (URL)"
                                placeholder="https://..."
                                value={resForm.url}
                                onChange={(e) => setResForm({ ...resForm, url: e.target.value })}
                              />
                            </div>
                            <FileUploadField
                              folder={`CDE-LDE Resources/${item.eventName}`}
                              label="Or Upload Study Guide to Google Drive"
                              value={resForm.file}
                              onChange={(file) => setResForm({ ...resForm, file })}
                            />
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => setResourceEventId(null)}
                              >
                                Cancel
                              </Button>
                              <Button type="submit" size="sm">
                                Save Resource
                              </Button>
                            </div>
                          </form>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {OFFICIAL_FFA_HUB_LINKS.map((l) => (
                            <a
                              key={l.url}
                              href={l.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                            >
                              <LinkIcon className="w-3.5 h-3.5" /> {l.label}
                            </a>
                          ))}
                          {(study.links || []).map((l) => (
                            <a
                              key={l.url}
                              href={l.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-ffa-blue dark:text-blue-200 hover:underline"
                            >
                              <LinkIcon className="w-3.5 h-3.5" /> {l.label}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                          {eventCustomRes.map((r) => (
                            <div
                              key={r.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-semibold"
                            >
                              <a
                                href={r.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-amber-900 dark:text-amber-200 hover:underline inline-flex items-center gap-1"
                              >
                                {r.title} <ExternalLink className="w-3 h-3" />
                              </a>
                              {canAddResources && (
                                <button
                                  onClick={() => removeResource(r.id)}
                                  className="text-slate-400 hover:text-red-600 ml-1 cursor-pointer"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Built-in Practice Quiz */}
                  {isQuizOpen && study.quiz.length > 0 && (
                    <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                          {item.eventName} — Self-Check Practice Quiz
                        </h4>
                        <button
                          onClick={() => setActiveQuizSignupId(null)}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Close Quiz
                        </button>
                      </div>

                      <div className="space-y-4">
                        {study.quiz.map((q, qIdx) => {
                          const chosen = quizAnswers[qIdx];
                          const isCorrect = quizSubmitted && Number(chosen) === q.answer;
                          return (
                            <div
                              key={qIdx}
                              className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                            >
                              <p className="text-sm font-semibold">
                                {qIdx + 1}. {q.q}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {q.options.map((opt, optIdx) => (
                                  <label
                                    key={optIdx}
                                    className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer ${
                                      quizSubmitted && optIdx === q.answer
                                        ? 'bg-emerald-50 border-emerald-400 dark:bg-emerald-950/50 font-semibold'
                                        : quizSubmitted && Number(chosen) === optIdx && !isCorrect
                                        ? 'bg-red-50 border-red-400 dark:bg-red-950/50'
                                        : Number(chosen) === optIdx
                                        ? 'bg-blue-50 border-ffa-blue dark:bg-blue-950/40'
                                        : 'border-slate-200 dark:border-slate-700'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`quiz_${item.id}_${qIdx}`}
                                      disabled={quizSubmitted}
                                      checked={Number(chosen) === optIdx}
                                      onChange={() =>
                                        setQuizAnswers({ ...quizAnswers, [qIdx]: optIdx })
                                      }
                                    />
                                    <span>{opt}</span>
                                  </label>
                                ))}
                              </div>
                              {quizSubmitted && (
                                <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                                  <strong>Explanation:</strong> {q.explain}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between">
                        {quizSubmitted ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setQuizAnswers({});
                              setQuizSubmitted(false);
                            }}
                          >
                            Retake Practice Quiz
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleGradeQuiz(item, study.quiz)}
                          >
                            Check My Answers
                          </Button>
                        )}
                        {quizSubmitted && (
                          <Badge tone="green">
                            Score saved! Best: {item.bestQuizScore ?? 0}%
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Personal Practice Notes */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      My Practice & Study Notes
                    </label>
                    <textarea
                      rows={2}
                      value={item.notes || ''}
                      onChange={(e) =>
                        update(item.id, {
                          notes: e.target.value,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      placeholder="Add practice dates, study notes, or goals..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ffa-blue dark:focus:ring-ffa-gold"
                    />
                  </div>
                </Card>
              );
            })}
          </div>
        )
      )}

      {/* Tab 2: Event Catalog */}
      {tab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search Forestry, Vet Science, Parliamentary Procedure..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-ffa-blue dark:focus:ring-ffa-gold"
              />
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              {['All', 'CDE', 'LDE'].map((f) => (
                <button
                  key={f}
                  onClick={() => setTypeFilter(f)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    typeFilter === f
                      ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {f}
                </button>
              ))}
              {notInMaineCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowNotInMaine((s) => !s)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                    showNotInMaine
                      ? 'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {showNotInMaine ? 'Showing' : 'Show'} Not Offered in Maine ({notInMaineCount})
                </button>
              )}
            </div>
          </div>

          {[
            { heading: 'Career Development Events (CDEs)', items: filteredCdes, show: typeFilter !== 'LDE' },
            { heading: 'Leadership Development Events (LDEs)', items: filteredLdes, show: typeFilter !== 'CDE' },
          ]
            .filter((sec) => sec.show && sec.items.length > 0)
            .map((sec) => (
              <div key={sec.heading} className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-ffa-blue dark:text-ffa-gold">
                    {sec.heading} ({sec.items.length})
                  </h2>
                  <span className="text-[11px] text-slate-500">Alphabetical (A–Z)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sec.items.map((ev) => {
                    const signedUp = myEventIds.has(ev.id);
                    const count = signups.filter((s) => s.eventId === ev.id).length;
                    const fmtBadge = formatBadgeInfo(ev);
                    const notInMaine = ev.availability === 'not_in_maine';
                    return (
                      <Card
                        key={ev.id}
                        className={`flex flex-col justify-between gap-4 ${
                          notInMaine ? 'opacity-90 border-dashed border-amber-300 dark:border-amber-800' : ''
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone={ev.type === 'LDE' ? 'purple' : 'blue'}>{ev.type}</Badge>
                              <Badge tone={fmtBadge.tone}>{fmtBadge.label}</Badge>
                              {ev.level === 'State-Only' && <Badge tone="slate">Maine Only</Badge>}
                            </div>
                            <span className="text-[11px] text-slate-500 font-medium">{ev.teamSize}</span>
                          </div>
                          {notInMaine && (
                            <Badge tone="gold">Not Offered in Maine — Ask Advisor</Badge>
                          )}
                          <h3 className="font-bold text-base">{ev.name}</h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {ev.summary}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" /> {count} {notInMaine ? 'interested' : 'signed up'}
                          </span>
                          {signedUp ? (
                            <Badge tone="green">
                              <CheckCircle2 className="w-3 h-3 mr-1" /> {notInMaine ? 'Interested' : 'Signed Up'}
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              variant={notInMaine ? 'secondary' : 'primary'}
                              onClick={() => handleSignUp(ev)}
                            >
                              {notInMaine ? 'Express Interest' : 'Sign Up'}
                            </Button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Tab 3: Chapter Roster (Grouped A–Z by Event Name) */}
      {tab === 'roster' && (
        signups.length === 0 ? (
          <Card>
            <h2 className="text-base font-bold mb-2">All Chapter CDE &amp; LDE Sign-Ups</h2>
            <p className="text-sm text-slate-500 py-8 text-center">No sign-ups yet.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {Object.entries(
              signups.reduce((acc, s) => {
                const key = s.eventName || 'Other Event';
                if (!acc[key]) acc[key] = { eventType: s.eventType || 'CDE', members: [] };
                acc[key].members.push(s);
                return acc;
              }, {})
            )
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([eventName, group]) => {
                const sortedMembers = [...group.members].sort((a, b) => {
                  const nameA = (users.find((u) => (u.uid || u.id) === a.userId)?.name || a.userName || '');
                  const nameB = (users.find((u) => (u.uid || u.id) === b.userId)?.name || b.userName || '');
                  return nameA.localeCompare(nameB);
                });
                return (
                  <Card key={eventName} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold">{eventName}</h3>
                        <Badge tone={group.eventType === 'LDE' ? 'purple' : 'blue'}>
                          {group.eventType}
                        </Badge>
                      </div>
                      <Badge tone="green">
                        <Users className="w-3 h-3 mr-1" />
                        {sortedMembers.length} member{sortedMembers.length === 1 ? '' : 's'}
                      </Badge>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                            <th className="py-2 pr-4">Member</th>
                            <th className="py-2 pr-4">Status</th>
                            <th className="py-2 pr-4">Progress</th>
                            <th className="py-2 pr-4">Best Quiz</th>
                            <th className="py-2">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {sortedMembers.map((s) => {
                            const liveUser = users.find((u) => (u.uid || u.id) === s.userId);
                            const displayName = liveUser?.name || s.userName;
                            return (
                              <tr key={s.id}>
                                <td className="py-2.5 pr-4 font-semibold">{displayName}</td>
                                <td className="py-2.5 pr-4 capitalize text-xs">{s.status}</td>
                                <td className="py-2.5 pr-4 font-semibold">{s.progress || 0}%</td>
                                <td className="py-2.5 pr-4 font-semibold">
                                  {s.bestQuizScore !== null && s.bestQuizScore !== undefined
                                    ? `${s.bestQuizScore}%`
                                    : '—'}
                                </td>
                                <td className="py-2.5 text-xs text-slate-500 max-w-xs truncate">
                                  {s.notes || '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                );
              })}
          </div>
        )
      )}

      {/* Tab 4: Study Resources Library (Advisors & Officers can add resources for ANY CDE/LDE) */}
      {tab === 'resources' && (
        <div className="space-y-4">
          {canAddResources && (
            <Card className="space-y-4">
              <div>
                <h2 className="text-base font-bold">Add Study Resource for Any CDE or LDE</h2>
                <p className="text-xs text-slate-500">
                  Attach Quizlets, National FFA handbooks, YouTube playlists, Box folders, or upload
                  PDFs/study guides to Google Drive for any event.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  const targetEventId = resourceEventId || '__official__';
                  handleAddResource(e, targetEventId);
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Select
                    label="CDE / LDE Event"
                    value={resourceEventId || '__official__'}
                    onChange={(e) => setResourceEventId(e.target.value)}
                  >
                    <option value="__official__">★ Official FFA Resources Bar (Top of Page)</option>
                    {activeCatalog.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name} ({ev.type})
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Resource Title"
                    placeholder="e.g., 2025 Plant ID Quizlet / Past Exam PDF"
                    value={resForm.title}
                    onChange={(e) => setResForm({ ...resForm, title: e.target.value })}
                    required
                  />
                  <Input
                    label="Web Link (URL)"
                    placeholder="https://..."
                    value={resForm.url}
                    onChange={(e) => setResForm({ ...resForm, url: e.target.value })}
                  />
                </div>
                <FileUploadField
                  folder={`CDE-LDE Resources/${
                    activeCatalog.find((ev) => ev.id === (resourceEventId || activeCatalog[0]?.id))
                      ?.name || 'General'
                  }`}
                  label="Or Upload Study Guide / PDF to Google Drive"
                  value={resForm.file}
                  onChange={(file) => setResForm({ ...resForm, file })}
                />
                <div className="flex justify-end">
                  <Button type="submit" icon={Plus}>
                    Add Study Resource
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeCatalog
              .map((ev) => {
                const study = getStudyDataForEvent(ev.id, ev.name);
                const builtInLinks = study.links || [];
                const addedLinks = customResources.filter((r) => r.eventId === ev.id);
                return { ev, builtInLinks, addedLinks };
              })
              .filter(({ builtInLinks, addedLinks }) => builtInLinks.length > 0 || addedLinks.length > 0)
              .map(({ ev, builtInLinks, addedLinks }) => (
                <Card key={ev.id} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-base">{ev.name}</h3>
                    <Badge tone={ev.type === 'LDE' ? 'purple' : 'blue'}>
                      {builtInLinks.length + addedLinks.length} resource
                      {builtInLinks.length + addedLinks.length === 1 ? '' : 's'}
                    </Badge>
                  </div>
                  <div className="space-y-1.5">
                    {builtInLinks.map((l) => (
                      <a
                        key={l.url}
                        href={l.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-ffa-blue dark:text-blue-200 hover:underline"
                      >
                        <span>{l.label}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ))}
                    {addedLinks.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs font-semibold"
                      >
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-amber-900 dark:text-amber-200 hover:underline inline-flex items-center gap-1.5 flex-1"
                        >
                          <span>{r.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        {canAddResources && (
                          <button
                            onClick={() => removeResource(r.id)}
                            className="text-slate-400 hover:text-red-600 cursor-pointer px-1"
                            title="Remove resource"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
