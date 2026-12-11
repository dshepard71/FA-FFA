import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';
import {
  Calendar,
  Newspaper,
  Camera,
  ClipboardCheck,
  Award,
  ExternalLink,
  Sun,
  Moon,
  LogOut,
  Globe,
  Eye,
  CheckCircle2,
  X,
  UserCheck,
  PenTool,
  FileText,
  Lightbulb,
  Send,
  Lock,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../services/firebase';
import { useAuth, IMPERSONATE_PRESETS } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCollection, addRecord, updateRecord } from '../services/dataStore';
import { formatDate, getDisplayImageUrl } from '../utils/format';
import { Card, Badge, Button, Input, Select, Textarea } from '../components/UI';
import InstallAppButton from '../components/InstallAppButton';

export default function ParentHubPage() {
  const {
    profile,
    logout,
    canImpersonate,
    impersonationId,
    setImpersonationId,
    isImpersonating,
  } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { data: volunteerSignups, update: updateSignup } = useCollection('volunteerSignups');
  const { data: cdeSignups } = useCollection('cdeSignups');

  const [news, setNews] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [events, setEvents] = useState([]);
  const [poa, setPoa] = useState([]);
  const [linkedStudents, setLinkedStudents] = useState([]);
  const [signedSlips, setSignedSlips] = useState([]);
  const [lightbox, setLightbox] = useState(null);
  const [signingCtx, setSigningCtx] = useState(null); // { trip, student }
  const [slipForm, setSlipForm] = useState({
    parentName: '',
    parentPhone: '',
    altParentPhone: '',
    emergencyName: '',
    emergencyPhone: '',
    emergencyRelation: '',
    signature: '',
    agreed: false,
  });
  const [submittingSlip, setSubmittingSlip] = useState(false);
  const [myPhone, setMyPhone] = useState(profile?.phone || '');
  const [phoneSaved, setPhoneSaved] = useState(false);
  const [mySuggestions, setMySuggestions] = useState([]);
  const [suggestionForm, setSuggestionForm] = useState({
    title: '',
    category: 'Parent & Family',
    details: '',
  });
  const [submittingSuggestion, setSubmittingSuggestion] = useState(false);
  const [suggestionSaved, setSuggestionSaved] = useState(false);

  useEffect(() => {
    setMyPhone(profile?.phone || '');
  }, [profile?.phone]);

  const handleSaveMyPhone = async (e) => {
    e.preventDefault();
    if (!uid) return;
    await updateRecord('users', uid, { phone: myPhone.trim() });
    setPhoneSaved(true);
    setTimeout(() => setPhoneSaved(false), 2500);
  };

  const uid = profile?.uid || profile?.id;
  const linkedIds = Array.isArray(profile?.linkedStudentIds) ? profile.linkedStudentIds : [];

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    const unsubs = [
      onSnapshot(
        query(collection(db, 'newsPosts'), where('status', '==', 'published')),
        (snap) => {
          setNews(
            snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
          );
        },
        () => {}
      ),
      onSnapshot(
        query(collection(db, 'chapterPhotos'), where('status', '==', 'approved')),
        (snap) => {
          setPhotos(
            snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
          );
        },
        () => {}
      ),
      onSnapshot(
        collection(db, 'calendarEvents'),
        (snap) => {
          setEvents(
            snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
          );
        },
        () => {}
      ),
      onSnapshot(
        collection(db, 'poaActivities'),
        (snap) => {
          setPoa(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        },
        () => {}
      ),
      uid
        ? onSnapshot(
            query(collection(db, 'tripPermissionSlips'), where('parentUid', '==', uid)),
            (snap) => {
              setSignedSlips(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
            },
            () => {}
          )
        : () => {},
      uid
        ? onSnapshot(
            query(collection(db, 'parentSuggestions'), where('userId', '==', uid)),
            (snap) => {
              setMySuggestions(
                snap.docs
                  .map((d) => ({ id: d.id, ...d.data() }))
                  .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
              );
            },
            () => {}
          )
        : () => {},
    ];

    return () => unsubs.forEach((u) => u());
  }, [uid]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || linkedIds.length === 0) {
      setLinkedStudents([]);
      return;
    }
    let cancelled = false;
    Promise.all(
      linkedIds.map(async (sid) => {
        try {
          const snap = await getDoc(doc(db, 'users', sid));
          return snap.exists() ? { id: snap.id, ...snap.data() } : null;
        } catch {
          return null;
        }
      })
    ).then((list) => {
      if (!cancelled) setLinkedStudents(list.filter(Boolean));
    });
    return () => {
      cancelled = true;
    };
  }, [linkedIds.join(',')]);

  const today = new Date().toISOString().slice(0, 10);
  const upcomingEvents = [
    ...events.map((e) => ({
      id: `cal-${e.id}`,
      title: e.title,
      date: e.date,
      location: e.location || 'Fryeburg Academy',
      category: e.category || 'Chapter Event',
    })),
    ...poa
      .filter((p) => p.targetDate)
      .map((p) => ({
        id: `poa-${p.id}`,
        title: p.title,
        date: p.targetDate,
        location: p.division || 'Program of Activities',
        category: 'POA Activity',
      })),
  ]
    .filter((ev) => !ev.date || ev.date >= today)
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
    .slice(0, 6);

  const openVolunteerOps = volunteerSignups
    .filter((v) => v.openToParents === true && (!v.date || v.date >= today))
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));

  const openSignModal = (trip, student) => {
    setSigningCtx({ trip, student });
    setSlipForm({
      parentName: profile?.name || student.parentName || '',
      parentPhone: profile?.phone || myPhone || student.parentPhone || '',
      altParentPhone: '',
      emergencyName: '',
      emergencyPhone: '',
      emergencyRelation: '',
      signature: '',
      agreed: false,
    });
  };

  const handleSubmitPermissionSlip = async (e) => {
    e.preventDefault();
    if (!signingCtx) return;
    if (!slipForm.agreed) {
      alert('Please check the consent box to confirm you read and agree to the field trip release.');
      return;
    }
    if (!slipForm.signature.trim()) {
      alert('Please type your full name as your digital signature.');
      return;
    }
    setSubmittingSlip(true);
    try {
      const { trip, student } = signingCtx;
      const sUid = student.uid || student.id;
      const todayIso = new Date().toISOString().slice(0, 10);
      await addRecord('tripPermissionSlips', {
        tripId: trip.id,
        tripTitle: trip.title,
        tripDate: trip.date || '',
        tripLocation: trip.location || '',
        studentUid: sUid,
        studentName: student.name || 'Student',
        parentUid: uid,
        parentName: slipForm.parentName.trim(),
        parentEmail: profile?.email || '',
        parentPhone: slipForm.parentPhone.trim(),
        altParentPhone: slipForm.altParentPhone.trim(),
        emergencyName: slipForm.emergencyName.trim(),
        emergencyPhone: slipForm.emergencyPhone.trim(),
        emergencyRelation: slipForm.emergencyRelation.trim(),
        signature: slipForm.signature.trim(),
        signedDate: todayIso,
        signedTimestamp: new Date().toISOString(),
        officialFormUrl: trip.formFile?.url || trip.formLinkUrl || '',
      });

      // Auto-check Permission Slip on the Trip roster
      const nextShifts = (trip.shifts || []).map((sh) => ({
        ...sh,
        volunteers: (sh.volunteers || []).map((v) =>
          v.uid === sUid ? { ...v, slip: true } : v
        ),
      }));
      await updateSignup(trip.id, { shifts: nextShifts });
      setSigningCtx(null);
    } finally {
      setSubmittingSlip(false);
    }
  };

  const handleToggleParentShift = async (sheet, shiftId) => {
    const nextShifts = (sheet.shifts || []).map((sh) => {
      if (sh.id !== shiftId) return sh;
      const vols = sh.volunteers || [];
      const alreadyIn = vols.some((v) => v.uid === uid);
      if (alreadyIn) {
        return { ...sh, volunteers: vols.filter((v) => v.uid !== uid) };
      }
      if (vols.length >= (Number(sh.maxSpots) || 99)) {
        return sh;
      }
      return {
        ...sh,
        volunteers: [
          ...vols,
          {
            uid,
            name: `${profile?.name || 'Parent'} (Parent)`,
            slip: false,
            medical: false,
            paid: false,
          },
        ],
      };
    });
    await updateSignup(sheet.id, { shifts: nextShifts });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-ffa-blue text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-ffa-gold text-ffa-blue font-black flex items-center justify-center shadow-sm">
              FFA
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base leading-tight">
                Fryeburg Academy FFA
              </div>
              <div className="text-[11px] text-ffa-gold font-semibold">
                Parent &amp; Guardian Hub
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canImpersonate && (
              <div className="flex items-center gap-1.5 bg-white/15 px-2.5 py-1 rounded-lg text-xs">
                <Eye className="w-3.5 h-3.5 text-ffa-gold" />
                <select
                  value={impersonationId}
                  onChange={(e) => setImpersonationId(e.target.value)}
                  className="bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="" className="text-slate-900">
                    Exit View As (Back to Advisor)
                  </option>
                  {IMPERSONATE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id} className="text-slate-900">
                      {p.label}
                    </option>
                  ))}
                </select>
                {isImpersonating && (
                  <button
                    onClick={() => setImpersonationId('')}
                    className="text-ffa-gold font-bold underline ml-1 cursor-pointer"
                  >
                    Exit
                  </button>
                )}
              </div>
            )}

            <InstallAppButton className="!bg-ffa-gold !text-slate-950 !border-ffa-gold hover:brightness-105" />

            <Link
              to="/public"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold"
            >
              <Globe className="w-3.5 h-3.5" />
              Public Site
            </Link>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-ffa-gold" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {/* Welcome Banner & Quick Parent Phone */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge tone="gold">Parent / Guardian Account</Badge>
            <h1 className="text-2xl sm:text-3xl font-black mt-1">
              Welcome, {profile?.name?.split(' ')[0] || 'Parent'}!
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Stay connected with Fryeburg Academy FFA events, chapter news, volunteer opportunities,
              and your student&apos;s activities.
            </p>
          </div>

          <form
            onSubmit={handleSaveMyPhone}
            className="flex items-end gap-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0"
          >
            <div className="w-44">
              <Input
                label="My Contact Phone"
                type="tel"
                placeholder="(207) 555-1234"
                value={myPhone}
                onChange={(e) => setMyPhone(e.target.value)}
              />
            </div>
            <Button type="submit" size="sm">
              {phoneSaved ? 'Saved ✓' : 'Save'}
            </Button>
          </form>
        </div>

        {/* Linked Student Snapshot */}
        <Card className="space-y-4 border-ffa-blue/25 dark:border-ffa-gold/25">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
              <h2 className="text-base font-bold">My Student&apos;s FFA Snapshot</h2>
            </div>
            <Badge tone="blue">Private to Your Family</Badge>
          </div>

          {linkedStudents.length === 0 ? (
            <p className="text-xs text-slate-500">
              Your account is not linked to a student profile yet. Ask the FFA Advisor to link your
              student in Advisor Console to see their CDE sign-ups and trip form status here.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {linkedStudents.map((stu) => {
                const sUid = stu.uid || stu.id;
                const stuCdes = cdeSignups.filter((c) => c.userId === sUid);
                const stuTrips = volunteerSignups.filter(
                  (v) =>
                    v.category === 'Trip / Conference' &&
                    (v.shifts || []).some((sh) =>
                      (sh.volunteers || []).some((vol) => vol.uid === sUid)
                    )
                );
                return (
                  <div
                    key={stu.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-base">{stu.name}</p>
                        <p className="text-xs text-slate-500">
                          {stu.gradYear ? `Class of ${stu.gradYear}` : 'FFA Member'}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold uppercase text-slate-500 mb-1 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" /> CDE / LDE Events ({stuCdes.length})
                      </p>
                      {stuCdes.length === 0 ? (
                        <p className="text-xs text-slate-500">No CDE/LDE sign-ups yet.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {stuCdes.map((c) => (
                            <Badge key={c.id} tone="blue">
                              {c.eventName}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    {stuTrips.length > 0 && (
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500 mb-1">
                          Upcoming Trip Forms Status
                        </p>
                        <div className="space-y-1.5">
                          {stuTrips.map((tr) => {
                            const entry =
                              (tr.shifts || [])
                                .flatMap((sh) => sh.volunteers || [])
                                .find((vol) => vol.uid === sUid) || {};
                            const signedRec = signedSlips.find(
                              (sl) => sl.tripId === tr.id && sl.studentUid === sUid
                            );
                            const isSlipDone = Boolean(entry.slip || signedRec);
                            return (
                              <div
                                key={tr.id}
                                className="text-xs p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2"
                              >
                                <div>
                                  <span className="font-semibold">
                                    {tr.title} ({formatDate(tr.date)})
                                  </span>
                                  {signedRec && (
                                    <span className="block text-[11px] text-emerald-600 dark:text-emerald-400">
                                      Signed online by {signedRec.signature} on{' '}
                                      {formatDate(signedRec.signedDate)}
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {(tr.formFile?.url || tr.formLinkUrl) && (
                                    <a
                                      href={tr.formFile?.url || tr.formLinkUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-[11px] font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                                    >
                                      {tr.formLinkLabel || 'Read Official Form'}
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                  {!isSlipDone && (
                                    <Button
                                      size="sm"
                                      variant="primary"
                                      icon={PenTool}
                                      onClick={() => openSignModal(tr, stu)}
                                    >
                                      Sign Online
                                    </Button>
                                  )}
                                  <Badge tone={isSlipDone ? 'green' : 'amber'}>
                                    Permission: {isSlipDone ? '✓' : 'Needed'}
                                  </Badge>
                                  <Badge tone={entry.medical ? 'green' : 'amber'}>
                                    Medical: {entry.medical ? '✓' : 'Needed'}
                                  </Badge>
                                  <Badge tone={entry.paid ? 'green' : 'amber'}>
                                    Paid: {entry.paid ? '✓' : 'Due'}
                                  </Badge>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Parent Volunteer & Chaperone Sign-Ups */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
              <h2 className="text-lg font-bold">Parent Volunteer &amp; Event Sign-Ups</h2>
            </div>
            <Badge tone="green">Help Our Chapter</Badge>
          </div>
          {openVolunteerOps.length === 0 ? (
            <p className="text-sm text-slate-500">
              No parent volunteer or chaperone needs are posted right now. Check back soon!
            </p>
          ) : (
            <div className="space-y-4">
              {openVolunteerOps.map((op) => (
                <div
                  key={op.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <Badge tone="blue">{op.category || 'Volunteer / Shift'}</Badge>
                      <span className="text-xs text-slate-500">
                        {formatDate(op.date)}
                        {op.location ? ` · ${op.location}` : ''}
                      </span>
                    </div>
                    <p className="font-bold text-base">{op.title}</p>
                    {op.parentNeedNote && (
                      <p className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold mt-1">
                        How parents can help: {op.parentNeedNote}
                      </p>
                    )}
                    {op.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        {op.description}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {(op.shifts || []).map((sh) => {
                      const vols = sh.volunteers || [];
                      const signedUp = vols.some((v) => v.uid === uid);
                      const isFull = vols.length >= (Number(sh.maxSpots) || 99);
                      return (
                        <div
                          key={sh.id}
                          className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-xs font-bold">{sh.label}</p>
                            <p className="text-[11px] text-slate-500">
                              {vols.length} / {sh.maxSpots || '∞'} spots filled
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant={signedUp ? 'success' : 'primary'}
                            disabled={!signedUp && isFull}
                            icon={signedUp ? CheckCircle2 : ClipboardCheck}
                            onClick={() => handleToggleParentShift(op, sh.id)}
                          >
                            {signedUp ? 'Signed Up' : isFull ? 'Full' : 'Sign Up'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* News + Upcoming Events */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
              <h2 className="text-lg font-bold">Chapter News &amp; Updates</h2>
            </div>
            {news.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No published announcements yet.
              </p>
            ) : (
              <div className="space-y-4">
                {news.slice(0, 4).map((post) => {
                  const imgUrl = getDisplayImageUrl(post.attachment);
                  return (
                    <article
                      key={post.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="gold">{post.category || 'News'}</Badge>
                        <span className="text-xs text-slate-500">{formatDate(post.date)}</span>
                      </div>
                      <h3 className="font-bold text-base">{post.title}</h3>
                      {imgUrl && (
                        <img
                          src={imgUrl}
                          alt={post.title}
                          className="w-full max-h-60 object-cover rounded-lg"
                        />
                      )}
                      <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">
                        {post.body}
                      </p>
                      {post.linkUrl && (
                        <div>
                          <a
                            href={post.linkUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
                          >
                            {post.linkLabel || 'Read Full Article / View Post'}
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="space-y-6">
            <Card className="space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
                <h2 className="text-base font-bold">Upcoming Chapter Events</h2>
              </div>
              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-slate-500">No upcoming events listed yet.</p>
              ) : (
                <div className="space-y-2">
                  {upcomingEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800"
                    >
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>{ev.category}</span>
                        <span>{formatDate(ev.date)}</span>
                      </div>
                      <p className="font-semibold text-sm">{ev.title}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-2">
              <h2 className="text-base font-bold">Helpful FFA Links</h2>
              {[
                { label: 'Maine FFA Website', url: 'https://www.maine.gov/doe/learning/ffa' },
                { label: 'National FFA Website', url: 'https://www.ffa.org/' },
                { label: 'AET Record Book', url: 'https://www.theaet.com/' },
              ].map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-ffa-blue dark:hover:border-ffa-gold text-sm font-semibold text-ffa-blue dark:text-ffa-gold"
                >
                  {link.label}
                  <ExternalLink className="w-4 h-4 text-slate-400" />
                </a>
              ))}
            </Card>
          </div>
        </div>

        {/* Approved Photos */}
        {photos.length > 0 && (
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
                <h2 className="text-lg font-bold">Recent Chapter Photos</h2>
              </div>
              <Link
                to="/public"
                className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
              >
                Browse Full Photo Gallery →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {photos.slice(0, 8).map((p) => (
                <div
                  key={p.id}
                  onClick={() => setLightbox(p)}
                  className="aspect-4/3 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900 cursor-pointer group"
                >
                  {getDisplayImageUrl(p.file) && (
                    <img
                      src={getDisplayImageUrl(p.file)}
                      alt={p.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}
        {/* Private Parent Suggestion Box (Parent <-> Advisor Only) */}
        <Card className="space-y-4 border-blue-200 dark:border-blue-900/70">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
                <h2 className="text-lg font-bold">Share an Idea or Feedback with the Advisor</h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Private between you and the FFA Advisor—other parents and students cannot see your submissions.
              </p>
            </div>
            <Badge tone="blue">Private Parent Box</Badge>
          </div>

          {suggestionSaved && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              Thank you! Your suggestion has been sent privately to the FFA Advisor.
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!suggestionForm.title.trim() || !suggestionForm.details.trim() || !uid) return;
              setSubmittingSuggestion(true);
              try {
                await addRecord('parentSuggestions', {
                  userId: uid,
                  parentName: profile?.name || 'Parent / Guardian',
                  parentEmail: profile?.email || '',
                  title: suggestionForm.title.trim(),
                  category: suggestionForm.category,
                  details: suggestionForm.details.trim(),
                  status: 'received',
                  advisorReply: '',
                  submittedDate: new Date().toISOString().slice(0, 10),
                });
                setSuggestionForm({ title: '', category: 'Parent & Family', details: '' });
                setSuggestionSaved(true);
                setTimeout(() => setSuggestionSaved(false), 4000);
              } finally {
                setSubmittingSuggestion(false);
              }
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <Input
                  label="Topic / Idea Title"
                  placeholder="e.g., Carpool sign-up for State Convention or Portal Suggestion"
                  value={suggestionForm.title}
                  onChange={(e) => setSuggestionForm({ ...suggestionForm, title: e.target.value })}
                  required
                />
              </div>
              <Select
                label="Category"
                value={suggestionForm.category}
                onChange={(e) => setSuggestionForm({ ...suggestionForm, category: e.target.value })}
              >
                <option value="Parent & Family">Parent &amp; Family</option>
                <option value="Activities & POA">Activities &amp; POA</option>
                <option value="Fundraisers">Fundraisers</option>
                <option value="Portal / Website Ideas">Portal / Website Ideas</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <Textarea
              label="Details"
              rows={2}
              placeholder="Share your idea, question, or improvement suggestion..."
              value={suggestionForm.details}
              onChange={(e) => setSuggestionForm({ ...suggestionForm, details: e.target.value })}
              required
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm" icon={Send} disabled={submittingSuggestion}>
                {submittingSuggestion ? 'Sending...' : 'Send Privately to Advisor'}
              </Button>
            </div>
          </form>

          {mySuggestions.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                My Submitted Ideas ({mySuggestions.length})
              </p>
              {mySuggestions.map((sug) => (
                <div
                  key={sug.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm">{sug.title}</span>
                      <Badge tone="slate">{sug.category || 'Parent Feedback'}</Badge>
                    </div>
                    <Badge
                      tone={
                        sug.status === 'done'
                          ? 'green'
                          : sug.status === 'planned'
                            ? 'gold'
                            : sug.status === 'reviewed'
                              ? 'blue'
                              : 'slate'
                      }
                    >
                      {sug.status === 'done'
                        ? 'Done'
                        : sug.status === 'planned'
                          ? 'Planned'
                          : sug.status === 'reviewed'
                            ? 'Advisor Replied'
                            : 'Sent to Advisor'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                    {sug.details}
                  </p>
                  {sug.advisorReply && (
                    <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-slate-800 dark:text-blue-100">
                      <p className="font-bold text-ffa-blue dark:text-ffa-gold mb-0.5">
                        Advisor Reply{sug.advisorRepliedAt ? ` (${formatDate(sug.advisorRepliedAt)})` : ''}:
                      </p>
                      <p className="whitespace-pre-line">{sug.advisorReply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </main>

      {/* Online Field Trip Permission Slip Signing Modal */}
      {signingCtx && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSigningCtx(null)}
        >
          <div
            className="max-w-2xl w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-ffa-blue text-white flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-ffa-gold font-bold">
                  Fryeburg Academy Parent/Guardian Field Trip Consent
                </p>
                <h3 className="font-bold text-base">
                  {signingCtx.trip.title} ({formatDate(signingCtx.trip.date)})
                </h3>
              </div>
              <button
                onClick={() => setSigningCtx(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPermissionSlip} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {(signingCtx.trip.formFile?.url || signingCtx.trip.formLinkUrl) && (
                <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-ffa-blue dark:text-blue-200">
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Please review the official Fryeburg Academy trip form before signing:</span>
                  </div>
                  <a
                    href={signingCtx.trip.formFile?.url || signingCtx.trip.formLinkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ffa-blue text-white font-bold hover:brightness-110"
                  >
                    Open Official Trip Form PDF <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input label="Name of Student" value={signingCtx.student.name || ''} disabled />
                <Input
                  label="Date"
                  value={formatDate(new Date().toISOString().slice(0, 10))}
                  disabled
                />
                <Input
                  label="Name of Parent/Guardian (Printed)"
                  value={slipForm.parentName}
                  onChange={(e) => setSlipForm({ ...slipForm, parentName: e.target.value })}
                  required
                />
                <Input
                  label="Parental Contact Number"
                  placeholder="(207) 555-1234"
                  value={slipForm.parentPhone}
                  onChange={(e) => setSlipForm({ ...slipForm, parentPhone: e.target.value })}
                  required
                />
                <Input
                  label="Alt. Parental Contact Number (Optional)"
                  placeholder="(207) 555-5678"
                  value={slipForm.altParentPhone}
                  onChange={(e) => setSlipForm({ ...slipForm, altParentPhone: e.target.value })}
                />
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  In Event That Parent/Guardian Cannot Be Reached
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Emergency Contact Person"
                    value={slipForm.emergencyName}
                    onChange={(e) => setSlipForm({ ...slipForm, emergencyName: e.target.value })}
                    required
                  />
                  <Input
                    label="Emergency Contact Phone"
                    placeholder="(207) 555-9999"
                    value={slipForm.emergencyPhone}
                    onChange={(e) => setSlipForm({ ...slipForm, emergencyPhone: e.target.value })}
                    required
                  />
                  <Input
                    label="Relationship to Student"
                    placeholder="e.g., Aunt, Grandmother"
                    value={slipForm.emergencyRelation}
                    onChange={(e) =>
                      setSlipForm({ ...slipForm, emergencyRelation: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                <strong>Medical Reminder:</strong> Students must bring any required emergency
                medications (such as an inhaler or EpiPen) on this trip. If your child has a new
                medication or health issue, please contact School Nurse Sarah Sartory at{' '}
                <a
                  href="mailto:nurse@fryeburgacademy.org"
                  className="font-bold underline"
                >
                  nurse@fryeburgacademy.org
                </a>
                .
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <label className="flex items-start gap-2.5 text-xs leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slipForm.agreed}
                    onChange={(e) => setSlipForm({ ...slipForm, agreed: e.target.checked })}
                    className="accent-ffa-blue mt-0.5 w-4 h-4 shrink-0"
                    required
                  />
                  <span>
                    I am the parent/guardian of <strong>{signingCtx.student.name}</strong>. I have
                    read and agree to the official Fryeburg Academy Parent/Guardian Academic Field
                    Trip Consent Form Authorization and Release (including chaperone health
                    information sharing, emergency medication responsibility, emergency medical
                    treatment authorization, waiver/release, and indemnification) for{' '}
                    <strong>{signingCtx.trip.title}</strong>.
                  </span>
                </label>

                <Input
                  label="Digital Signature of Parent/Guardian (Type Full Legal Name)"
                  placeholder="Type your full name to sign electronically"
                  value={slipForm.signature}
                  onChange={(e) => setSlipForm({ ...slipForm, signature: e.target.value })}
                  required
                />

                {slipForm.signature.trim() && (
                  <div className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700">
                    <p className="text-[10px] uppercase text-slate-400">Electronic Signature Preview</p>
                    <p className="text-xl italic font-serif text-ffa-blue dark:text-ffa-gold">
                      {slipForm.signature}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setSigningCtx(null)}>
                  Cancel
                </Button>
                <Button type="submit" icon={PenTool} disabled={submittingSlip}>
                  {submittingSlip ? 'Submitting...' : 'Sign & Submit Permission Slip'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="max-w-4xl w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="font-bold text-sm">{lightbox.caption}</p>
                <p className="text-xs text-slate-500">
                  {lightbox.album} · {formatDate(lightbox.date)}
                </p>
              </div>
              <button
                onClick={() => setLightbox(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[75vh]">
              <img
                src={getDisplayImageUrl(lightbox.file)}
                alt={lightbox.caption}
                className="max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
