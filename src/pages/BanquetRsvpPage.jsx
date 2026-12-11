import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { CheckCircle2, Calendar, MapPin, Clock, Send } from 'lucide-react';
import { db, isFirebaseConfigured } from '../services/firebase';
import { addRecord } from '../services/dataStore';
import { formatDate, getDisplayImageUrl } from '../utils/format';
import { Card, Button, Input, Select, Textarea, Badge } from '../components/UI';

export default function BanquetRsvpPage() {
  const [invite, setInvite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    status: 'attending',
    guestCount: 1,
    affiliation: '',
    notes: '',
  });

  useEffect(() => {
    async function loadInvite() {
      try {
        if (isFirebaseConfigured && db) {
          const snap = await getDoc(doc(db, 'banquetInvite', 'current'));
          if (snap.exists()) {
            setInvite(snap.data());
          }
        } else {
          const raw = localStorage.getItem('fa_ffa_v2_banquetInvite');
          if (raw) {
            const arr = JSON.parse(raw);
            if (arr[0]) setInvite(arr[0]);
          }
        }
      } catch (err) {
        console.warn('Could not load public banquet invite:', err);
      } finally {
        setLoading(false);
      }
    }
    loadInvite();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await addRecord('banquetRsvps', {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        status: form.status,
        guestCount: form.status === 'attending' ? Math.max(1, Number(form.guestCount) || 1) : 0,
        affiliation: form.affiliation.trim(),
        notes: form.notes.trim(),
        checkedIn: false,
        respondedAt: new Date().toISOString().slice(0, 10),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Could not submit RSVP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inviteImg = getDisplayImageUrl(invite?.inviteImage) || invite?.inviteImageUrl || '';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ffa-blue text-ffa-gold text-xs font-bold">
            Fryeburg Academy FFA Chapter
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {invite?.title || 'Annual FFA Spring Banquet — RSVP'}
          </h1>
          {invite?.theme && (
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Theme: {invite.theme}
            </p>
          )}
        </div>

        {/* Canva / Uploaded Invitation Image */}
        {inviteImg && (
          <Card padding="p-2" className="overflow-hidden">
            <img
              src={inviteImg}
              alt="Fryeburg Academy FFA Banquet Invitation"
              className="w-full rounded-lg object-contain max-h-[600px]"
            />
          </Card>
        )}

        {/* Event Details */}
        {!loading && invite && (
          <Card className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-ffa-blue dark:text-ffa-gold shrink-0" />
              <div>
                <p className="text-[11px] uppercase font-semibold text-slate-500">Date</p>
                <p className="font-semibold">{formatDate(invite.date) || 'TBD'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-ffa-blue dark:text-ffa-gold shrink-0" />
              <div>
                <p className="text-[11px] uppercase font-semibold text-slate-500">Time</p>
                <p className="font-semibold">{invite.time || 'TBD'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-ffa-blue dark:text-ffa-gold shrink-0" />
              <div>
                <p className="text-[11px] uppercase font-semibold text-slate-500">Location</p>
                <p className="font-semibold">{invite.location || 'Fryeburg Academy'}</p>
              </div>
            </div>
          </Card>
        )}

        {/* RSVP Form */}
        {submitted ? (
          <Card className="text-center py-10 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-bold">Thank You for Your RSVP!</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Your response for the Fryeburg Academy FFA Banquet has been recorded. We look forward to celebrating with you!
            </p>
            <div className="pt-2">
              <Badge tone="blue">
                {form.name} · {form.status === 'attending' ? `Attending (${form.guestCount})` : form.status === 'maybe' ? 'Maybe' : 'Unable to Attend'}
              </Badge>
            </div>
          </Card>
        ) : (
          <Card>
            <h2 className="text-lg font-bold mb-1">Please RSVP Below</h2>
            <p className="text-xs text-slate-500 mb-5">
              No account or login required—just let us know if you can make it and how many are in your party.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Your Full Name"
                  placeholder="e.g., Jane Smith"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Will you be attending?"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="attending">Yes, I will attend!</option>
                  <option value="maybe">Maybe / Not sure yet</option>
                  <option value="declined">Sorry, unable to attend</option>
                </Select>

                {form.status === 'attending' && (
                  <Input
                    label="Total People Attending (including you)"
                    type="number"
                    min="1"
                    max="20"
                    value={form.guestCount}
                    onChange={(e) => setForm({ ...form, guestCount: e.target.value })}
                    required
                  />
                )}
              </div>

              <Input
                label="Connection to FFA (optional)"
                placeholder="e.g., Parent/Family, Alumni, Community Supporter, Faculty"
                value={form.affiliation}
                onChange={(e) => setForm({ ...form, affiliation: e.target.value })}
              />

              <Textarea
                label="Dietary Needs or Message (optional)"
                rows={2}
                placeholder="Allergies, vegetarian meal request, or a note for the chapter..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" icon={Send} disabled={submitting}>
                {submitting ? 'Submitting RSVP...' : 'Submit RSVP'}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
