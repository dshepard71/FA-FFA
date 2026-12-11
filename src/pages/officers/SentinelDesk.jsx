import { useState } from 'react';
import { ShieldCheck, Plus, Trash2, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../services/dataStore';
import { formatDate } from '../../utils/format';
import { Card, Button, Badge, Input, PageHeader } from '../../components/UI';

const DEFAULT_SETUP_TASKS = [
  'Set up officer stations & official FFA paraphernalia (Rising Sun, Plow, Ear of Corn, Bust of Washington, Flag, Owl)',
  'Arrange seating & verify projector / whiteboard / audio',
  'Prepare guest welcome table & sign-in sheet at the door',
  'Confirm refreshments and post-meeting room cleanup supplies',
];

export default function SentinelDesk() {
  const { profile } = useAuth();
  const { data: checklists, add: addChecklist, update: updateChecklist, remove: removeChecklist } =
    useCollection('sentinelChecklists');
  const { data: guests, add: addGuest, remove: removeGuest } = useCollection('guestLogs');

  const [newMeetingName, setNewMeetingName] = useState('');
  const [newMeetingDate, setNewMeetingDate] = useState(new Date().toISOString().slice(0, 10));

  const [guestForm, setGuestForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    name: '',
    affiliation: '',
    purpose: '',
  });

  const handleCreateChecklist = async (e) => {
    e.preventDefault();
    if (!newMeetingName.trim()) return;
    await addChecklist({
      meetingName: newMeetingName.trim(),
      date: newMeetingDate,
      tasks: DEFAULT_SETUP_TASKS.map((label, i) => ({
        id: `t_${Date.now()}_${i}`,
        label,
        done: false,
      })),
    });
    setNewMeetingName('');
  };

  const toggleTask = async (checklist, taskId) => {
    const nextTasks = (checklist.tasks || []).map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t
    );
    await updateChecklist(checklist.id, { tasks: nextTasks });
  };

  const handleAddGuest = async (e) => {
    e.preventDefault();
    if (!guestForm.name.trim()) return;
    await addGuest({
      ...guestForm,
      welcomedBy: profile?.name || 'Chapter Sentinel',
    });
    setGuestForm({
      date: new Date().toISOString().slice(0, 10),
      name: '',
      affiliation: '',
      purpose: '',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Stationed by the Door</Badge>}
        title="Sentinel’s Desk"
        subtitle="Prepare meeting rooms and official FFA paraphernalia, and keep a warm welcome log of chapter guests."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Room & Equipment Setup Checklists */}
        <div className="space-y-4">
          <Card>
            <h2 className="text-base font-bold mb-3 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
              New Meeting Setup Checklist
            </h2>
            <form onSubmit={handleCreateChecklist} className="flex flex-col sm:flex-row gap-2">
              <Input
                placeholder="e.g., January Chapter Meeting"
                value={newMeetingName}
                onChange={(e) => setNewMeetingName(e.target.value)}
                required
              />
              <Input
                type="date"
                value={newMeetingDate}
                onChange={(e) => setNewMeetingDate(e.target.value)}
                className="sm:w-40"
              />
              <Button type="submit" icon={Plus} className="shrink-0">
                Create
              </Button>
            </form>
          </Card>

          {checklists.map((cl) => {
            const doneCount = (cl.tasks || []).filter((t) => t.done).length;
            return (
              <Card key={cl.id} className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold">{cl.meetingName}</h3>
                    <p className="text-xs text-slate-500">
                      {formatDate(cl.date)} · {doneCount}/{(cl.tasks || []).length} ready
                    </p>
                  </div>
                  <button
                    onClick={() => removeChecklist(cl.id)}
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  {(cl.tasks || []).map((t) => (
                    <label
                      key={t.id}
                      className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() => toggleTask(cl, t.id)}
                        className="mt-1 accent-ffa-blue dark:accent-ffa-gold"
                      />
                      <span className={t.done ? 'line-through text-slate-400' : ''}>{t.label}</span>
                    </label>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Guest Sign-In Log */}
        <div className="space-y-4">
          <Card>
            <h2 className="text-base font-bold mb-3 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
              Log a Chapter Guest
            </h2>
            <form onSubmit={handleAddGuest} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Guest Name"
                  placeholder="Full name"
                  value={guestForm.name}
                  onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })}
                  required
                />
                <Input
                  label="Date"
                  type="date"
                  value={guestForm.date}
                  onChange={(e) => setGuestForm({ ...guestForm, date: e.target.value })}
                />
              </div>
              <Input
                label="Affiliation / Organization"
                placeholder="e.g., Parent, Alumni, Farm Bureau, School Board"
                value={guestForm.affiliation}
                onChange={(e) => setGuestForm({ ...guestForm, affiliation: e.target.value })}
              />
              <Input
                label="Purpose / Notes"
                placeholder="e.g., Guest speaker, Banquet visitor"
                value={guestForm.purpose}
                onChange={(e) => setGuestForm({ ...guestForm, purpose: e.target.value })}
              />
              <div className="flex justify-end">
                <Button type="submit" icon={Plus}>
                  Add to Guest Log
                </Button>
              </div>
            </form>
          </Card>

          <Card className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
              Recent Chapter Guests ({guests.length})
            </h3>
            {guests.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No guests logged yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {guests.map((g) => (
                  <div key={g.id} className="py-3 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">{g.name}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(g.date)} · {g.affiliation || 'Chapter Guest'}
                      </p>
                      {g.purpose && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          {g.purpose}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => removeGuest(g.id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
