import { useState } from 'react';
import { Lock, Send, CheckCircle2, Trash2, Printer, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCollection } from '../services/dataStore';
import { isAdvisor } from '../data/constants';
import { formatDate, formatCurrency } from '../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Textarea,
  Select,
  PageHeader,
  EmptyState,
} from '../components/UI';

const STATUS_TONES = {
  Submitted: 'amber',
  Approved: 'green',
  'Partially Approved': 'blue',
  Declined: 'red',
};

export default function FinancialAidPage() {
  const { profile } = useAuth();
  const { data: requests, add, update, remove } = useCollection('financialAidRequests');
  const { data: users } = useCollection('users');

  const advisor = isAdvisor(profile);
  const uid = profile?.uid || profile?.id;

  const [form, setForm] = useState({
    eventName: '',
    eventDate: '',
    totalEventCost: '',
    amountRequested: '',
    financialNeed: '',
    whatItWouldMean: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const [reviewEdits, setReviewEdits] = useState({});

  const getUserName = (userId, fallback) => {
    const found = users.find((u) => (u.uid || u.id) === userId);
    return found?.name || fallback || 'Member';
  };

  const myRequests = requests
    .filter((r) => r.userId === uid)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const allRequests = requests
    .slice()
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.eventName.trim() || !form.amountRequested) return;
    setSubmitting(true);
    try {
      await add({
        userId: uid,
        studentName: profile?.name || 'Member',
        studentEmail: profile?.email || '',
        eventName: form.eventName.trim(),
        eventDate: form.eventDate,
        totalEventCost: form.totalEventCost ? Number(form.totalEventCost) : null,
        amountRequested: Number(form.amountRequested) || 0,
        financialNeed: form.financialNeed.trim(),
        whatItWouldMean: form.whatItWouldMean.trim(),
        submittedDate: new Date().toISOString().slice(0, 10),
        status: 'Submitted',
        approvedAmount: null,
        advisorResponse: '',
        advisorPrivateNotes: '',
      });
      setForm({
        eventName: '',
        eventDate: '',
        totalEventCost: '',
        amountRequested: '',
        financialNeed: '',
        whatItWouldMean: '',
      });
      setSubmittedNotice(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveReview = async (req) => {
    const edit = reviewEdits[req.id] || {};
    await update(req.id, {
      status: edit.status ?? req.status ?? 'Submitted',
      approvedAmount:
        edit.approvedAmount !== undefined
          ? edit.approvedAmount === ''
            ? null
            : Number(edit.approvedAmount)
          : req.approvedAmount,
      advisorResponse: edit.advisorResponse ?? req.advisorResponse ?? '',
      advisorPrivateNotes: edit.advisorPrivateNotes ?? req.advisorPrivateNotes ?? '',
      reviewedDate: new Date().toISOString().slice(0, 10),
    });
    alert('Financial aid review saved.');
  };

  const pctRequested =
    Number(form.totalEventCost) > 0 && Number(form.amountRequested) > 0
      ? Math.round((Number(form.amountRequested) / Number(form.totalEventCost)) * 100)
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="blue">Confidential · Advisor-Only Review</Badge>}
        title="FFA Financial Aid Request"
        subtitle={
          advisor
            ? 'Confidential financial aid requests submitted by Fryeburg Academy FFA members. Only Advisors can view these submissions.'
            : 'Submit a confidential request for chapter financial assistance to attend an FFA event. Only your FFA Advisor can see your request.'
        }
        actions={
          advisor && (
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print Requests
            </Button>
          )
        }
      />

      {/* Privacy Notice */}
      <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex items-center gap-3 text-xs text-ffa-blue dark:text-blue-200 no-print">
        <Lock className="w-4 h-4 shrink-0" />
        <span>
          <strong>Strictly Confidential:</strong> Student officers and other members can never see
          financial aid requests. Only the Fryeburg Academy FFA Advisor has access to review
          submissions.
        </span>
      </div>

      {/* ADVISOR REVIEW VIEW */}
      {advisor ? (
        allRequests.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No financial aid requests yet"
            description="When a student submits an FFA Financial Aid Request, it will appear here confidentially for Advisor review."
          />
        ) : (
          <div className="space-y-4">
            {allRequests.map((req) => {
              const edit = reviewEdits[req.id] || {};
              const statusVal = edit.status ?? req.status ?? 'Submitted';
              const approvedVal =
                edit.approvedAmount !== undefined
                  ? edit.approvedAmount
                  : req.approvedAmount ?? '';
              const responseVal = edit.advisorResponse ?? req.advisorResponse ?? '';
              const privateNotesVal = edit.advisorPrivateNotes ?? req.advisorPrivateNotes ?? '';

              return (
                <Card key={req.id} className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold">
                          {getUserName(req.userId, req.studentName)}
                        </h2>
                        <Badge tone={STATUS_TONES[req.status] || 'amber'}>
                          {req.status || 'Submitted'}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Submitted {formatDate(req.submittedDate)} · Event:{' '}
                        <strong>{req.eventName}</strong>
                        {req.eventDate ? ` on ${formatDate(req.eventDate)}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Amount Requested</p>
                      <p className="text-xl font-black text-ffa-blue dark:text-ffa-gold">
                        {formatCurrency(req.amountRequested)}
                      </p>
                      {req.totalEventCost ? (
                        <p className="text-[11px] text-slate-500">
                          Total Cost: {formatCurrency(req.totalEventCost)} (
                          {Math.round((req.amountRequested / req.totalEventCost) * 100)}%)
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        Financial Need (Why requesting funds)
                      </p>
                      <p className="text-sm whitespace-pre-line leading-relaxed">
                        {req.financialNeed}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        What Attending Would Mean
                      </p>
                      <p className="text-sm whitespace-pre-line leading-relaxed">
                        {req.whatItWouldMean}
                      </p>
                    </div>
                  </div>

                  {/* Advisor Decision Controls */}
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 no-print">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Select
                        label="Decision Status"
                        value={statusVal}
                        onChange={(e) =>
                          setReviewEdits((prev) => ({
                            ...prev,
                            [req.id]: { ...prev[req.id], status: e.target.value },
                          }))
                        }
                      >
                        <option value="Submitted">Submitted (Pending Review)</option>
                        <option value="Approved">Approved</option>
                        <option value="Partially Approved">Partially Approved</option>
                        <option value="Declined">Declined</option>
                      </Select>
                      <Input
                        label="Approved Amount ($)"
                        type="number"
                        step="0.01"
                        placeholder={String(req.amountRequested || '')}
                        value={approvedVal}
                        onChange={(e) =>
                          setReviewEdits((prev) => ({
                            ...prev,
                            [req.id]: { ...prev[req.id], approvedAmount: e.target.value },
                          }))
                        }
                      />
                      <Input
                        label="Private Advisor Notes (Never shown to student)"
                        placeholder="Internal notes..."
                        value={privateNotesVal}
                        onChange={(e) =>
                          setReviewEdits((prev) => ({
                            ...prev,
                            [req.id]: { ...prev[req.id], advisorPrivateNotes: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <Input
                      label="Message to Student (Optional — visible to this student only)"
                      placeholder="e.g., Approved! Stop by the Ag Room to finalize your registration."
                      value={responseVal}
                      onChange={(e) =>
                        setReviewEdits((prev) => ({
                          ...prev,
                          [req.id]: { ...prev[req.id], advisorResponse: e.target.value },
                        }))
                      }
                    />
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => {
                          if (confirm('Delete this financial aid request permanently?')) {
                            remove(req.id);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Request
                      </button>
                      <Button size="sm" icon={CheckCircle2} onClick={() => handleSaveReview(req)}>
                        Save Decision
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        /* STUDENT SUBMISSION VIEW */
        <div className="space-y-6">
          {submittedNotice && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                Your confidential Financial Aid Request has been submitted directly to your FFA
                Advisor.
              </span>
            </div>
          )}

          <Card>
            <h2 className="text-base font-bold mb-1">Submit Financial Aid Request</h2>
            <p className="text-xs text-slate-500 mb-4">
              I, <strong>{profile?.name || 'Member'}</strong>, am requesting funds from the
              Fryeburg Academy FFA Chapter (amount requesting should typically be 55% or more of
              the cost of the event). Please write at least one paragraph for each question below.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <Input
                  label="Event Name"
                  placeholder="e.g., Maine State FFA Convention"
                  value={form.eventName}
                  onChange={(e) => setForm({ ...form, eventName: e.target.value })}
                  required
                />
                <Input
                  label="Event Date"
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  required
                />
                <Input
                  label="Total Event Cost ($ Optional)"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g., 250.00"
                  value={form.totalEventCost}
                  onChange={(e) => setForm({ ...form, totalEventCost: e.target.value })}
                />
                <Input
                  label="Amount Requesting ($)"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g., 150.00"
                  value={form.amountRequested}
                  onChange={(e) => setForm({ ...form, amountRequested: e.target.value })}
                  required
                />
              </div>

              {pctRequested !== null && (
                <p className="text-xs text-slate-500">
                  Requested amount is <strong>{pctRequested}%</strong> of the total event cost.
                </p>
              )}

              <Textarea
                label="I am requesting these funds because: (What is your financial need? — Please write at least one paragraph)"
                rows={4}
                value={form.financialNeed}
                onChange={(e) => setForm({ ...form, financialNeed: e.target.value })}
                required
              />

              <Textarea
                label="What it would mean to be able to attend this event due to the provided funds: (Why would you like to attend this event? — Please write at least one paragraph)"
                rows={4}
                value={form.whatItWouldMean}
                onChange={(e) => setForm({ ...form, whatItWouldMean: e.target.value })}
                required
              />

              <div className="flex justify-end">
                <Button type="submit" icon={Send} disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Confidential Request'}
                </Button>
              </div>
            </form>
          </Card>

          {myRequests.length > 0 && (
            <Card className="space-y-3">
              <h2 className="text-base font-bold">Your Submitted Requests</h2>
              <div className="space-y-3">
                {myRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm">{req.eventName}</p>
                        <p className="text-xs text-slate-500">
                          Event Date: {formatDate(req.eventDate)} · Requested:{' '}
                          {formatCurrency(req.amountRequested)}
                          {req.approvedAmount !== null && req.approvedAmount !== undefined
                            ? ` · Approved: ${formatCurrency(req.approvedAmount)}`
                            : ''}
                        </p>
                      </div>
                      <Badge tone={STATUS_TONES[req.status] || 'amber'}>
                        {req.status || 'Submitted'}
                      </Badge>
                    </div>
                    {req.advisorResponse && (
                      <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-xs text-ffa-blue dark:text-blue-200">
                        <strong>Advisor Response:</strong> {req.advisorResponse}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
