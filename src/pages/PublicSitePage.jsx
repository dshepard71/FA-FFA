import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import {
  LogIn,
  Calendar,
  Newspaper,
  Camera,
  CalendarRange,
  ExternalLink,
  Sun,
  Moon,
  MapPin,
  ArrowRight,
  X,
  Sprout,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../services/firebase';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { SEED_DATA } from '../services/seedData';
import { formatDate, getDisplayImageUrl } from '../utils/format';
import { Card, Badge, Button } from '../components/UI';

export default function PublicSitePage() {
  const { isDark, toggleTheme } = useTheme();
  const { user, profile } = useAuth();
  const isSignedIn = Boolean(user && profile);

  const [news, setNews] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [events, setEvents] = useState([]);
  const [poa, setPoa] = useState([]);
  const [lightbox, setLightbox] = useState(null);
  const [selectedAlbum, setSelectedAlbum] = useState('All');
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setNews((SEED_DATA.newsPosts || []).filter((n) => n.status === 'published'));
      setPhotos((SEED_DATA.chapterPhotos || []).filter((p) => !p.status || p.status === 'approved'));
      setEvents(SEED_DATA.calendarEvents || []);
      setPoa(SEED_DATA.poaActivities || []);
      return;
    }

    const unsubs = [
      onSnapshot(
        query(collection(db, 'newsPosts'), where('status', '==', 'published')),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          setNews(items);
        },
        () => {}
      ),
      onSnapshot(
        query(collection(db, 'chapterPhotos'), where('status', '==', 'approved')),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          setPhotos(items);
        },
        () => {}
      ),
      onSnapshot(
        collection(db, 'calendarEvents'),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
          setEvents(items);
        },
        () => {}
      ),
      onSnapshot(
        collection(db, 'poaActivities'),
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setPoa(items);
        },
        () => {}
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, []);

  const albums = Array.from(new Set(photos.map((p) => p.album).filter(Boolean)));
  const filteredPhotos =
    selectedAlbum === 'All' ? photos : photos.filter((p) => p.album === selectedAlbum);
  const displayedPhotos = showAllPhotos ? filteredPhotos : filteredPhotos.slice(0, 12);

  useEffect(() => {
    setSlideIdx(0);
  }, [selectedAlbum, photos.length]);

  useEffect(() => {
    if (!autoPlay || filteredPhotos.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % filteredPhotos.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [autoPlay, filteredPhotos.length]);

  const featuredPhoto = filteredPhotos[slideIdx % Math.max(filteredPhotos.length, 1)] || null;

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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Public Navbar */}
      <header className="sticky top-0 z-30 bg-ffa-blue text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-ffa-gold text-ffa-blue font-black text-lg flex items-center justify-center shadow-sm shrink-0">
              FFA
            </div>
            <div>
              <div className="font-extrabold tracking-tight text-base leading-tight">
                Fryeburg Academy FFA
              </div>
              <div className="text-[11px] text-ffa-gold font-semibold">
                Maine FFA · Parents, Teachers &amp; Community Hub
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              title="Toggle Light / Dark theme"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-ffa-gold" /> : <Moon className="w-4 h-4" />}
            </button>

            {isSignedIn ? (
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-ffa-gold text-slate-950 hover:brightness-105 transition-all"
              >
                Back to Member Portal
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-ffa-gold text-slate-950 hover:brightness-105 transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                Member / Advisor Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-linear-to-br from-ffa-blue via-ffa-blue-dark to-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
          <div className="lg:col-span-2 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-ffa-gold text-xs font-bold">
              <Sprout className="w-3.5 h-3.5" />
              Learning to Do · Doing to Learn · Earning to Live · Living to Serve
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              Welcome to Fryeburg Academy FFA
            </h1>
            <p className="text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
              FFA makes a positive difference in the lives of Fryeburg Academy students by
              developing their potential for premier leadership, personal growth, and career success
              through agricultural education.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {!isSignedIn && (
                <Link to="/login">
                  <Button variant="gold" icon={LogIn}>
                    Member &amp; Officer Portal Sign In
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-ffa-gold font-bold text-sm">
              <MapPin className="w-4 h-4" />
              Chapter Information
            </div>
            <div className="text-sm text-blue-50 space-y-1.5">
              <p className="font-semibold">Fryeburg Academy FFA Chapter</p>
              <p className="text-xs text-blue-200">745 Main Street, Fryeburg, ME 04037</p>
              <p className="text-xs text-blue-200 pt-1">
                2026–2027 Chapter Theme:{' '}
                <span className="italic text-ffa-gold font-semibold">
                  &ldquo;Let your learning lead to action.&rdquo;
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 space-y-10 flex-1">
        {/* News + Upcoming Events */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chapter News */}
          <Card className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Newspaper className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
                <h2 className="text-lg font-bold">Chapter News &amp; Announcements</h2>
              </div>
              <Badge tone="blue">Public Updates</Badge>
            </div>

            {news.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Chapter announcements will appear here as soon as they are published by our
                Reporter.
              </p>
            ) : (
              <div className="space-y-4">
                {news.slice(0, 5).map((post) => {
                  const imgUrl = getDisplayImageUrl(post.attachment);
                  return (
                    <article
                      key={post.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone="gold">{post.category || 'News'}</Badge>
                        <span className="text-xs text-slate-500">{formatDate(post.date)}</span>
                      </div>
                      <h3 className="font-bold text-base">{post.title}</h3>
                      {imgUrl && (
                        <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 max-h-64 bg-slate-100 dark:bg-slate-950">
                          <img
                            src={imgUrl}
                            alt={post.title}
                            className="w-full max-h-64 object-cover"
                          />
                        </div>
                      )}
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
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

          {/* Right Column: Upcoming Events & Helpful Links */}
          <div className="space-y-6">
            <Card className="space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
                <h2 className="text-lg font-bold">Upcoming Events</h2>
              </div>
              {upcomingEvents.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Check back soon for upcoming meetings, contests, and community events.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="blue">{ev.category}</Badge>
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          {formatDate(ev.date)}
                        </span>
                      </div>
                      <p className="text-sm font-bold leading-snug">{ev.title}</p>
                      <p className="text-xs text-slate-500">{ev.location}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-3">
              <h2 className="text-base font-bold">Parent &amp; Community Resources</h2>
              <div className="space-y-2">
                {[
                  {
                    label: 'Maine FFA Website',
                    desc: 'Maine DOE FFA news, calendar & state events',
                    url: 'https://www.maine.gov/doe/learning/ffa',
                  },
                  {
                    label: 'National FFA Organization',
                    desc: 'About FFA, scholarships, degrees & mission',
                    url: 'https://www.ffa.org/',
                  },
                  {
                    label: 'AET (Agricultural Experience Tracker)',
                    desc: 'Student SAE record book platform',
                    url: 'https://www.theaet.com/',
                  },
                  {
                    label: 'AgExplorer',
                    desc: 'Agricultural career pathways for students',
                    url: 'https://agexplorer.ffa.org/',
                  },
                ].map((res) => (
                  <a
                    key={res.url}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-ffa-blue dark:hover:border-ffa-gold transition-colors"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ffa-blue dark:text-ffa-gold">
                        {res.label}
                      </p>
                      <p className="text-[11px] text-slate-500">{res.desc}</p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
                  </a>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Approved Chapter Photo Gallery */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
              <h2 className="text-xl font-bold">Chapter Photo Gallery</h2>
            </div>
            <Badge tone="green">
              {photos.length} Advisor-Approved Photo{photos.length === 1 ? '' : 's'}
            </Badge>
          </div>

          {photos.length === 0 ? (
            <Card>
              <p className="text-sm text-slate-500 text-center py-6">
                Approved photos from Fryeburg Academy FFA events will appear here.
              </p>
            </Card>
          ) : (
            <div className="space-y-5">
              {/* Album / Category Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {['All', ...albums].map((al) => {
                  const count =
                    al === 'All' ? photos.length : photos.filter((p) => p.album === al).length;
                  return (
                    <button
                      key={al}
                      onClick={() => {
                        setSelectedAlbum(al);
                        setShowAllPhotos(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        selectedAlbum === al
                          ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {al} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Rotating Featured Slideshow */}
              {featuredPhoto && (
                <Card padding="p-0" className="overflow-hidden relative">
                  <div
                    onClick={() => setLightbox(featuredPhoto)}
                    className="relative h-72 sm:h-96 bg-slate-950 flex items-center justify-center cursor-pointer"
                  >
                    {getDisplayImageUrl(featuredPhoto.file) && (
                      <img
                        src={getDisplayImageUrl(featuredPhoto.file)}
                        alt={featuredPhoto.caption}
                        className="w-full h-full object-contain"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 via-black/40 to-transparent p-4 sm:p-5 text-white">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <Badge tone="gold">{featuredPhoto.album}</Badge>
                        <span className="text-xs text-slate-200">
                          {formatDate(featuredPhoto.date)} · Photo {(slideIdx % filteredPhotos.length) + 1}{' '}
                          of {filteredPhotos.length}
                        </span>
                      </div>
                      <p className="font-bold text-sm sm:text-base">{featuredPhoto.caption}</p>
                      {featuredPhoto.description && (
                        <p className="text-xs text-slate-200 line-clamp-1 mt-0.5">
                          {featuredPhoto.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {filteredPhotos.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setSlideIdx(
                            (prev) => (prev - 1 + filteredPhotos.length) % filteredPhotos.length
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white cursor-pointer"
                        aria-label="Previous photo"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSlideIdx((prev) => (prev + 1) % filteredPhotos.length)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white cursor-pointer"
                        aria-label="Next photo"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setAutoPlay((p) => !p)}
                        className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 hover:bg-black/80 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        {autoPlay ? 'Pause' : 'Play'}
                      </button>
                    </>
                  )}
                </Card>
              )}

              {/* Full Category Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayedPhotos.map((p) => {
                  const imgUrl = getDisplayImageUrl(p.file);
                  return (
                    <Card
                      key={p.id}
                      padding="p-0"
                      className="overflow-hidden cursor-pointer group"
                    >
                      <div
                        onClick={() => setLightbox(p)}
                        className="aspect-4/3 bg-slate-100 dark:bg-slate-900 overflow-hidden"
                      >
                        {imgUrl && (
                          <img
                            src={imgUrl}
                            alt={p.caption}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                      </div>
                      <div className="p-3">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <Badge tone="blue">{p.album}</Badge>
                          <span className="text-[11px] text-slate-500">{formatDate(p.date)}</span>
                        </div>
                        <p className="text-sm font-semibold">{p.caption}</p>
                        {p.description && (
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                            {p.description}
                          </p>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>

              {filteredPhotos.length > 12 && (
                <div className="flex justify-center">
                  <Button
                    variant="secondary"
                    onClick={() => setShowAllPhotos((s) => !s)}
                  >
                    {showAllPhotos
                      ? 'Show Fewer Photos'
                      : `View All ${filteredPhotos.length} Photos in ${selectedAlbum}`}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Program of Activities Highlights */}
        {poa.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <CalendarRange className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
              <h2 className="text-xl font-bold">Our Program of Activities</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {poa.slice(0, 6).map((item) => (
                <Card key={item.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="gold">{item.division}</Badge>
                    {item.targetDate && (
                      <span className="text-xs text-slate-500">{formatDate(item.targetDate)}</span>
                    )}
                  </div>
                  <h3 className="font-bold text-sm">{item.title}</h3>
                  {item.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                      {item.description}
                    </p>
                  )}
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            © {new Date().getFullYear()} Fryeburg Academy FFA · 745 Main Street, Fryeburg, ME 04037
          </span>
          <div className="flex items-center gap-4">
            <Link
              to={isSignedIn ? '/' : '/login'}
              className="hover:text-ffa-blue dark:hover:text-ffa-gold font-semibold"
            >
              {isSignedIn ? 'Member Portal' : 'Member / Advisor Sign In'}
            </Link>
          </div>
        </div>
      </footer>

      {/* Photo Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="max-w-4xl w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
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
            {lightbox.description && (
              <div className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800">
                {lightbox.description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
