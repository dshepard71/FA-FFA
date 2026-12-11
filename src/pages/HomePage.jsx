import { Link } from 'react-router-dom';
import {
  CalendarRange,
  Award,
  Sprout,
  Newspaper,
  ArrowRight,
  Crown,
  BookOpen,
  DollarSign,
  ShieldCheck,
  Calendar,
  ExternalLink,
  Bell,
  Camera,
  Mail,
  FileCheck2,
  UserCheck,
  CheckCircle2,
  HandHeart,
  Lightbulb,
  ThumbsUp,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import {
  getRoleSummary,
  getOfficerPositions,
  OFFICER_POSITIONS,
  isAdvisor,
} from '../data/constants';
import { Card, Badge, PageHeader } from '../components/UI';
import { formatDate, getDisplayImageUrl } from '../utils/format';

function AdvisorNeedsAttentionInbox({
  pendingAccountsCount,
  pendingPhotosCount,
  pendingEmailsCount,
  pendingAppsCount,
  pendingAidCount,
  missingParentEmailCount,
}) {
  const { data: parentSuggestions } = useCollection('parentSuggestions');
  const pendingParentSuggestionsCount = parentSuggestions.filter(
    (s) => !s.status || s.status === 'received'
  ).length;
  const totalNeedsAttention =
    pendingAccountsCount +
    pendingPhotosCount +
    pendingEmailsCount +
    pendingAppsCount +
    pendingAidCount +
    missingParentEmailCount +
    pendingParentSuggestionsCount;

  const tiles = [
    {
      label: 'Pending Accounts',
      count: pendingAccountsCount,
      to: '/advisor',
      icon: UserCheck,
      hint: 'New parent/outside sign-ups to approve',
    },
    {
      label: 'Parent Suggestions',
      count: pendingParentSuggestionsCount,
      to: '/ideas?tab=parents',
      icon: Lightbulb,
      hint: 'New private parent ideas awaiting reply',
    },
    {
      label: 'Pending Photos',
      count: pendingPhotosCount,
      to: '/photos',
      icon: Camera,
      hint: 'Student uploads awaiting approval',
    },
    {
      label: 'Pending Emails',
      count: pendingEmailsCount,
      to: '/communications',
      icon: Mail,
      hint: 'Officer emails ready to review & send',
    },
    {
      label: 'Officer Applications',
      count: pendingAppsCount,
      to: '/apply-for-office',
      icon: FileCheck2,
      hint: 'Submitted candidate applications',
    },
    {
      label: 'Financial Aid',
      count: pendingAidCount,
      to: '/financial-aid',
      icon: HandHeart,
      hint: 'Confidential requests to review',
    },
    {
      label: 'Missing Parent Emails',
      count: missingParentEmailCount,
      to: '/profile',
      icon: UserCheck,
      hint: 'Members without a parent email yet',
    },
  ];

  return (
    <Card
      className={
        totalNeedsAttention > 0
          ? 'border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/20'
          : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {totalNeedsAttention > 0 ? (
            <Bell className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          )}
          <h2 className="text-base font-bold">
            Advisor &ldquo;Needs Attention&rdquo; Inbox
          </h2>
        </div>
        <Badge tone={totalNeedsAttention > 0 ? 'amber' : 'green'}>
          {totalNeedsAttention > 0 ? `${totalNeedsAttention} items to review` : 'All caught up!'}
        </Badge>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {tiles.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-ffa-blue dark:hover:border-ffa-gold transition-colors flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 text-ffa-blue dark:text-ffa-gold" />
                  {item.label}
                </span>
                <Badge tone={item.count > 0 ? 'amber' : 'green'}>{item.count}</Badge>
              </div>
              <p className="text-[11px] text-slate-500">{item.hint}</p>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

export default function HomePage() {
  const { profile } = useAuth();
  const { data: poa } = useCollection('poaActivities');
  const { data: news } = useCollection('newsPosts');
  const { data: cdeSignups } = useCollection('cdeSignups');
  const { data: saeProjects } = useCollection('saeProjects');
  const { data: agendas } = useCollection('agendas');
  const { data: chapterPhotos } = useCollection('chapterPhotos');
  const { data: emailQueue } = useCollection('emailQueue');
  const { data: officerApps } = useCollection('officerApplications');
  const { data: financialAidRequests } = useCollection('financialAidRequests');
  const { data: chapterIdeas } = useCollection('chapterIdeas');
  const { data: users } = useCollection('users');

  const recentIdeas = [...chapterIdeas]
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 3);

  const uid = profile?.uid || profile?.id;
  const advisor = isAdvisor(profile);
  const myCdes = cdeSignups.filter((c) => c.userId === uid);
  const mySaes = saeProjects.filter((s) => s.userId === uid);
  const mySaeHours = mySaes.reduce((sum, s) => sum + (Number(s.totalHours) || 0), 0);
  const publishedNews = news.filter((n) => n.status === 'published');
  const nextAgenda = agendas[0];

  const pendingPhotosCount = chapterPhotos.filter((p) => p.status === 'pending').length;
  const pendingEmailsCount = emailQueue.filter((e) => e.status === 'pending').length;
  const pendingAppsCount = officerApps.filter(
    (a) => !a.status || a.status === 'pending' || a.status === 'Submitted'
  ).length;
  const pendingAidCount = financialAidRequests.filter(
    (r) => !r.status || r.status === 'Submitted'
  ).length;
  const pendingAccountsCount = users.filter((u) => u.role === 'pending').length;
  const missingParentEmailCount = users.filter(
    (u) => (u.role === 'member' || u.role === 'officer') && !u.parentEmail?.trim()
  ).length;
  const totalNeedsAttention =
    pendingAccountsCount +
    pendingPhotosCount +
    pendingEmailsCount +
    pendingAppsCount +
    pendingAidCount +
    missingParentEmailCount;

  const heldPositions = getOfficerPositions(profile);
  const quickDesks = isAdvisor(profile)
    ? OFFICER_POSITIONS
    : OFFICER_POSITIONS.filter((p) => heldPositions.includes(p.id));

  const deskIcons = {
    president: Crown,
    vice_president: Crown,
    secretary: BookOpen,
    treasurer: DollarSign,
    reporter: Newspaper,
    sentinel: ShieldCheck,
  };

  return (
    <div className="space-y-8">
      <PageHeader
        badge={<Badge tone="blue">{getRoleSummary(profile)}</Badge>}
        title={`Welcome, ${profile?.name?.split(' ')[0] || 'Member'}`}
        subtitle="Stay up to date with chapter meetings, Program of Activities goals, CDE/LDE teams, and your SAE progress."
      />

      {/* Advisor "Needs Attention" Inbox */}
      {advisor && (
        <AdvisorNeedsAttentionInbox
          pendingAccountsCount={pendingAccountsCount}
          pendingPhotosCount={pendingPhotosCount}
          pendingEmailsCount={pendingEmailsCount}
          pendingAppsCount={pendingAppsCount}
          pendingAidCount={pendingAidCount}
          missingParentEmailCount={missingParentEmailCount}
        />
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/poa">
          <Card className="hover:border-ffa-blue dark:hover:border-ffa-gold transition-colors h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                POA Activities
              </span>
              <CalendarRange className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
            </div>
            <div className="mt-2 text-3xl font-extrabold">{poa.length}</div>
            <p className="text-xs text-slate-500 mt-1">Active chapter goals</p>
          </Card>
        </Link>

        <Link to="/cde-lde">
          <Card className="hover:border-ffa-blue dark:hover:border-ffa-gold transition-colors h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                My CDEs / LDEs
              </span>
              <Award className="w-5 h-5 text-ffa-gold-dark dark:text-ffa-gold" />
            </div>
            <div className="mt-2 text-3xl font-extrabold">{myCdes.length}</div>
            <p className="text-xs text-slate-500 mt-1">Events signed up for</p>
          </Card>
        </Link>

        <Link to="/sae">
          <Card className="hover:border-ffa-blue dark:hover:border-ffa-gold transition-colors h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                My SAE Hours
              </span>
              <Sprout className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-2 text-3xl font-extrabold">{mySaeHours.toFixed(1)}</div>
            <p className="text-xs text-slate-500 mt-1">
              Across {mySaes.length} SAE {mySaes.length === 1 ? 'project' : 'projects'}
            </p>
          </Card>
        </Link>

        <Card className="h-full bg-ffa-blue text-white border-ffa-blue-dark dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
              Next Meeting
            </span>
            <Calendar className="w-5 h-5 text-ffa-gold" />
          </div>
          <div className="mt-2 text-lg font-bold truncate">
            {nextAgenda ? nextAgenda.title : 'Not scheduled yet'}
          </div>
          <p className="text-xs text-blue-200 mt-1">
            {nextAgenda ? `${formatDate(nextAgenda.date)} · ${nextAgenda.place || nextAgenda.location}` : 'Check back soon'}
          </p>
        </Card>
      </div>

      {/* Officer / Advisor Quick Desks */}
      {quickDesks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isAdvisor(profile) ? 'Chapter Officer Desks (Advisor Access)' : 'Your Officer Desks'}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickDesks.map((pos) => {
              const Icon = deskIcons[pos.id] || Crown;
              return (
                <Link key={pos.id} to={pos.deskPath}>
                  <Card className="hover:border-ffa-blue dark:hover:border-ffa-gold transition-colors h-full flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 dark:text-white">{pos.label}</h3>
                          <Badge tone="gold">{pos.station}</Badge>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {pos.description}
                        </p>
                      </div>
                      <Icon className="w-5 h-5 text-ffa-blue dark:text-ffa-gold shrink-0" />
                    </div>
                    <div className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold inline-flex items-center gap-1">
                      Open Desk <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Feed: News + POA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chapter News */}
        <Card className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
              <h2 className="text-lg font-bold">Chapter News & Updates</h2>
            </div>
            <Badge tone="blue">From the Reporter</Badge>
          </div>

          {publishedNews.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No chapter announcements published yet.
            </p>
          ) : (
            <div className="space-y-4">
              {publishedNews.slice(0, 4).map((post) => {
                const imgUrl = getDisplayImageUrl(post.attachment);
                return (
                  <article
                    key={post.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="gold">{post.category || 'News'}</Badge>
                      <span className="text-xs text-slate-500">
                        {formatDate(post.date)} · By {post.author}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      {post.title}
                    </h3>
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

        {/* Upcoming POA, Latest Ideas & Member Resources */}
        <div className="space-y-6">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-ffa-blue dark:text-ffa-gold" />
                <h2 className="text-lg font-bold">Latest Chapter Ideas</h2>
              </div>
              <Link
                to="/ideas"
                className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
              >
                View board →
              </Link>
            </div>
            {recentIdeas.length === 0 ? (
              <p className="text-xs text-slate-500">
                No ideas posted yet.{' '}
                <Link to="/ideas" className="font-semibold text-ffa-blue dark:text-ffa-gold hover:underline">
                  Be the first to share one!
                </Link>
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentIdeas.map((idea) => (
                  <Link
                    key={idea.id}
                    to="/ideas"
                    className="block p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-ffa-blue dark:hover:border-ffa-gold transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-ffa-blue dark:text-blue-300">
                        {idea.category || 'Idea'}
                      </span>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-0.5">
                          <ThumbsUp className="w-3 h-3" /> {idea.upvotes?.length || 0}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <MessageSquare className="w-3 h-3" /> {idea.replies?.length || 0}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm font-semibold leading-snug">{idea.title}</p>
                    <p className="text-[11px] text-slate-500">
                      by {idea.authorName} · {formatDate(idea.postedDate || idea.createdAt)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">POA Snapshot</h2>
              <Link
                to="/poa"
                className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline"
              >
                View all →
              </Link>
            </div>
            <div className="space-y-3">
              {poa.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-ffa-blue dark:text-blue-300">
                      {item.division}
                    </span>
                    <span className="text-[11px] text-slate-500">{formatDate(item.targetDate)}</span>
                  </div>
                  <p className="text-sm font-semibold leading-snug">{item.title}</p>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-ffa-gold rounded-full"
                      style={{ width: `${item.progress || 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-bold">Member Resources</h2>
            <div className="space-y-2">
              {[
                { label: 'Maine FFA Website', desc: 'Maine DOE FFA news, forms & state events', url: 'https://www.maine.gov/doe/learning/ffa' },
                { label: 'National FFA Website', desc: 'Official National FFA hub, handbooks & awards', url: 'https://www.ffa.org/' },
                { label: 'National FFA CDE & LDE Hub', desc: 'Official handbooks, rules & past contest resources', url: 'https://www.ffa.org/participate/cde-lde/' },
                { label: 'AET (Experience Tracker)', desc: 'Official online SAE & FFA Degree record book', url: 'https://www.theaet.com/' },
                { label: 'AgExplorer', desc: 'Explore agricultural careers & pathways', url: 'https://agexplorer.ffa.org/' },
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
    </div>
  );
}
