import { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Home,
  Calendar,
  CalendarRange,
  Award,
  Sprout,
  Camera,
  ClipboardCheck,
  Trophy,
  Shirt,
  UserCheck,
  BookOpen,
  BookMarked,
  FileCheck2,
  PartyPopper,
  Mail,
  DollarSign,
  Newspaper,
  ShieldCheck,
  Crown,
  Settings,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  Users,
  Eye,
  Globe,
  FileText,
  HandHeart,
  Lightbulb,
  GraduationCap,
} from 'lucide-react';
import { useAuth, IMPERSONATE_PRESETS } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCollection } from '../services/dataStore';
import InstallAppButton from './InstallAppButton';
import {
  isAdvisor,
  isOfficer,
  hasOfficerPosition,
  hasAnyOfficerPosition,
  getRoleSummary,
} from '../data/constants';

function AdvisorParentSuggestionDot() {
  const { data: parentSuggestions } = useCollection('parentSuggestions');
  const newCount = parentSuggestions.filter((s) => !s.status || s.status === 'received').length;
  if (newCount === 0) return null;
  return (
    <span
      title={`${newCount} new private parent suggestion${newCount === 1 ? '' : 's'}`}
      className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400 text-slate-950 leading-none"
    >
      {newCount}P
    </span>
  );
}

export default function Layout({ children }) {
  const {
    profile,
    logout,
    isDemoMode,
    switchDemoUser,
    canImpersonate,
    impersonationId,
    setImpersonationId,
    isImpersonating,
  } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const { data: users } = useCollection('users');
  const { data: chapterIdeas } = useCollection('chapterIdeas');
  const [mobileOpen, setMobileOpen] = useState(false);

  const lastSeenIdeasAt = (() => {
    try {
      return localStorage.getItem('fa_ffa_ideas_seen_at') || '';
    } catch {
      return '';
    }
  })();
  const newIdeasCount =
    location.pathname === '/ideas'
      ? 0
      : chapterIdeas.filter((idea) => !lastSeenIdeasAt || (idea.createdAt || '') > lastSeenIdeasAt)
          .length;

  const memberLinks = [
    { to: '/', label: 'Chapter Home', icon: Home, end: true },
    { to: '/calendar', label: 'Chapter Calendar', icon: Calendar },
    { to: '/poa', label: 'Program of Activities', icon: CalendarRange },
    { to: '/cde-lde', label: 'CDEs & LDEs', icon: Award },
    { to: '/sae', label: isAdvisor(profile) ? 'Chapter SAEs' : 'My SAEs', icon: Sprout },
    { to: '/photos', label: 'Photo Booth', icon: Camera },
    { to: '/signups', label: 'Activity Sign-Ups', icon: ClipboardCheck },
    { to: '/points', label: 'Activity Points', icon: Trophy },
    { to: '/closet', label: 'Official Dress Closet', icon: Shirt },
    { to: '/tests', label: 'Testing Center', icon: FileText },
    { to: '/training', label: 'Leadership Training', icon: GraduationCap },
    { to: '/ideas', label: 'Ideas & Discussion', icon: Lightbulb },
    { to: '/financial-aid', label: 'Financial Aid Request', icon: HandHeart },
    { to: '/profile', label: 'Profile & Degrees', icon: UserCheck },
    { to: '/handbook', label: 'Handbook & Ceremonies', icon: BookMarked },
    { to: '/apply-for-office', label: 'Apply for Office', icon: FileCheck2 },
  ];

  const officerLinks = [
    hasAnyOfficerPosition(profile, ['president', 'vice_president']) && {
      to: '/officers/leadership',
      label: 'Pres. & VP Hub',
      icon: Crown,
    },
    hasAnyOfficerPosition(profile, ['secretary', 'president', 'vice_president']) && {
      to: '/officers/secretary',
      label: 'Agendas & Sec. Book',
      icon: BookOpen,
    },
    hasOfficerPosition(profile, 'treasurer') && {
      to: '/officers/treasurer',
      label: 'Treasurer’s Desk',
      icon: DollarSign,
    },
    hasOfficerPosition(profile, 'reporter') && {
      to: '/officers/reporter',
      label: 'Reporter’s Desk',
      icon: Newspaper,
    },
    hasOfficerPosition(profile, 'sentinel') && {
      to: '/officers/sentinel',
      label: 'Sentinel’s Desk',
      icon: ShieldCheck,
    },
    (isAdvisor(profile) || isOfficer(profile)) && {
      to: '/banquet',
      label: 'Banquet Planning',
      icon: PartyPopper,
    },
    (isAdvisor(profile) || isOfficer(profile)) && {
      to: '/roster',
      label: 'Chapter Roster',
      icon: Users,
    },
    (isAdvisor(profile) || isOfficer(profile)) && {
      to: '/communications',
      label: 'Email & Contacts',
      icon: Mail,
    },
  ].filter(Boolean);

  const advisorLinks = isAdvisor(profile)
    ? [{ to: '/advisor', label: 'Advisor & Admin', icon: Settings }]
    : [];

  const navItemClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-ffa-gold text-slate-950 font-semibold shadow-xs'
        : 'text-blue-100 hover:bg-white/10 hover:text-white'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-ffa-blue dark:bg-slate-900 border-r border-ffa-blue-dark dark:border-slate-800 text-white">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-ffa-gold text-ffa-blue font-black text-lg flex items-center justify-center shadow-sm shrink-0">
            FFA
          </div>
          <div className="min-w-0">
            <div className="font-extrabold tracking-tight text-sm leading-tight">
              Fryeburg Academy
            </div>
            <div className="text-[11px] text-ffa-gold font-semibold">FFA Chapter Portal</div>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-blue-100"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-blue-200/80 mb-2">
            Chapter & Members
          </p>
          {memberLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={navItemClass}
              onClick={() => setMobileOpen(false)}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {item.to === '/ideas' && newIdeasCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-ffa-gold text-slate-950 leading-none">
                  {newIdeasCount}
                </span>
              )}
              {item.to === '/ideas' && isAdvisor(profile) && <AdvisorParentSuggestionDot />}
            </NavLink>
          ))}
        </div>

        {officerLinks.length > 0 && (
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-ffa-gold/90 mb-2">
              Officer Portal
            </p>
            {officerLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={navItemClass}
                onClick={() => setMobileOpen(false)}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        )}

        {advisorLinks.length > 0 && (
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-blue-200/80 mb-2">
              Administration
            </p>
            {advisorLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={navItemClass}
                onClick={() => setMobileOpen(false)}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        )}
      </nav>

      {/* User Footer */}
      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="bg-white/10 rounded-xl p-3">
          <p className="text-sm font-semibold truncate">{profile?.name || 'FFA Member'}</p>
          <p className="text-xs text-ffa-gold font-medium truncate mt-0.5">
            {getRoleSummary(profile)}
          </p>
        </div>
        <InstallAppButton variant="sidebar" />
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 py-3 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            {canImpersonate && (
              <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-3 py-1 rounded-lg">
                <Eye className="w-3.5 h-3.5 text-ffa-blue dark:text-ffa-gold shrink-0" />
                <span className="text-xs font-semibold text-ffa-blue dark:text-blue-200 hidden sm:inline">
                  View As:
                </span>
                <select
                  value={impersonationId}
                  onChange={(e) => setImpersonationId(e.target.value)}
                  className="text-xs font-medium bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer max-w-[200px]"
                  aria-label="Impersonate role"
                >
                  <option value="" className="text-slate-900">
                    My Account (Advisor / Admin)
                  </option>
                  <optgroup label="Role Presets" className="text-slate-900">
                    {IMPERSONATE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id} className="text-slate-900">
                        {p.label}
                      </option>
                    ))}
                  </optgroup>
                  {users.length > 1 && (
                    <optgroup label="Chapter Users" className="text-slate-900">
                      {users
                        .filter((u) => u.role !== 'advisor')
                        .map((u) => (
                          <option key={u.id} value={u.uid || u.id} className="text-slate-900">
                            {u.name} ({getRoleSummary(u)})
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>
                {isImpersonating && (
                  <button
                    type="button"
                    onClick={() => setImpersonationId('')}
                    className="text-[11px] font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer ml-1"
                  >
                    Exit
                  </button>
                )}
              </div>
            )}

            {isDemoMode && !canImpersonate && (
              <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-lg">
                <Users className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0" />
                <span className="text-xs font-semibold text-amber-900 dark:text-amber-200 hidden sm:inline">
                  Demo Preview:
                </span>
                <select
                  value={profile?.uid || profile?.id || ''}
                  onChange={(e) => switchDemoUser(e.target.value)}
                  className="text-xs font-medium bg-transparent text-amber-900 dark:text-amber-100 focus:outline-none cursor-pointer"
                  aria-label="Switch demo user role"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.uid || u.id} className="text-slate-900">
                      {u.name} ({getRoleSummary(u)})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/public"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-ffa-blue dark:text-ffa-gold transition-colors"
              title="Preview the public website for parents & teachers"
            >
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">Public Site</span>
            </Link>
            <button
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Toggle Light / Dark theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-ffa-gold" /> : <Moon className="w-4 h-4 text-ffa-blue" />}
              <span className="hidden sm:inline">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
