import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Plus, Trash2, CalendarRange, ArrowRight, BookOpen } from 'lucide-react';
import { useCollection } from '../../services/dataStore';
import { POA_DIVISIONS } from '../../data/constants';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  PageHeader,
  EmptyState,
} from '../../components/UI';

export default function LeadershipDesk() {
  const { data: committees, add, update, remove } = useCollection('committees');
  const { data: poa } = useCollection('poaActivities');
  const { data: agendas } = useCollection('agendas');
  const { data: minutes } = useCollection('minutes');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    division: 'Growing Leaders',
    chair: '',
    members: '',
    nextStep: '',
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await add({ ...form, status: 'active' });
    setForm({ name: '', division: 'Growing Leaders', chair: '', members: '', nextStep: '' });
    setShowForm(false);
  };

  const avgProgress =
    poa.length > 0
      ? Math.round(poa.reduce((sum, a) => sum + (Number(a.progress) || 0), 0) / poa.length)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">President & Vice President</Badge>}
        title="Leadership & Committee Hub"
        subtitle="Coordinate chapter committees, build meeting agendas, evaluate POA progress, and review meeting readiness."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/officers/secretary">
              <Button variant="secondary" icon={BookOpen}>
                Agenda Builder
              </Button>
            </Link>
            <Link to="/poa">
              <Button variant="secondary" icon={CalendarRange}>
                Manage POA
              </Button>
            </Link>
            <Button icon={Plus} onClick={() => setShowForm((s) => !s)}>
              New Committee
            </Button>
          </div>
        }
      />

      {/* Readiness Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <span className="text-xs font-semibold uppercase text-slate-500">Overall POA Progress</span>
          <div className="mt-2 text-3xl font-extrabold text-ffa-blue dark:text-ffa-gold">
            {avgProgress}%
          </div>
          <p className="text-xs text-slate-500 mt-1">Across {poa.length} chapter activities</p>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase text-slate-500">Active Committees</span>
          <div className="mt-2 text-3xl font-extrabold">{committees.length}</div>
          <p className="text-xs text-slate-500 mt-1">Tracked by President & VP</p>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase text-slate-500">Chapter Records</span>
          <div className="mt-2 text-lg font-bold">
            {agendas.length} Agendas · {minutes.length} Minutes
          </div>
          <Link
            to="/officers/secretary"
            className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold inline-flex items-center gap-1 mt-1 hover:underline"
          >
            Open Agenda Builder <ArrowRight className="w-3 h-3" />
          </Link>
        </Card>
      </div>

      {/* Add Committee Form */}
      {showForm && (
        <Card>
          <h2 className="text-base font-bold mb-4">Appoint New Committee</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Committee Name"
                placeholder="e.g., Chapter Banquet Committee"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <Select
                label="POA Division"
                value={form.division}
                onChange={(e) => setForm({ ...form, division: e.target.value })}
              >
                {POA_DIVISIONS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id}
                  </option>
                ))}
              </Select>
              <Input
                label="Committee Chair"
                placeholder="Officer or member name"
                value={form.chair}
                onChange={(e) => setForm({ ...form, chair: e.target.value })}
              />
              <Input
                label="Committee Members"
                placeholder="Comma-separated names"
                value={form.members}
                onChange={(e) => setForm({ ...form, members: e.target.value })}
              />
            </div>
            <Input
              label="Current Next Step / Goal"
              placeholder="What should this committee report on at the next meeting?"
              value={form.nextStep}
              onChange={(e) => setForm({ ...form, nextStep: e.target.value })}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Committee</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Committees List */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Chapter Committees
        </h2>
        {committees.length === 0 ? (
          <EmptyState
            icon={Crown}
            title="No committees appointed yet"
            description="Create committees to delegate POA goals and track progress."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {committees.map((c) => (
              <Card key={c.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge tone="blue">{c.division}</Badge>
                    <h3 className="text-lg font-bold mt-1">{c.name}</h3>
                    <p className="text-xs text-slate-500">Chair: {c.chair || 'Unassigned'}</p>
                  </div>
                  <button
                    onClick={() => remove(c.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {c.members && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold">Members:</span> {c.members}
                  </p>
                )}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold uppercase text-slate-500">
                    Next Step / Committee Update
                  </label>
                  <input
                    type="text"
                    value={c.nextStep || ''}
                    onChange={(e) => update(c.id, { nextStep: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
                  />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
