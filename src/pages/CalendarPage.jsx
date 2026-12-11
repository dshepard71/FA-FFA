import { useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Printer,
  Pencil,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor, isOfficer } from '../data/constants';
import { formatDate } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  PageHeader,
} from '../components/UI';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const CATEGORY_STYLES = {
  Meeting: 'bg-blue-100 text-ffa-blue dark:bg-blue-950 dark:text-blue-300',
  POA: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300',
  'CDE / LDE': 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
  Fundraiser: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  Banquet: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  Other: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function CalendarPage() {
  const { profile } = useAuth();
  const { data: customEvents, add, update: updateCustom, remove } = useCollection('calendarEvents');
  const { data: agendas, update: updateAgenda } = useCollection('agendas');
  const { data: poa, update: updatePoa } = useCollection('poaActivities');
  const { data: banquets, update: updateBanquet } = useCollection('banquetPlans');

  const canManage = isAdvisor(profile) || isOfficer(profile);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-indexed
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null); // { source, rawId } | null
  const [form, setForm] = useState({
    title: '',
    date: now.toISOString().slice(0, 10),
    time: '',
    category: 'CDE / LDE',
    location: '',
    notes: '',
  });

  // Merge all chapter dates into one unified calendar feed
  const allEvents = [
    ...customEvents.map((e) => ({ ...e, rawId: e.id, source: 'custom' })),
    ...agendas
      .filter((a) => a.date)
      .map((a) => ({
        id: `ag_${a.id}`,
        rawId: a.id,
        title: a.title,
        date: a.date,
        time: a.time || '',
        category: 'Meeting',
        location: a.place || a.location || '',
        notes: a.notes || '',
        source: 'agenda',
      })),
    ...poa
      .filter((p) => p.targetDate)
      .map((p) => ({
        id: `poa_${p.id}`,
        rawId: p.id,
        title: p.title,
        date: p.targetDate,
        time: '',
        category: 'POA',
        location: p.committee || p.division || '',
        notes: p.description || '',
        source: 'poa',
      })),
    ...banquets
      .filter((b) => b.date)
      .map((b) => ({
        id: `bq_${b.id}`,
        rawId: b.id,
        title: b.title || 'Annual FFA Spring Banquet',
        date: b.date,
        time: b.time || '',
        category: 'Banquet',
        location: b.location || '',
        notes: '',
        source: 'banquet',
      })),
  ].sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  const resetForm = () => {
    setEditingEvent(null);
    setForm({
      title: '',
      date: now.toISOString().slice(0, 10),
      time: '',
      category: 'CDE / LDE',
      location: '',
      notes: '',
    });
  };

  const startEditEvent = (ev) => {
    setEditingEvent({ source: ev.source, rawId: ev.rawId || ev.id });
    setForm({
      title: ev.title || '',
      date: ev.date || now.toISOString().slice(0, 10),
      time: ev.time || '',
      category: ev.category || 'CDE / LDE',
      location: ev.location || '',
      notes: ev.notes || '',
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date) return;

    if (editingEvent) {
      if (editingEvent.source === 'custom') {
        await updateCustom(editingEvent.rawId, {
          title: form.title,
          date: form.date,
          time: form.time,
          category: form.category,
          location: form.location,
          notes: form.notes,
        });
      } else if (editingEvent.source === 'agenda') {
        await updateAgenda(editingEvent.rawId, {
          title: form.title,
          date: form.date,
          time: form.time,
          place: form.location,
          location: form.location,
        });
      } else if (editingEvent.source === 'poa') {
        await updatePoa(editingEvent.rawId, {
          title: form.title,
          targetDate: form.date,
        });
      } else if (editingEvent.source === 'banquet') {
        await updateBanquet(editingEvent.rawId, {
          title: form.title,
          date: form.date,
          time: form.time,
          location: form.location,
        });
      }
    } else {
      await add({
        ...form,
        createdBy: profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Officer',
      });
    }
    resetForm();
    setShowForm(false);
  };

  // Calendar Grid Math
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthEvents = allEvents.filter((e) => (e.date || '').startsWith(monthPrefix));

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const todayStr = now.toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="blue">Fryeburg Academy FFA Schedule</Badge>}
        title="Chapter Calendar"
        subtitle="Automatically combines Chapter Meetings, POA target dates, the Spring Banquet, and custom CDE/LDE or fundraiser events."
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print Calendar
            </Button>
            {canManage && (
              <Button
                icon={Plus}
                onClick={() => {
                  resetForm();
                  setShowForm((s) => !s);
                }}
              >
                Add Calendar Event
              </Button>
            )}
          </div>
        }
      />

      {showForm && canManage && (
        <Card className="no-print">
          <h2 className="text-base font-bold mb-4">
            {editingEvent ? 'Edit Chapter Event' : 'Add Chapter Event'}
          </h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <Input
                  label="Event Title"
                  placeholder="e.g., Maine FFA State Convention / Forestry Practice"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <Input
                label="Date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
              <Input
                label="Time (optional)"
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
              />
              <Select
                label="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="CDE / LDE">CDE / LDE</option>
                <option value="Meeting">Chapter Meeting</option>
                <option value="Fundraiser">Fundraiser</option>
                <option value="POA">POA Activity</option>
                <option value="Banquet">Banquet</option>
                <option value="Other">Other</option>
              </Select>
              <Input
                label="Location"
                placeholder="Ag Room / UMaine / Fryeburg Fair"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Notes"
                  placeholder="Official dress required, permission slip due, etc."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">{editingEvent ? 'Save Changes' : 'Add to Calendar'}</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Calendar Controls & Grid */}
      <Card className="print-sheet space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-ffa-blue dark:text-ffa-gold" />
            {MONTH_NAMES[month]} {year}
          </h2>
          <div className="flex items-center gap-2 no-print">
            <Button size="sm" variant="secondary" onClick={prevMonth} icon={ChevronLeft}>
              Prev
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setYear(now.getFullYear());
                setMonth(now.getMonth());
              }}
            >
              Today
            </Button>
            <Button size="sm" variant="secondary" onClick={nextMonth}>
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold uppercase text-slate-500">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1.5">
              {d}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, idx) => {
            if (!day) {
              return <div key={`empty_${idx}`} className="min-h-[84px] rounded-lg bg-slate-50/50 dark:bg-slate-900/30" />;
            }
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayEvents = allEvents.filter((e) => e.date === dateStr);
            const isToday = dateStr === todayStr;

            return (
              <div
                key={dateStr}
                className={`min-h-[84px] p-1.5 rounded-lg border text-xs flex flex-col gap-1 ${
                  isToday
                    ? 'border-ffa-blue dark:border-ffa-gold bg-blue-50/40 dark:bg-blue-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                }`}
              >
                <span
                  className={`font-bold text-[11px] w-5 h-5 flex items-center justify-center rounded-full ${
                    isToday ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {day}
                </span>
                <div className="space-y-1 overflow-hidden">
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => canManage && startEditEvent(ev)}
                      title={`${ev.title}${ev.location ? ` (${ev.location})` : ''}${canManage ? ' — Click to edit' : ''}`}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate ${
                        canManage ? 'cursor-pointer hover:opacity-80' : ''
                      } ${
                        CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.Other
                      }`}
                    >
                      {ev.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Month Events List */}
      <Card className="space-y-3">
        <h3 className="text-base font-bold">
          Events in {MONTH_NAMES[month]} {year} ({monthEvents.length})
        </h3>
        {monthEvents.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            No events scheduled in {MONTH_NAMES[month]} yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {monthEvents.map((ev) => (
              <div key={ev.id} className="py-3 flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.Other
                      }`}
                    >
                      {ev.category}
                    </span>
                    <span className="font-bold text-sm">{ev.title}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {formatDate(ev.date)}
                    {ev.time ? ` at ${ev.time}` : ''}
                    {ev.location ? ` · ${ev.location}` : ''}
                  </p>
                  {ev.notes && <p className="text-xs text-slate-600 dark:text-slate-400">{ev.notes}</p>}
                </div>
                {canManage && (
                  <div className="flex items-center gap-1 shrink-0 no-print">
                    <button
                      onClick={() => startEditEvent(ev)}
                      className="p-1.5 text-slate-400 hover:text-ffa-blue dark:hover:text-ffa-gold cursor-pointer"
                      title="Edit event"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {ev.source === 'custom' && (
                      <button
                        onClick={() => {
                          if (confirm(`Delete "${ev.title}" from the calendar?`)) {
                            remove(ev.rawId || ev.id);
                          }
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
