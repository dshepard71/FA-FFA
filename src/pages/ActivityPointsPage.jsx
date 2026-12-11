import { useMemo, useState } from 'react';
import { Trophy, Plus, Download, Trash2, Star, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor } from '../data/constants';
import { formatDate } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  PageHeader,
} from '../components/UI';

const POINT_RULES = [
  { key: 'meetings', label: 'Chapter Meetings Attended', ptsPerUnit: 10, unit: 'meeting' },
  { key: 'service', label: 'Community Service Hours', ptsPerUnit: 5, unit: 'hour' },
  { key: 'cdes', label: 'CDE / LDE Events', ptsPerUnit: 15, unit: 'event' },
  { key: 'volunteers', label: 'Activity & Volunteer Sign-Ups', ptsPerUnit: 10, unit: 'sign-up' },
  { key: 'saes', label: 'Active SAE Projects', ptsPerUnit: 20, unit: 'SAE' },
];

export default function ActivityPointsPage() {
  const { profile } = useAuth();
  const { data: users } = useCollection('users');
  const { data: attendance } = useCollection('attendance');
  const { data: serviceHours } = useCollection('serviceHours');
  const { data: cdeSignups } = useCollection('cdeSignups');
  const { data: volunteerSignups } = useCollection('volunteerSignups');
  const { data: saeProjects } = useCollection('saeProjects');
  const { data: bonuses, add: addBonus, remove: removeBonus } = useCollection('activityPointBonuses');

  const advisor = isAdvisor(profile);
  const uid = profile?.uid || profile?.id;

  const [gradFilter, setGradFilter] = useState('All');
  const [showBonusForm, setShowBonusForm] = useState(false);
  const [bonusForm, setBonusForm] = useState({
    userId: '',
    points: '15',
    reason: '',
    date: new Date().toISOString().slice(0, 10),
  });

  const members = useMemo(
    () =>
      users.filter((u) => u.role !== 'advisor' && u.role !== 'parent' && u.role !== 'pending'),
    [users]
  );

  const gradYears = useMemo(
    () => Array.from(new Set(members.map((m) => m.gradYear).filter(Boolean))).sort(),
    [members]
  );

  const leaderboard = useMemo(() => {
    return members
      .map((member) => {
        const mUid = member.uid || member.id;
        const mName = (member.name || '').trim().toLowerCase();

        // Count present meetings across attendance sheets
        let meetingsCount = 0;
        attendance.forEach((sheet) => {
          if (Array.isArray(sheet.records)) {
            const rec = sheet.records.find(
              (r) =>
                (r.userId && r.userId === mUid) ||
                (r.memberName && r.memberName.trim().toLowerCase() === mName)
            );
            if (rec && (rec.status === 'present' || rec.present === true)) {
              meetingsCount += 1;
            }
          } else if (sheet.presentIds && Array.isArray(sheet.presentIds)) {
            if (sheet.presentIds.includes(mUid)) meetingsCount += 1;
          }
        });

        const serviceHrs = serviceHours
          .filter((s) => s.userId === mUid)
          .reduce((sum, s) => sum + (Number(s.hours) || 0), 0);

        const cdeCount = cdeSignups.filter((c) => c.userId === mUid).length;

        const volunteerCount = volunteerSignups.filter(
          (v) =>
            (v.signups || []).some((s) => s.userId === mUid) ||
            (v.shifts || []).some((sh) =>
              (sh.volunteers || []).some((vol) => vol.uid === mUid)
            )
        ).length;

        const saeCount = saeProjects.filter((s) => s.userId === mUid).length;

        const memberBonuses = bonuses.filter((b) => b.userId === mUid);
        const bonusPts = memberBonuses.reduce((sum, b) => sum + (Number(b.points) || 0), 0);

        const meetingsPts = meetingsCount * 10;
        const servicePts = Math.round(serviceHrs * 5);
        const cdePts = cdeCount * 15;
        const volunteerPts = volunteerCount * 10;
        const saePts = saeCount * 20;
        const totalPoints = meetingsPts + servicePts + cdePts + volunteerPts + saePts + bonusPts;

        return {
          member,
          uid: mUid,
          meetingsCount,
          meetingsPts,
          serviceHrs,
          servicePts,
          cdeCount,
          cdePts,
          volunteerCount,
          volunteerPts,
          saeCount,
          saePts,
          bonusPts,
          memberBonuses,
          totalPoints,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints);
  }, [members, attendance, serviceHours, cdeSignups, volunteerSignups, saeProjects, bonuses]);

  const myEntry = leaderboard.find((row) => row.uid === uid);
  const myRank = leaderboard.findIndex((row) => row.uid === uid) + 1;

  const filteredBoard =
    gradFilter === 'All'
      ? leaderboard
      : leaderboard.filter((r) => String(r.member.gradYear) === String(gradFilter));

  const handleAddBonus = async (e) => {
    e.preventDefault();
    if (!bonusForm.userId) {
      alert('Please select a member.');
      return;
    }
    const target = members.find((m) => (m.uid || m.id) === bonusForm.userId);
    await addBonus({
      userId: bonusForm.userId,
      memberName: target?.name || 'Member',
      points: Number(bonusForm.points) || 0,
      reason: bonusForm.reason.trim() || 'Chapter Leadership / Bonus',
      date: bonusForm.date,
      awardedBy: 'Advisor',
    });
    setBonusForm({
      userId: '',
      points: '15',
      reason: '',
      date: new Date().toISOString().slice(0, 10),
    });
    setShowBonusForm(false);
  };

  const handleExportCsv = () => {
    const header = [
      'Rank',
      'Member',
      'Grad Year',
      'Total Points',
      'Meetings',
      'Service Hours',
      'CDEs/LDEs',
      'Activity Sign-Ups',
      'SAEs',
      'Bonus Points',
    ];
    const rows = filteredBoard.map((r, idx) => [
      idx + 1,
      `"${(r.member.name || '').replace(/"/g, '""')}"`,
      r.member.gradYear || '',
      r.totalPoints,
      r.meetingsCount,
      r.serviceHrs.toFixed(1),
      r.cdeCount,
      r.volunteerCount,
      r.saeCount,
      r.bonusPts,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Fryeburg_Academy_FFA_Activity_Points_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Star Member &amp; Trip Eligibility</Badge>}
        title="Chapter Activity Points"
        subtitle="Automatically calculated from chapter meeting attendance, community service hours, CDE/LDE contests, activity sign-ups, and SAE projects."
        actions={
          advisor && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={Download} onClick={handleExportCsv}>
                Export CSV
              </Button>
              <Button icon={Plus} onClick={() => setShowBonusForm((s) => !s)}>
                {showBonusForm ? 'Close Form' : 'Award Bonus Points'}
              </Button>
            </div>
          )
        }
      />

      {/* Point Value Legend */}
      <Card>
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
          How Points Are Earned
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {POINT_RULES.map((rule) => (
            <div
              key={rule.key}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800"
            >
              <p className="text-lg font-black text-ffa-blue dark:text-ffa-gold">
                +{rule.ptsPerUnit} pts
              </p>
              <p className="text-xs font-semibold mt-0.5">{rule.label}</p>
              <p className="text-[11px] text-slate-500">per {rule.unit}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Student Personal Breakdown */}
      {!advisor && myEntry && (
        <Card className="border-ffa-blue/30 dark:border-ffa-gold/30 bg-blue-50/40 dark:bg-blue-950/20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-ffa-gold text-ffa-blue flex items-center justify-center font-black text-xl shadow-xs">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Your Activity Points Total
                </p>
                <p className="text-3xl font-black text-ffa-blue dark:text-ffa-gold">
                  {myEntry.totalPoints} pts
                </p>
              </div>
            </div>
            {myRank > 0 && (
              <Badge tone="gold">
                Chapter Rank #{myRank} of {leaderboard.length}
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">Meetings ({myEntry.meetingsCount})</p>
              <p className="font-bold text-sm">+{myEntry.meetingsPts} pts</p>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">Service ({myEntry.serviceHrs.toFixed(1)}h)</p>
              <p className="font-bold text-sm">+{myEntry.servicePts} pts</p>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">CDEs/LDEs ({myEntry.cdeCount})</p>
              <p className="font-bold text-sm">+{myEntry.cdePts} pts</p>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">Sign-Ups ({myEntry.volunteerCount})</p>
              <p className="font-bold text-sm">+{myEntry.volunteerPts} pts</p>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">SAEs ({myEntry.saeCount})</p>
              <p className="font-bold text-sm">+{myEntry.saePts} pts</p>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">Advisor Bonus</p>
              <p className="font-bold text-sm">+{myEntry.bonusPts} pts</p>
            </div>
          </div>
        </Card>
      )}

      {/* Advisor Bonus Form */}
      {advisor && showBonusForm && (
        <Card>
          <h2 className="text-base font-bold mb-3">Award Bonus Activity Points</h2>
          <form onSubmit={handleAddBonus} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <Select
              label="Member"
              value={bonusForm.userId}
              onChange={(e) => setBonusForm({ ...bonusForm, userId: e.target.value })}
              required
            >
              <option value="">Select member...</option>
              {members
                .slice()
                .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                .map((m) => (
                  <option key={m.id} value={m.uid || m.id}>
                    {m.name} {m.gradYear ? `(${m.gradYear})` : ''}
                  </option>
                ))}
            </Select>
            <Input
              label="Points"
              type="number"
              value={bonusForm.points}
              onChange={(e) => setBonusForm({ ...bonusForm, points: e.target.value })}
              required
            />
            <Input
              label="Reason"
              placeholder="e.g., Top Wreath Seller, Fair Barn Help"
              value={bonusForm.reason}
              onChange={(e) => setBonusForm({ ...bonusForm, reason: e.target.value })}
              required
            />
            <Button type="submit" icon={Star}>
              Award Points
            </Button>
          </form>
        </Card>
      )}

      {/* Chapter Leaderboard */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
            <h2 className="text-lg font-bold">Chapter Activity Points Leaderboard</h2>
          </div>
          {gradYears.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', ...gradYears].map((yr) => (
                <button
                  key={yr}
                  onClick={() => setGradFilter(yr)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${gradFilter === yr
                      ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                >
                  {yr === 'All' ? 'All Classes' : `Class of ${yr}`}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Rank</th>
                <th className="py-2 pr-3">Member</th>
                <th className="py-2 pr-3">Class</th>
                <th className="py-2 pr-3 text-right">Meetings</th>
                <th className="py-2 pr-3 text-right">Service</th>
                <th className="py-2 pr-3 text-right">CDEs</th>
                <th className="py-2 pr-3 text-right">Sign-Ups</th>
                <th className="py-2 pr-3 text-right">SAEs</th>
                <th className="py-2 pr-3 text-right">Bonus</th>
                <th className="py-2 text-right font-bold">Total Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredBoard.map((row, idx) => (
                <tr
                  key={row.uid}
                  className={
                    row.uid === uid
                      ? 'bg-blue-50/60 dark:bg-blue-950/30 font-semibold'
                      : ''
                  }
                >
                  <td className="py-2.5 pr-3">
                    {idx === 0 ? (
                      <Badge tone="gold">#1</Badge>
                    ) : idx === 1 ? (
                      <Badge tone="blue">#2</Badge>
                    ) : idx === 2 ? (
                      <Badge tone="green">#3</Badge>
                    ) : (
                      <span className="text-xs text-slate-500">#{idx + 1}</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold">{row.member.name}</td>
                  <td className="py-2.5 pr-3 text-xs text-slate-500">
                    {row.member.gradYear || '—'}
                  </td>
                  <td className="py-2.5 pr-3 text-right text-xs">{row.meetingsCount}</td>
                  <td className="py-2.5 pr-3 text-right text-xs">{row.serviceHrs.toFixed(1)}h</td>
                  <td className="py-2.5 pr-3 text-right text-xs">{row.cdeCount}</td>
                  <td className="py-2.5 pr-3 text-right text-xs">{row.volunteerCount}</td>
                  <td className="py-2.5 pr-3 text-right text-xs">{row.saeCount}</td>
                  <td className="py-2.5 pr-3 text-right text-xs">
                    {row.bonusPts > 0 ? `+${row.bonusPts}` : '—'}
                  </td>
                  <td className="py-2.5 text-right font-extrabold text-ffa-blue dark:text-ffa-gold">
                    {row.totalPoints}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Advisor Bonus Log */}
      {advisor && bonuses.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-base font-bold">Recent Advisor Bonus Awards</h2>
          <div className="space-y-2">
            {bonuses
              .slice()
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
              .map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-sm"
                >
                  <div>
                    <span className="font-bold">{b.memberName}</span>
                    <span className="text-slate-500"> — {b.reason}</span>
                    <span className="text-xs text-slate-400 ml-2">({formatDate(b.date)})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="gold">+{b.points} pts</Badge>
                    <button
                      onClick={() => removeBonus(b.id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      title="Delete bonus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      )}
    </div>
  );
}
