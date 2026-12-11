import { useState } from 'react';
import { Shirt, Plus, CheckCircle2, ArrowRightLeft, Trash2, Search } from 'lucide-react';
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
  EmptyState,
} from '../components/UI';

const ITEM_TYPES = [
  'FFA Blue Jacket',
  'FFA Official Tie',
  'FFA Official Scarf',
  'White Collared Shirt',
  'Black Slacks',
  'Black Skirt',
  'Black Dress Shoes',
  'Other Official Dress',
];

export default function LoanClosetPage() {
  const { profile } = useAuth();
  const { data: items, add, update, remove } = useCollection('loanCloset');
  const { data: users } = useCollection('users');

  const canManage = isAdvisor(profile) || isOfficer(profile);
  const members = users
    .filter((u) => u.role !== 'advisor' && u.role !== 'parent' && u.role !== 'pending')
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'available' | 'checked_out'
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [checkoutItem, setCheckoutItem] = useState(null);

  const [newForm, setNewForm] = useState({
    itemType: ITEM_TYPES[0],
    size: '',
    label: '',
    condition: 'Good',
    notes: '',
  });

  const [checkoutForm, setCheckoutForm] = useState({
    borrowerUid: '',
    borrowerName: '',
    eventName: '',
    checkoutDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
  });

  const availableCount = items.filter((i) => i.status !== 'checked_out').length;
  const checkedOutCount = items.filter((i) => i.status === 'checked_out').length;

  const filtered = items
    .filter((i) => {
      if (filterStatus === 'available') return i.status !== 'checked_out';
      if (filterStatus === 'checked_out') return i.status === 'checked_out';
      return true;
    })
    .filter((i) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        (i.itemType || '').toLowerCase().includes(q) ||
        (i.size || '').toLowerCase().includes(q) ||
        (i.label || '').toLowerCase().includes(q) ||
        (i.borrowerName || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => (a.itemType || '').localeCompare(b.itemType || ''));

  const handleAddItem = async (e) => {
    e.preventDefault();
    await add({
      ...newForm,
      label: newForm.label.trim() || `${newForm.itemType} (${newForm.size || 'One Size'})`,
      status: 'available',
      borrowerUid: '',
      borrowerName: '',
      checkoutDate: '',
      dueDate: '',
      eventName: '',
    });
    setNewForm({ itemType: ITEM_TYPES[0], size: '', label: '', condition: 'Good', notes: '' });
    setShowAdd(false);
  };

  const openCheckout = (item) => {
    setCheckoutItem(item);
    setCheckoutForm({
      borrowerUid: members[0]?.uid || members[0]?.id || '',
      borrowerName: members[0]?.name || '',
      eventName: '',
      checkoutDate: new Date().toISOString().slice(0, 10),
      dueDate: '',
    });
  };

  const handleConfirmCheckout = async (e) => {
    e.preventDefault();
    if (!checkoutItem) return;
    const chosen = members.find((m) => (m.uid || m.id) === checkoutForm.borrowerUid);
    const finalName = chosen?.name || checkoutForm.borrowerName.trim();
    if (!finalName) {
      alert('Please select or enter a member name.');
      return;
    }
    await update(checkoutItem.id, {
      status: 'checked_out',
      borrowerUid: checkoutForm.borrowerUid || '',
      borrowerName: finalName,
      eventName: checkoutForm.eventName.trim(),
      checkoutDate: checkoutForm.checkoutDate,
      dueDate: checkoutForm.dueDate,
    });
    setCheckoutItem(null);
  };

  const handleMarkReturned = async (item) => {
    await update(item.id, {
      status: 'available',
      borrowerUid: '',
      borrowerName: '',
      eventName: '',
      checkoutDate: '',
      dueDate: '',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge tone="gold">Fryeburg Academy FFA Closet</Badge>}
        title="Official Dress & Jacket Loan Closet"
        subtitle="Track chapter-owned blue corduroy jackets, ties, scarves, and Official Dress pieces loaned out for contests, conventions, and banquet."
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setShowAdd((s) => !s)}>
              {showAdd ? 'Close Form' : 'Add Closet Item'}
            </Button>
          )
        }
      />

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Items</p>
          <p className="text-3xl font-extrabold mt-1">{items.length}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Available</p>
          <p className="text-3xl font-extrabold text-emerald-600 mt-1">{availableCount}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">Checked Out</p>
          <p className="text-3xl font-extrabold text-amber-600 mt-1">{checkedOutCount}</p>
        </Card>
      </div>

      {/* Add New Item Form */}
      {showAdd && canManage && (
        <Card>
          <h2 className="text-base font-bold mb-4">Add Item to Official Dress Closet</h2>
          <form onSubmit={handleAddItem} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Select
                label="Item Type"
                value={newForm.itemType}
                onChange={(e) => setNewForm({ ...newForm, itemType: e.target.value })}
              >
                {ITEM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <Input
                label="Size"
                placeholder="e.g., 38 Regular, M, One Size"
                value={newForm.size}
                onChange={(e) => setNewForm({ ...newForm, size: e.target.value })}
                required
              />
              <Input
                label="Tag / Label (Optional)"
                placeholder="e.g., Jacket #4 (No Name)"
                value={newForm.label}
                onChange={(e) => setNewForm({ ...newForm, label: e.target.value })}
              />
              <Select
                label="Condition"
                value={newForm.condition}
                onChange={(e) => setNewForm({ ...newForm, condition: e.target.value })}
              >
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Needs Cleaning / Repair">Needs Cleaning / Repair</option>
              </Select>
            </div>
            <Input
              label="Notes (Optional)"
              placeholder="e.g., Stored in Ag Room closet rack B"
              value={newForm.notes}
              onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" icon={Plus}>
                Save Item
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Checkout Modal */}
      {checkoutItem && canManage && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCheckoutItem(null)}
        >
          <div
            className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-base">
              Check Out: {checkoutItem.label || checkoutItem.itemType} ({checkoutItem.size})
            </h3>
            <form onSubmit={handleConfirmCheckout} className="space-y-3">
              {members.length > 0 ? (
                <Select
                  label="Select Member"
                  value={checkoutForm.borrowerUid}
                  onChange={(e) => {
                    const m = members.find((u) => (u.uid || u.id) === e.target.value);
                    setCheckoutForm({
                      ...checkoutForm,
                      borrowerUid: e.target.value,
                      borrowerName: m?.name || '',
                    });
                  }}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.uid || m.id}>
                      {m.name} {m.gradYear ? `(Class of ${m.gradYear})` : ''}
                    </option>
                  ))}
                  <option value="">-- Enter Custom Name Below --</option>
                </Select>
              ) : null}

              {(!checkoutForm.borrowerUid || members.length === 0) && (
                <Input
                  label="Member Name"
                  placeholder="Student full name"
                  value={checkoutForm.borrowerName}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, borrowerName: e.target.value })}
                  required
                />
              )}

              <Input
                label="Event / Purpose"
                placeholder="e.g., Maine State Convention, Spring Banquet"
                value={checkoutForm.eventName}
                onChange={(e) => setCheckoutForm({ ...checkoutForm, eventName: e.target.value })}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Checkout Date"
                  type="date"
                  value={checkoutForm.checkoutDate}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, checkoutDate: e.target.value })}
                  required
                />
                <Input
                  label="Return By"
                  type="date"
                  value={checkoutForm.dueDate}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, dueDate: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setCheckoutItem(null)}>
                  Cancel
                </Button>
                <Button type="submit" icon={ArrowRightLeft}>
                  Confirm Checkout
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All (${items.length})` },
            { id: 'available', label: `Available (${availableCount})` },
            { id: 'checked_out', label: `Checked Out (${checkedOutCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                filterStatus === tab.id
                  ? 'bg-ffa-blue text-white dark:bg-ffa-gold dark:text-slate-950'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search size, type, borrower..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-ffa-blue"
          />
        </div>
      </div>

      {/* Inventory List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Shirt}
          title="No Official Dress items listed yet"
          description="Add chapter-owned FFA jackets, ties, scarves, and Official Dress pieces to track sizes and student checkouts."
          action={
            canManage && (
              <Button icon={Plus} onClick={() => setShowAdd(true)}>
                Add First Closet Item
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isOut = item.status === 'checked_out';
            return (
              <Card key={item.id} className="flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={isOut ? 'amber' : 'green'}>
                      {isOut ? 'Checked Out' : 'Available'}
                    </Badge>
                    <Badge tone="blue">Size: {item.size}</Badge>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm">{item.label || item.itemType}</h3>
                    <p className="text-xs text-slate-500">
                      {item.itemType} · Condition: {item.condition || 'Good'}
                    </p>
                  </div>
                  {item.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">{item.notes}</p>
                  )}
                  {isOut && (
                    <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs space-y-0.5">
                      <p className="font-bold text-amber-900 dark:text-amber-200">
                        Borrowed by: {item.borrowerName}
                      </p>
                      {item.eventName && (
                        <p className="text-amber-800 dark:text-amber-300">Event: {item.eventName}</p>
                      )}
                      <p className="text-amber-700 dark:text-amber-400">
                        Out: {formatDate(item.checkoutDate)}
                        {item.dueDate ? ` · Due: ${formatDate(item.dueDate)}` : ''}
                      </p>
                    </div>
                  )}
                </div>

                {canManage && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {isOut ? (
                      <Button
                        size="sm"
                        variant="success"
                        icon={CheckCircle2}
                        onClick={() => handleMarkReturned(item)}
                      >
                        Mark Returned
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="primary"
                        icon={ArrowRightLeft}
                        onClick={() => openCheckout(item)}
                      >
                        Check Out
                      </Button>
                    )}
                    <button
                      onClick={() => {
                        if (confirm(`Remove "${item.label || item.itemType}" from the closet?`)) {
                          remove(item.id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      title="Delete item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
