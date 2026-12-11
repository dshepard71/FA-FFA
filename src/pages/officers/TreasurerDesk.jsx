import { useState } from 'react';
import {
  Plus,
  Printer,
  Trash2,
  Paperclip,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../services/dataStore';
import { formatDate, formatMonth, formatCurrency } from '../../utils/format';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  PageHeader,
  FileUploadField,
} from '../../components/UI';

const CATEGORIES = [
  'Fundraiser',
  'Membership Dues',
  'National & State Dues',
  'CDE / LDE Supplies',
  'Chapter Banquet / Events',
  'Travel & Convention',
  'Donations / Sponsorships',
  'Other',
];

const COINS = [
  { key: 'penny', label: 'Penny ($0.01)', value: 0.01 },
  { key: 'nickel', label: 'Nickel ($0.05)', value: 0.05 },
  { key: 'dime', label: 'Dime ($0.10)', value: 0.1 },
  { key: 'quarter', label: 'Quarter ($0.25)', value: 0.25 },
  { key: 'halfDollar', label: 'Half Dollar ($0.50)', value: 0.5 },
  { key: 'dollarCoin', label: 'Dollar Coin ($1.00)', value: 1.0 },
];

const BILLS = [
  { key: 'b1', label: '$1', value: 1 },
  { key: 'b2', label: '$2', value: 2 },
  { key: 'b5', label: '$5', value: 5 },
  { key: 'b10', label: '$10', value: 10 },
  { key: 'b20', label: '$20', value: 20 },
  { key: 'b50', label: '$50', value: 50 },
  { key: 'b100', label: '$100', value: 100 },
];

const BLANK_DEPOSIT = {
  date: new Date().toISOString().slice(0, 10),
  purpose: '',
  account: 'Fryeburg Academy FFA',
  counterName: '',
  coins: { penny: 0, nickel: 0, dime: 0, quarter: 0, halfDollar: 0, dollarCoin: 0 },
  bills: { b1: 0, b2: 0, b5: 0, b10: 0, b20: 0, b50: 0, b100: 0 },
  checks: [{ id: 'ck_1', name: '', checkNo: '', amount: '' }],
  syncToLedger: true,
};

export default function TreasurerDesk() {
  const { profile } = useAuth();
  const { data: transactions, add, remove } = useCollection('transactions');
  const {
    data: deposits,
    add: addDeposit,
    remove: removeDeposit,
  } = useCollection('deposits');
  const {
    data: campaigns,
    add: addCampaign,
    remove: removeCampaign,
  } = useCollection('fundraiserCampaigns');
  const {
    data: fundraiserSales,
    add: addSale,
    update: updateSale,
    remove: removeSale,
  } = useCollection('fundraiserSales');
  const { data: users, update: updateUser } = useCollection('users');

  const [tab, setTab] = useState('ledger'); // 'ledger' | 'deposits' | 'fundraisers' | 'report' | 'eventReport' | 'dues'
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));

  // Fundraiser Tracker state
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [campForm, setCampForm] = useState({
    name: '',
    itemPrice: '20',
    goalAmount: '1000',
    dueDate: new Date().toISOString().slice(0, 10),
  });
  const [saleForm, setSaleForm] = useState({
    userId: '',
    memberName: '',
    unitsSold: '1',
    amountTurnedIn: '0',
    notes: '',
  });

  const activeCampaign =
    campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0] || null;
  const activeCampaignSales = activeCampaign
    ? fundraiserSales.filter((s) => s.campaignId === activeCampaign.id)
    : [];
  const memberRoster = users
    .filter((u) => u.role !== 'advisor')
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    if (!campForm.name.trim()) return;
    const created = await addCampaign({
      name: campForm.name.trim(),
      itemPrice: Number(campForm.itemPrice) || 0,
      goalAmount: Number(campForm.goalAmount) || 0,
      dueDate: campForm.dueDate,
    });
    setSelectedCampaignId(created.id);
    setCampForm({
      name: '',
      itemPrice: '20',
      goalAmount: '1000',
      dueDate: new Date().toISOString().slice(0, 10),
    });
    setShowNewCampaign(false);
  };

  const handleAddFundraiserSale = async (e) => {
    e.preventDefault();
    if (!activeCampaign) return;
    const chosen = memberRoster.find((m) => (m.uid || m.id) === saleForm.userId);
    const finalName = chosen?.name || saleForm.memberName.trim();
    if (!finalName) {
      alert('Please select or enter a member name.');
      return;
    }
    const units = Number(saleForm.unitsSold) || 0;
    const totalOwed = units * (Number(activeCampaign.itemPrice) || 0);
    const turnedIn = Number(saleForm.amountTurnedIn) || 0;
    await addSale({
      campaignId: activeCampaign.id,
      campaignName: activeCampaign.name,
      userId: saleForm.userId || '',
      memberName: finalName,
      unitsSold: units,
      totalOwed,
      amountTurnedIn: turnedIn,
      notes: saleForm.notes.trim(),
      date: new Date().toISOString().slice(0, 10),
    });
    setSaleForm({ userId: '', memberName: '', unitsSold: '1', amountTurnedIn: '0', notes: '' });
  };

  const handleStartFundraiserDeposit = (campaign) => {
    setDepForm({
      ...BLANK_DEPOSIT,
      date: new Date().toISOString().slice(0, 10),
      purpose: `${campaign.name} Fundraiser Turn-In`,
      account: 'Fryeburg Academy FFA',
      counterName: profile?.role === 'advisor' ? 'Advisor' : profile?.name || '',
    });
    setTab('deposits');
    setShowDepositBuilder(true);
  };

  // Deposit Form state
  const [showDepositBuilder, setShowDepositBuilder] = useState(false);
  const [selectedDepositId, setSelectedDepositId] = useState(null);
  const [depForm, setDepForm] = useState({
    ...BLANK_DEPOSIT,
    counterName: profile?.role === 'advisor' ? 'Advisor' : profile?.name || '',
  });

  const calcDepositTotals = (dep) => {
    const coinSubtotal = COINS.reduce(
      (s, c) => s + (Number(dep.coins?.[c.key]) || 0) * c.value,
      0
    );
    const billsSubtotal = BILLS.reduce(
      (s, b) => s + (Number(dep.bills?.[b.key]) || 0) * b.value,
      0
    );
    const cashSubtotal = coinSubtotal + billsSubtotal;
    const checksSubtotal = (dep.checks || []).reduce(
      (s, ck) => s + (Number(ck.amount) || 0),
      0
    );
    const grandTotal = cashSubtotal + checksSubtotal;
    return { coinSubtotal, billsSubtotal, cashSubtotal, checksSubtotal, grandTotal };
  };

  const activeDeposit = deposits.find((d) => d.id === selectedDepositId) || deposits[0];

  const handleSaveDeposit = async (e) => {
    e.preventDefault();
    if (!depForm.purpose.trim()) return;
    const totals = calcDepositTotals(depForm);
    const cleanChecks = (depForm.checks || []).filter(
      (ck) => ck.name.trim() || ck.checkNo.trim() || Number(ck.amount) > 0
    );
    const saved = await addDeposit({
      date: depForm.date,
      purpose: depForm.purpose.trim(),
      account: depForm.account.trim() || 'Fryeburg Academy FFA',
      counterName: depForm.counterName.trim(),
      coins: depForm.coins,
      bills: depForm.bills,
      checks: cleanChecks,
      ...totals,
      recordedBy: profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Treasurer',
    });

    if (depForm.syncToLedger && totals.grandTotal > 0) {
      await add({
        date: depForm.date,
        type: 'income',
        category: 'Fundraiser',
        description: `Deposit: ${depForm.purpose.trim()}`,
        amount: Number(totals.grandTotal.toFixed(2)),
        receipt: null,
        recordedBy: profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Treasurer',
      });
    }

    setSelectedDepositId(saved.id);
    setDepForm({
      ...BLANK_DEPOSIT,
      checks: [{ id: `ck_${Date.now()}`, name: '', checkNo: '', amount: '' }],
      counterName: profile?.role === 'advisor' ? 'Advisor' : profile?.name || '',
    });
    setShowDepositBuilder(false);
  };

  // Event Financial Report state (matches Handbook page 35)
  const [eventMeta, setEventMeta] = useState({
    eventName: 'Fall Fundraiser',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    committee: 'Finance Committee',
    chairperson: profile?.name || '',
    categoryFilter: 'All',
  });

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'expense',
    category: 'CDE / LDE Supplies',
    description: '',
    amount: '',
    receipt: null,
  });

  const sortedTx = [...transactions].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const balance = totalIncome - totalExpense;
  const duesPaidCount = users.filter((u) => u.duesPaid).length;

  // Monthly report math
  const priorTx = transactions.filter((t) => (t.date || '').slice(0, 7) < reportMonth);
  const monthTx = sortedTx.filter((t) => (t.date || '').slice(0, 7) === reportMonth);
  const openingBalance = priorTx.reduce(
    (sum, t) => sum + (t.type === 'income' ? Number(t.amount) || 0 : -(Number(t.amount) || 0)),
    0
  );
  const monthIncome = monthTx
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const monthExpense = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const endingBalance = openingBalance + monthIncome - monthExpense;

  // Event Financial Report math
  const eventTx = [...transactions]
    .filter((t) => {
      const catOk = eventMeta.categoryFilter === 'All' || t.category === eventMeta.categoryFilter;
      const startOk = !eventMeta.startDate || (t.date || '') >= eventMeta.startDate;
      const endOk = !eventMeta.endDate || (t.date || '') <= eventMeta.endDate;
      return catOk && startOk && endOk;
    })
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  let runningEventBal = 0;
  const eventRows = eventTx.map((t) => {
    const receipt = t.type === 'income' ? Number(t.amount) || 0 : 0;
    const expense = t.type === 'expense' ? Number(t.amount) || 0 : 0;
    runningEventBal += receipt - expense;
    return { ...t, receiptAmt: receipt, expenseAmt: expense, runningBal: runningEventBal };
  });
  const eventTotalReceipts = eventRows.reduce((s, r) => s + r.receiptAmt, 0);
  const eventTotalExpenses = eventRows.reduce((s, r) => s + r.expenseAmt, 0);

  const handleAddTx = async (e) => {
    e.preventDefault();
    if (!form.description.trim() || !form.amount) return;
    await add({
      ...form,
      amount: Number(form.amount),
      recordedBy: profile?.name || 'Treasurer',
    });
    setForm({
      date: new Date().toISOString().slice(0, 10),
      type: 'expense',
      category: 'CDE / LDE Supplies',
      description: '',
      amount: '',
      receipt: null,
    });
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Chapter Finances</Badge>}
        title="Treasurer’s Desk"
        subtitle="Track income, expenses, Google Drive receipts, fundraisers, and print Monthly or Event Financial Reports."
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print Report
            </Button>
            <Button icon={Plus} onClick={() => setShowForm((s) => !s)}>
              Record Transaction
            </Button>
          </div>
        }
      />

      {/* Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 no-print">
        <Card>
          <span className="text-xs font-semibold uppercase text-slate-500">Current Balance</span>
          <div className="mt-2 text-2xl font-extrabold text-ffa-blue dark:text-ffa-gold">
            {formatCurrency(balance)}
          </div>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase text-slate-500">Total Income</span>
          <div className="mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            +{formatCurrency(totalIncome)}
          </div>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase text-slate-500">Total Expenses</span>
          <div className="mt-2 text-2xl font-extrabold text-red-600 dark:text-red-400">
            -{formatCurrency(totalExpense)}
          </div>
        </Card>
      </div>

      {/* Add Transaction Form */}
      {showForm && (
        <Card className="no-print">
          <h2 className="text-base font-bold mb-4">Record Income or Expense</h2>
          <form onSubmit={handleAddTx} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Input
                label="Date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
              <Select
                label="Type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="income">Income (+)</option>
                <option value="expense">Expense (-)</option>
              </Select>
              <Select
                label="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Input
                label="Amount ($)"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>

            <Input
              label="Description / Payee"
              placeholder="e.g., Fall Fundraiser Deposit or National FFA Supply Order"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />

            <FileUploadField
              folder="Treasurer Receipts"
              label="Receipt / Invoice (Google Drive)"
              value={form.receipt}
              onChange={(file) => setForm({ ...form, receipt: file })}
            />

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Transaction</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 no-print">
        {[
          { id: 'ledger', label: `Ledger (${transactions.length})` },
          { id: 'deposits', label: `Deposit Forms (${deposits.length})` },
          { id: 'fundraisers', label: `Fundraiser Sales (${campaigns.length})` },
          { id: 'report', label: 'Monthly Treasurer’s Report' },
          { id: 'eventReport', label: 'Event Financial Report' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === t.id
                ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: LEDGER */}
      {tab === 'ledger' && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Description</th>
                  <th className="py-2.5 pr-4">Receipt</th>
                  <th className="py-2.5 pr-4 text-right">Amount</th>
                  <th className="py-2.5 text-right no-print"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sortedTx.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 pr-4 whitespace-nowrap text-xs text-slate-500">
                      {formatDate(t.date)}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone="slate">{t.category}</Badge>
                    </td>
                    <td className="py-3 pr-4 font-medium">{t.description}</td>
                    <td className="py-3 pr-4">
                      {t.receipt ? (
                        <a
                          href={t.receipt.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-ffa-blue dark:text-ffa-gold hover:underline"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                          {t.receipt.name}
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td
                      className={`py-3 pr-4 text-right font-bold whitespace-nowrap ${
                        t.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '-'}
                      {formatCurrency(t.amount)}
                    </td>
                    <td className="py-3 text-right no-print">
                      <button
                        onClick={() => remove(t.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: FRYEBURG ACADEMY CASH/CHECK DEPOSIT FORMS */}
      {tab === 'deposits' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 no-print">
            <div>
              <h2 className="text-base font-bold">Fryeburg Academy Cash / Check Deposit Forms</h2>
              <p className="text-xs text-slate-500">
                Auto-calculates coins, bills, and checks, prints cleanly for the Business Office, and optionally records the deposit straight into your Ledger!
              </p>
            </div>
            <Button icon={Plus} onClick={() => setShowDepositBuilder((s) => !s)}>
              {showDepositBuilder ? 'Cancel' : 'New Deposit Form'}
            </Button>
          </div>

          {showDepositBuilder && (
            <Card className="no-print space-y-5">
              <h3 className="text-base font-bold">New Cash / Check Deposit</h3>
              <form onSubmit={handleSaveDeposit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <Input
                    label="Date"
                    type="date"
                    value={depForm.date}
                    onChange={(e) => setDepForm({ ...depForm, date: e.target.value })}
                    required
                  />
                  <Input
                    label="Purpose"
                    placeholder="e.g., Bake Sale / Wreath Sale"
                    value={depForm.purpose}
                    onChange={(e) => setDepForm({ ...depForm, purpose: e.target.value })}
                    required
                  />
                  <Input
                    label="Account"
                    value={depForm.account}
                    onChange={(e) => setDepForm({ ...depForm, account: e.target.value })}
                  />
                  <Input
                    label="Counted By"
                    value={depForm.counterName}
                    onChange={(e) => setDepForm({ ...depForm, counterName: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Coins & Bills */}
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                      <h4 className="text-xs font-bold uppercase text-ffa-blue dark:text-ffa-gold">
                        Coins (Enter Quantity)
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {COINS.map((c) => (
                          <Input
                            key={c.key}
                            label={c.label}
                            type="number"
                            min="0"
                            value={depForm.coins[c.key]}
                            onChange={(e) =>
                              setDepForm({
                                ...depForm,
                                coins: { ...depForm.coins, [c.key]: Number(e.target.value) || 0 },
                              })
                            }
                          />
                        ))}
                      </div>
                      <p className="text-xs font-bold text-right pt-1">
                        Coin Subtotal: {formatCurrency(calcDepositTotals(depForm).coinSubtotal)}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                      <h4 className="text-xs font-bold uppercase text-ffa-blue dark:text-ffa-gold">
                        Bills (Enter Quantity)
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {BILLS.map((b) => (
                          <Input
                            key={b.key}
                            label={b.label}
                            type="number"
                            min="0"
                            value={depForm.bills[b.key]}
                            onChange={(e) =>
                              setDepForm({
                                ...depForm,
                                bills: { ...depForm.bills, [b.key]: Number(e.target.value) || 0 },
                              })
                            }
                          />
                        ))}
                      </div>
                      <p className="text-xs font-bold text-right pt-1">
                        Bills Subtotal: {formatCurrency(calcDepositTotals(depForm).billsSubtotal)} ·
                        Cash Subtotal: {formatCurrency(calcDepositTotals(depForm).cashSubtotal)}
                      </p>
                    </div>
                  </div>

                  {/* Checks List */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase text-ffa-blue dark:text-ffa-gold">
                        Checks
                      </h4>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={Plus}
                        onClick={() =>
                          setDepForm((prev) => ({
                            ...prev,
                            checks: [
                              ...prev.checks,
                              { id: `ck_${Date.now()}`, name: '', checkNo: '', amount: '' },
                            ],
                          }))
                        }
                      >
                        Add Check
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {depForm.checks.map((ck, idx) => (
                        <div key={ck.id} className="grid grid-cols-12 gap-2 items-center">
                          <input
                            className="col-span-5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                            placeholder="Name on check"
                            value={ck.name}
                            onChange={(e) => {
                              const next = [...depForm.checks];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setDepForm({ ...depForm, checks: next });
                            }}
                          />
                          <input
                            className="col-span-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                            placeholder="Ck. No."
                            value={ck.checkNo}
                            onChange={(e) => {
                              const next = [...depForm.checks];
                              next[idx] = { ...next[idx], checkNo: e.target.value };
                              setDepForm({ ...depForm, checks: next });
                            }}
                          />
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            className="col-span-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                            placeholder="$0.00"
                            value={ck.amount}
                            onChange={(e) => {
                              const next = [...depForm.checks];
                              next[idx] = { ...next[idx], amount: e.target.value };
                              setDepForm({ ...depForm, checks: next });
                            }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDepForm({
                                ...depForm,
                                checks: depForm.checks.filter((_, i) => i !== idx),
                              })
                            }
                            className="col-span-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs font-bold text-right pt-2 border-t border-slate-200 dark:border-slate-700">
                      Checks Subtotal: {formatCurrency(calcDepositTotals(depForm).checksSubtotal)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={depForm.syncToLedger}
                      onChange={(e) => setDepForm({ ...depForm, syncToLedger: e.target.checked })}
                      className="accent-ffa-blue dark:accent-ffa-gold"
                    />
                    <span>Also record this deposit as Income (+) in the Chapter Ledger</span>
                  </label>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-xs text-slate-500 block">Grand Total of Deposit</span>
                      <span className="text-xl font-extrabold text-ffa-blue dark:text-ffa-gold">
                        {formatCurrency(calcDepositTotals(depForm).grandTotal)}
                      </span>
                    </div>
                    <Button type="submit">Save Deposit Form</Button>
                  </div>
                </div>
              </form>
            </Card>
          )}

          {/* Saved Deposits + Printable Official Fryeburg Academy Business Office Form */}
          {deposits.length === 0 ? (
            <Card className="text-center py-10 text-sm text-slate-500">
              No deposit forms saved yet. Click <strong>New Deposit Form</strong> to create a printable Fryeburg Academy Cash/Check Deposit Form.
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-2 no-print">
                {deposits.map((dep) => (
                  <div
                    key={dep.id}
                    onClick={() => setSelectedDepositId(dep.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer flex items-start justify-between gap-2 ${
                      activeDeposit?.id === dep.id
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-ffa-blue dark:border-ffa-gold'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-sm">{dep.purpose}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(dep.date)} ·{' '}
                        <strong className="text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(dep.grandTotal)}
                        </strong>
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeDeposit(dep.id);
                      }}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {activeDeposit && (
                <Card className="lg:col-span-2 print-sheet space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b-2 border-ffa-blue pb-4">
                    <div>
                      <h3 className="text-xl font-extrabold">Cash/Check Deposit Form</h3>
                      <p className="text-xs font-semibold">Fryeburg Academy</p>
                      <p className="text-xs text-slate-500">745 Main Street, Fryeburg ME 04037</p>
                    </div>
                    <div className="text-xs space-y-1">
                      <p>
                        <strong>Date:</strong> {formatDate(activeDeposit.date)}
                      </p>
                      <p>
                        <strong>Purpose:</strong> {activeDeposit.purpose}
                      </p>
                      <p>
                        <strong>Account:</strong> {activeDeposit.account}
                      </p>
                      <p>
                        <strong>Advisor:</strong> Advisor
                      </p>
                      <p>
                        <strong>Signature of Counter:</strong> _________________________
                      </p>
                      <p>
                        <strong>Signature of Business Office:</strong> _________________
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Left: Coins & Bills */}
                    <table className="w-full border border-slate-300 dark:border-slate-700">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800">
                          <th className="p-1.5 border border-slate-300 dark:border-slate-700 text-left">Denomination</th>
                          <th className="p-1.5 border border-slate-300 dark:border-slate-700 text-center">Qty</th>
                          <th className="p-1.5 border border-slate-300 dark:border-slate-700 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {COINS.map((c) => {
                          const qty = Number(activeDeposit.coins?.[c.key]) || 0;
                          return (
                            <tr key={c.key}>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700">{c.label}</td>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-center">{qty || ''}</td>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-right">
                                {qty ? formatCurrency(qty * c.value) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-50 dark:bg-slate-800/60 font-bold">
                          <td colSpan={2} className="p-1.5 border border-slate-300 dark:border-slate-700">Coin Subtotal</td>
                          <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-right">
                            {formatCurrency(activeDeposit.coinSubtotal)}
                          </td>
                        </tr>
                        {BILLS.map((b) => {
                          const qty = Number(activeDeposit.bills?.[b.key]) || 0;
                          return (
                            <tr key={b.key}>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700">{b.label}</td>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-center">{qty || ''}</td>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-right">
                                {qty ? formatCurrency(qty * b.value) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-50 dark:bg-slate-800/60 font-bold">
                          <td colSpan={2} className="p-1.5 border border-slate-300 dark:border-slate-700">Bills Subtotal</td>
                          <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-right">
                            {formatCurrency(activeDeposit.billsSubtotal)}
                          </td>
                        </tr>
                        <tr className="bg-slate-100 dark:bg-slate-800 font-bold">
                          <td colSpan={2} className="p-1.5 border border-slate-300 dark:border-slate-700">Cash Subtotal</td>
                          <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-right">
                            {formatCurrency(activeDeposit.cashSubtotal)}
                          </td>
                        </tr>
                        <tr className="bg-slate-100 dark:bg-slate-800 font-bold">
                          <td colSpan={2} className="p-1.5 border border-slate-300 dark:border-slate-700">Checks Subtotal</td>
                          <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-right">
                            {formatCurrency(activeDeposit.checksSubtotal)}
                          </td>
                        </tr>
                        <tr className="bg-blue-50 dark:bg-blue-950/50 font-extrabold text-sm">
                          <td colSpan={2} className="p-2 border border-slate-300 dark:border-slate-700">
                            Grand Total of Deposit
                          </td>
                          <td className="p-2 border border-slate-300 dark:border-slate-700 text-right text-ffa-blue dark:text-ffa-gold">
                            {formatCurrency(activeDeposit.grandTotal)}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Right: Checks Table */}
                    <table className="w-full border border-slate-300 dark:border-slate-700 h-fit">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800">
                          <th className="p-1.5 border border-slate-300 dark:border-slate-700 w-8">#</th>
                          <th className="p-1.5 border border-slate-300 dark:border-slate-700 text-left">Name</th>
                          <th className="p-1.5 border border-slate-300 dark:border-slate-700 text-left">Ck. No.</th>
                          <th className="p-1.5 border border-slate-300 dark:border-slate-700 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeDeposit.checks || []).length === 0 ? (
                          <tr>
                            <td colSpan={4} className="p-4 text-center text-slate-400">
                              No checks included in this deposit.
                            </td>
                          </tr>
                        ) : (
                          (activeDeposit.checks || []).map((ck, i) => (
                            <tr key={ck.id || i}>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-center">{i + 1}</td>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700">{ck.name}</td>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700">{ck.checkNo}</td>
                              <td className="p-1.5 border border-slate-300 dark:border-slate-700 text-right">
                                {formatCurrency(ck.amount)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MONTHLY TREASURER'S REPORT */}
      {tab === 'report' && (
        <Card className="print-sheet space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-ffa-blue pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-ffa-blue dark:text-ffa-gold">
                Fryeburg Academy FFA Chapter — Official Monthly Treasurer’s Report
              </p>
              <h2 className="text-2xl font-extrabold mt-1">{formatMonth(reportMonth)}</h2>
            </div>
            <div className="no-print">
              <Input
                label="Select Month"
                type="month"
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <div className="text-xs text-slate-500">Opening Balance</div>
              <div className="text-lg font-bold mt-1">{formatCurrency(openingBalance)}</div>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
              <div className="text-xs text-emerald-700 dark:text-emerald-300">Monthly Income</div>
              <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                +{formatCurrency(monthIncome)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900">
              <div className="text-xs text-red-700 dark:text-red-300">Monthly Expenses</div>
              <div className="text-lg font-bold text-red-700 dark:text-red-300 mt-1">
                -{formatCurrency(monthExpense)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <div className="text-xs text-ffa-blue dark:text-blue-300">Ending Balance</div>
              <div className="text-lg font-extrabold text-ffa-blue dark:text-ffa-gold mt-1">
                {formatCurrency(endingBalance)}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
              Itemized Transactions ({monthTx.length})
            </h3>
            {monthTx.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No transactions recorded for {formatMonth(reportMonth)}.
              </p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                    <th className="py-2">Date</th>
                    <th className="py-2">Category</th>
                    <th className="py-2">Description</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {monthTx.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2 text-xs text-slate-500">{formatDate(t.date)}</td>
                      <td className="py-2 text-xs">{t.category}</td>
                      <td className="py-2 font-medium">{t.description}</td>
                      <td className="py-2 text-right font-semibold">
                        {t.type === 'income' ? '+' : '-'}
                        {formatCurrency(t.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex justify-between text-xs text-slate-500">
            <span>
              Prepared by: {profile?.role === 'advisor' ? 'Advisor' : profile?.name || 'Chapter Treasurer'}
            </span>
            <span>File copy in Fryeburg Academy FFA Secretary’s Book</span>
          </div>
        </Card>
      )}

      {/* TAB 3: EVENT FINANCIAL REPORT (Matches Handbook Page 35) */}
      {tab === 'eventReport' && (
        <div className="space-y-4">
          <Card className="no-print">
            <h3 className="text-sm font-bold mb-3">Configure Event Financial Report</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Input
                label="Name of Project or Event"
                value={eventMeta.eventName}
                onChange={(e) => setEventMeta({ ...eventMeta, eventName: e.target.value })}
              />
              <Input
                label="Committee Responsible"
                value={eventMeta.committee}
                onChange={(e) => setEventMeta({ ...eventMeta, committee: e.target.value })}
              />
              <Input
                label="Chairperson"
                value={eventMeta.chairperson}
                onChange={(e) => setEventMeta({ ...eventMeta, chairperson: e.target.value })}
              />
              <Input
                label="Start Date"
                type="date"
                value={eventMeta.startDate}
                onChange={(e) => setEventMeta({ ...eventMeta, startDate: e.target.value })}
              />
              <Input
                label="End Date"
                type="date"
                value={eventMeta.endDate}
                onChange={(e) => setEventMeta({ ...eventMeta, endDate: e.target.value })}
              />
              <Select
                label="Filter by Category"
                value={eventMeta.categoryFilter}
                onChange={(e) => setEventMeta({ ...eventMeta, categoryFilter: e.target.value })}
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
          </Card>

          <Card className="print-sheet space-y-5">
            <div className="text-center border-b-2 border-ffa-blue pb-3">
              <p className="text-xs font-bold uppercase tracking-widest text-ffa-blue dark:text-ffa-gold">
                Fryeburg Academy FFA Chapter
              </p>
              <h2 className="text-2xl font-extrabold mt-1">Event Financial Report</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              <p>
                <strong>Name of Project or Event:</strong> {eventMeta.eventName}
              </p>
              <p>
                <strong>For Period:</strong> {formatDate(eventMeta.startDate)} –{' '}
                {formatDate(eventMeta.endDate)}
              </p>
              <p>
                <strong>Committee Responsible:</strong> {eventMeta.committee}
              </p>
              <p>
                <strong>Chairperson:</strong> {eventMeta.chairperson}
              </p>
            </div>

            <table className="w-full text-sm border border-slate-300 dark:border-slate-700">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-xs uppercase">
                  <th className="p-2.5 border border-slate-300 dark:border-slate-700 text-left">Date</th>
                  <th className="p-2.5 border border-slate-300 dark:border-slate-700 text-left">Item</th>
                  <th className="p-2.5 border border-slate-300 dark:border-slate-700 text-right">Receipts</th>
                  <th className="p-2.5 border border-slate-300 dark:border-slate-700 text-right">Expenses</th>
                  <th className="p-2.5 border border-slate-300 dark:border-slate-700 text-right">Balance</th>
                </tr>
              </thead>
              <tbody>
                {eventRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">
                      No transactions match this event period/category.
                    </td>
                  </tr>
                ) : (
                  eventRows.map((r) => (
                    <tr key={r.id}>
                      <td className="p-2.5 border border-slate-300 dark:border-slate-700 text-xs">
                        {formatDate(r.date)}
                      </td>
                      <td className="p-2.5 border border-slate-300 dark:border-slate-700">
                        {r.description}
                      </td>
                      <td className="p-2.5 border border-slate-300 dark:border-slate-700 text-right">
                        {r.receiptAmt ? formatCurrency(r.receiptAmt) : ''}
                      </td>
                      <td className="p-2.5 border border-slate-300 dark:border-slate-700 text-right">
                        {r.expenseAmt ? formatCurrency(r.expenseAmt) : ''}
                      </td>
                      <td className="p-2.5 border border-slate-300 dark:border-slate-700 text-right font-semibold">
                        {formatCurrency(r.runningBal)}
                      </td>
                    </tr>
                  ))
                )}
                <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold">
                  <td className="p-2.5 border border-slate-300 dark:border-slate-700"></td>
                  <td className="p-2.5 border border-slate-300 dark:border-slate-700">Totals</td>
                  <td className="p-2.5 border border-slate-300 dark:border-slate-700 text-right">
                    {formatCurrency(eventTotalReceipts)}
                  </td>
                  <td className="p-2.5 border border-slate-300 dark:border-slate-700 text-right">
                    {formatCurrency(eventTotalExpenses)}
                  </td>
                  <td className="p-2.5 border border-slate-300 dark:border-slate-700 text-right">
                    {formatCurrency(eventTotalReceipts - eventTotalExpenses)}
                  </td>
                </tr>
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* TAB: FUNDRAISER SALES & TURN-IN TRACKER */}
      {tab === 'fundraisers' && (
        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">Fundraiser Sales &amp; Money Turn-In Tracker</h2>
                <p className="text-xs text-slate-500">
                  Track each member&apos;s orders, amount owed vs. turned in, and jump straight to a
                  Fryeburg Academy Deposit Form.
                </p>
              </div>
              <Button size="sm" icon={Plus} onClick={() => setShowNewCampaign((s) => !s)}>
                {showNewCampaign ? 'Close Form' : 'New Fundraiser'}
              </Button>
            </div>

            {showNewCampaign && (
              <form
                onSubmit={handleCreateCampaign}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              >
                <Input
                  label="Fundraiser Name"
                  placeholder="e.g., Fall Wreath Sale 2026"
                  value={campForm.name}
                  onChange={(e) => setCampForm({ ...campForm, name: e.target.value })}
                  required
                />
                <Input
                  label="Price per Item ($)"
                  type="number"
                  step="0.01"
                  value={campForm.itemPrice}
                  onChange={(e) => setCampForm({ ...campForm, itemPrice: e.target.value })}
                  required
                />
                <Input
                  label="Goal ($)"
                  type="number"
                  step="1"
                  value={campForm.goalAmount}
                  onChange={(e) => setCampForm({ ...campForm, goalAmount: e.target.value })}
                />
                <Input
                  label="Turn-In Due Date"
                  type="date"
                  value={campForm.dueDate}
                  onChange={(e) => setCampForm({ ...campForm, dueDate: e.target.value })}
                />
                <Button type="submit" icon={Plus}>
                  Create
                </Button>
              </form>
            )}

            {campaigns.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {campaigns.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCampaignId(c.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      activeCampaign?.id === c.id
                        ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {c.name} ({formatCurrency(c.itemPrice)}/ea)
                  </button>
                ))}
              </div>
            )}
          </Card>

          {activeCampaign ? (
            <>
              {(() => {
                const totalUnits = activeCampaignSales.reduce(
                  (s, r) => s + (Number(r.unitsSold) || 0),
                  0
                );
                const totalExpected = activeCampaignSales.reduce(
                  (s, r) => s + (Number(r.totalOwed) || 0),
                  0
                );
                const totalTurnedIn = activeCampaignSales.reduce(
                  (s, r) => s + (Number(r.amountTurnedIn) || 0),
                  0
                );
                const remaining = Math.max(0, totalExpected - totalTurnedIn);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <Card>
                      <p className="text-xs text-slate-500 font-semibold uppercase">Items Sold</p>
                      <p className="text-2xl font-extrabold mt-1">{totalUnits}</p>
                    </Card>
                    <Card>
                      <p className="text-xs text-slate-500 font-semibold uppercase">Total Sales</p>
                      <p className="text-2xl font-extrabold text-ffa-blue dark:text-ffa-gold mt-1">
                        {formatCurrency(totalExpected)}
                      </p>
                    </Card>
                    <Card>
                      <p className="text-xs text-emerald-600 font-semibold uppercase">Turned In</p>
                      <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                        {formatCurrency(totalTurnedIn)}
                      </p>
                    </Card>
                    <Card>
                      <p className="text-xs text-amber-600 font-semibold uppercase">Still Owed</p>
                      <p className="text-2xl font-extrabold text-amber-600 mt-1">
                        {formatCurrency(remaining)}
                      </p>
                    </Card>
                  </div>
                );
              })()}

              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">
                    Log Member Sales — {activeCampaign.name} ({formatCurrency(activeCampaign.itemPrice)} each)
                  </h3>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleStartFundraiserDeposit(activeCampaign)}
                    >
                      Prepare Deposit Form →
                    </Button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete fundraiser "${activeCampaign.name}"?`)) {
                          removeCampaign(activeCampaign.id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      title="Delete fundraiser"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={handleAddFundraiserSale}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
                >
                  <Select
                    label="Member"
                    value={saleForm.userId}
                    onChange={(e) => {
                      const m = memberRoster.find((u) => (u.uid || u.id) === e.target.value);
                      setSaleForm({
                        ...saleForm,
                        userId: e.target.value,
                        memberName: m?.name || '',
                      });
                    }}
                  >
                    <option value="">Select member...</option>
                    {memberRoster.map((m) => (
                      <option key={m.id} value={m.uid || m.id}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Units Sold"
                    type="number"
                    min="0"
                    value={saleForm.unitsSold}
                    onChange={(e) => setSaleForm({ ...saleForm, unitsSold: e.target.value })}
                    required
                  />
                  <Input
                    label="Amount Turned In ($)"
                    type="number"
                    step="0.01"
                    min="0"
                    value={saleForm.amountTurnedIn}
                    onChange={(e) => setSaleForm({ ...saleForm, amountTurnedIn: e.target.value })}
                  />
                  <Input
                    label="Notes (Cash/Check #)"
                    placeholder="Optional"
                    value={saleForm.notes}
                    onChange={(e) => setSaleForm({ ...saleForm, notes: e.target.value })}
                  />
                  <Button type="submit" icon={Plus}>
                    Add Sale
                  </Button>
                </form>

                {activeCampaignSales.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    No member sales logged for {activeCampaign.name} yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                          <th className="py-2 pr-3">Member</th>
                          <th className="py-2 pr-3 text-right">Units</th>
                          <th className="py-2 pr-3 text-right">Total Owed</th>
                          <th className="py-2 pr-3 text-right">Turned In</th>
                          <th className="py-2 pr-3 text-right">Balance</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {activeCampaignSales.map((s) => {
                          const bal = Math.max(
                            0,
                            (Number(s.totalOwed) || 0) - (Number(s.amountTurnedIn) || 0)
                          );
                          const paid = bal <= 0.001;
                          return (
                            <tr key={s.id}>
                              <td className="py-2.5 pr-3 font-semibold">
                                {s.memberName}
                                {s.notes && (
                                  <span className="block text-[11px] font-normal text-slate-500">
                                    {s.notes}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 pr-3 text-right">{s.unitsSold}</td>
                              <td className="py-2.5 pr-3 text-right">
                                {formatCurrency(s.totalOwed)}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-semibold text-emerald-600">
                                {formatCurrency(s.amountTurnedIn)}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-semibold text-amber-600">
                                {formatCurrency(bal)}
                              </td>
                              <td className="py-2.5 pr-3">
                                <Badge tone={paid ? 'green' : 'amber'}>
                                  {paid ? 'Paid in Full' : 'Balance Due'}
                                </Badge>
                              </td>
                              <td className="py-2.5 text-right whitespace-nowrap">
                                {!paid && (
                                  <button
                                    onClick={() =>
                                      updateSale(s.id, { amountTurnedIn: s.totalOwed })
                                    }
                                    className="text-xs font-semibold text-emerald-600 hover:underline mr-2 cursor-pointer"
                                  >
                                    Mark Paid
                                  </button>
                                )}
                                <button
                                  onClick={() => removeSale(s.id)}
                                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                  title="Delete entry"
                                >
                                  <Trash2 className="w-4 h-4 inline" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          ) : (
            <Card>
              <p className="text-sm text-slate-500 text-center py-6">
                Click &ldquo;New Fundraiser&rdquo; above to start tracking your next wreath, plant,
                or fruit sale!
              </p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
