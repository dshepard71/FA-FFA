import { useMemo, useState } from 'react';
import { Users, Search, Printer, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor, getOfficerPositionLabels } from '../data/constants';
import { formatDate } from '../utils/format';
import { Card, Button, Badge, PageHeader } from '../components/UI';

export default function ChapterRosterPage() {
  const { profile } = useAuth();
  const { data: users } = useCollection('users');

  const advisor = isAdvisor(profile);
  const [search, setSearch] = useState('');
  const [gradFilter, setGradFilter] = useState('All');

  const parentAccounts = useMemo(
    () => users.filter((u) => u.role === 'parent'),
    [users]
  );

  const students = useMemo(() => {
    return users
      .filter((u) => u.role === 'member' || u.role === 'officer')
      .map((stu) => {
        const sUid = stu.uid || stu.id;
        const linkedParents = parentAccounts.filter(
          (p) => Array.isArray(p.linkedStudentIds) && p.linkedStudentIds.includes(sUid)
        );
        const parentNames = Array.from(
          new Set([
            ...(stu.parentName ? [stu.parentName.trim()] : []),
            ...linkedParents.map((p) => (p.name || '').trim()).filter(Boolean),
          ])
        );
        const parentEmails = Array.from(
          new Set([
            ...(stu.parentEmail ? [stu.parentEmail.trim()] : []),
            ...linkedParents.map((p) => (p.email || '').trim()).filter(Boolean),
          ])
        );
        const parentPhones = Array.from(
          new Set([
            ...(stu.parentPhone ? [stu.parentPhone.trim()] : []),
            ...linkedParents.map((p) => (p.phone || '').trim()).filter(Boolean),
          ])
        );
        const positions =
          stu.role === 'officer' ? getOfficerPositionLabels(stu).join(' & ') : '';

        return {
          ...stu,
          sUid,
          officerLabel: positions,
          parentNamesText: parentNames.join(', '),
          parentEmailsText: parentEmails.join(', '),
          parentPhoneText: parentPhones.join(', '),
        };
      })
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [users, parentAccounts]);

  const gradYears = useMemo(
    () => Array.from(new Set(students.map((s) => s.gradYear).filter(Boolean))).sort(),
    [students]
  );

  const filtered = students.filter((s) => {
    if (gradFilter !== 'All' && String(s.gradYear) !== String(gradFilter)) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.officerLabel || '').toLowerCase().includes(q) ||
      (advisor && (s.parentNamesText || '').toLowerCase().includes(q)) ||
      (advisor && (s.parentEmailsText || '').toLowerCase().includes(q))
    );
  });

  const handleExportCsv = () => {
    const headers = advisor
      ? ['Student Name', 'Student Email', 'Grad Year', 'Officer Position', 'Parent/Guardian', 'Parent Email', 'Parent Phone']
      : ['Student Name', 'Student Email', 'Grad Year', 'Officer Position'];

    const rows = filtered.map((s) => {
      const base = [s.name || '', s.email || '', s.gradYear || '', s.officerLabel || 'Member'];
      if (advisor) {
        return [...base, s.parentNamesText, s.parentEmailsText, s.parentPhoneText];
      }
      return base;
    });

    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Fryeburg_Academy_FFA_Roster_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          badge={
            <Badge tone={advisor ? 'blue' : 'gold'}>
              {advisor ? 'Full Master Roster (Advisor View)' : 'Student Directory (Officer View)'}
            </Badge>
          }
          title="Chapter Roster"
          subtitle={
            advisor
              ? 'Complete Fryeburg Academy FFA student roster with emails, graduation years, officer seats, and parent/guardian contact info.'
              : 'Fryeburg Academy FFA member roster with student names, school emails, graduation years, and officer positions.'
          }
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={Download} onClick={handleExportCsv}>
                Export CSV
              </Button>
              <Button icon={Printer} onClick={() => window.print()}>
                Print Roster
              </Button>
            </div>
          }
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap gap-1.5">
          {['All', ...gradYears].map((yr) => (
            <button
              key={yr}
              onClick={() => setGradFilter(yr)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                gradFilter === yr
                  ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {yr === 'All' ? `All Students (${students.length})` : `Class of ${yr}`}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={
              advisor ? 'Search student, officer, parent...' : 'Search student, email, officer...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-ffa-blue"
          />
        </div>
      </div>

      {/* Print Header */}
      <div className="hidden print:block border-b-2 border-black pb-2 mb-3">
        <h1 className="text-lg font-black uppercase">
          Fryeburg Academy FFA — Chapter Roster ({filtered.length} Students)
        </h1>
        <p className="text-xs">
          Printed {formatDate(new Date().toISOString().slice(0, 10))} · Advisor: Advisor
        </p>
      </div>

      {/* Roster Table */}
      <Card>
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
            <Users className="w-8 h-8 text-slate-400" />
            <span>No matching students found.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Student</th>
                  <th className="py-2.5 pr-4">Student Email</th>
                  <th className="py-2.5 pr-4">Grad Year</th>
                  <th className="py-2.5 pr-4">Officer Position</th>
                  {advisor && (
                    <>
                      <th className="py-2.5 pr-4">Parent / Guardian</th>
                      <th className="py-2.5 pr-4">Parent Email</th>
                      <th className="py-2.5">Parent Phone</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">{s.name}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-300">
                      {s.email ? (
                        <a
                          href={`mailto:${s.email}`}
                          className="hover:underline text-ffa-blue dark:text-ffa-gold"
                        >
                          {s.email}
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-xs">{s.gradYear || '—'}</td>
                    <td className="py-2.5 pr-4">
                      {s.officerLabel ? (
                        <Badge tone="gold">{s.officerLabel}</Badge>
                      ) : (
                        <span className="text-xs text-slate-400">Member</span>
                      )}
                    </td>
                    {advisor && (
                      <>
                        <td className="py-2.5 pr-4 text-xs">
                          {s.parentNamesText || <span className="text-slate-400">—</span>}
                        </td>
                        <td className="py-2.5 pr-4 text-xs">
                          {s.parentEmailsText || <span className="text-amber-600">Missing</span>}
                        </td>
                        <td className="py-2.5 text-xs whitespace-nowrap">
                          {s.parentPhoneText || <span className="text-slate-400">—</span>}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
