import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Award, Check, Flame, Plus, Search, Trash2, UserCheck } from 'lucide-react';
import { ProLockGate } from '../../components/ProLockGate';
import { useAuth } from '../../context/AuthContext';
import { isProRestaurant } from '../../lib/plan';
import { ApiError } from '../../services/api';
import {
  engagementService,
  type CustomerRecord,
  type LoyaltyConfigRecord,
  type RedemptionRecord,
  type RewardMilestoneRecord,
} from '../../services/engagementService';

export function CustomersPage() {
  const { restaurant } = useAuth();
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [customerDirectoryLocked, setCustomerDirectoryLocked] = useState(
    !isProRestaurant(restaurant)
  );
  const [totalTrackedCustomers, setTotalTrackedCustomers] = useState(0);
  const [config, setConfig] = useState<LoyaltyConfigRecord>({
    isEnabled: true,
    pointsPerVisit: 10,
    pointsPerHundred: 5,
    minQualifyingSpend: 100,
    streakBonusPoints: 20,
  });
  const [milestones, setMilestones] = useState<RewardMilestoneRecord[]>([]);
  const [redemptions, setRedemptions] = useState<RedemptionRecord[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
  const [search, setSearch] = useState('');
  const [onlyReturning, setOnlyReturning] = useState(false);

  const [verifyIdentifier, setVerifyIdentifier] = useState('');
  const [verifySpend, setVerifySpend] = useState('0');
  const [verifyNote, setVerifyNote] = useState('');

  const [newMilestone, setNewMilestone] = useState({
    title: '',
    pointsRequired: '100',
    rewardValue: '',
  });

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await engagementService.getCustomersAndLoyalty();
      setCustomers(res.customers);
      setCustomerDirectoryLocked(Boolean(res.customerDirectoryLocked));
      setTotalTrackedCustomers(res.totalTrackedCustomers ?? res.customers.length);
      setConfig(res.config);
      setMilestones(res.milestones);
      setRedemptions(res.redemptions);
      if (selectedCustomer) {
        const refreshed = res.customers.find((c) => c.id === selectedCustomer.id) || null;
        setSelectedCustomer(refreshed);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (onlyReturning && c.totalVisits < 2) return false;
      if (!q) return true;
      return (
        c.guestCode.toLowerCase().includes(q) ||
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.mobile && c.mobile.includes(q))
      );
    });
  }, [customers, search, onlyReturning]);

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await engagementService.updateLoyaltyConfig(config);
      setConfig(res.config);
      setFeedback(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save loyalty settings.');
    }
  };

  const handleVerifyVisit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await engagementService.verifyManualVisit({
        customerIdentifier: verifyIdentifier,
        spendAmount: Number(verifySpend) || 0,
        note: verifyNote || null,
      });
      setVerifyIdentifier('');
      setVerifySpend('0');
      setVerifyNote('');
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification failed.');
    }
  };

  const handleCreateMilestone = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await engagementService.createMilestone({
        title: newMilestone.title,
        pointsRequired: Number(newMilestone.pointsRequired) || 100,
        rewardValue: newMilestone.rewardValue,
      });
      setNewMilestone({ title: '', pointsRequired: '100', rewardValue: '' });
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create milestone.');
    }
  };

  const handleDeleteMilestone = async (id: string) => {
    setError('');
    try {
      const res = await engagementService.deleteMilestone(id);
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed.');
    }
  };

  const handleRedeemConfirm = async (id: string) => {
    setError('');
    try {
      const res = await engagementService.markRedemptionRedeemed(id);
      setFeedback(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update redemption.');
    }
  };

  if (loading) {
    return (
      <p className="text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
        Loading Customer Management &amp; Loyalty...
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
          Customer Management &amp; Loyalty
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Track restaurant-specific guests, verify manual visits, configure loyalty points &amp;
          streaks, and manage reward milestones.
        </p>
      </div>

      {feedback && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(112, 123, 109, 0.16)',
            border: '1px solid var(--dinovo-powder-blue)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {feedback}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(191, 137, 127, 0.22)',
            border: '1px solid rgba(191, 137, 127, 0.55)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {error}
        </div>
      )}

      {/* Verify Guest Visit / Manual Purchase (Mode A + Walk-in Support) */}
      <form
        onSubmit={handleVerifyVisit}
        className="rounded-xl bg-[#FBF8EC] p-5 space-y-3"
        style={{ border: '1px solid var(--dinovo-border)' }}
      >
        <div className="flex items-center gap-2">
          <UserCheck className="h-4 w-4" style={{ color: 'var(--dinovo-navy)' }} />
          <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Verify Guest Visit / Manual Bill (For Manual Ordering &amp; Walk-ins)
          </h2>
        </div>
        <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Ask the guest to open Loyalty Points &amp; Streaks on their phone and share their Guest
          Code (e.g. G-4821A1) or registered mobile number. Repeated scans never auto-award points.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={verifyIdentifier}
            onChange={(e) => setVerifyIdentifier(e.target.value)}
            placeholder="Guest Code or Mobile"
            className="rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
          <input
            type="number"
            min={0}
            step="0.01"
            value={verifySpend}
            onChange={(e) => setVerifySpend(e.target.value)}
            placeholder="Bill Amount (₹)"
            className="rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
          <input
            type="text"
            value={verifyNote}
            onChange={(e) => setVerifyNote(e.target.value)}
            placeholder="Note (optional)"
            className="rounded-xl px-3 py-2 text-sm"
            style={{ border: '1px solid var(--dinovo-border-strong)' }}
          />
          <button
            type="submit"
            className="rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
          >
            Verify Visit &amp; Award Points
          </button>
        </div>
      </form>

      {/* Customer Directory + Detail */}
      {customerDirectoryLocked ? (
        <ProLockGate
          title="Unlock Full Customer Directory & Visit Profiles"
          description={
            totalTrackedCustomers > 0
              ? `${totalTrackedCustomers} guest profile(s) are already recorded via loyalty and QR ordering. Upgrade to Dinovo Pro to search full customer records, spend totals, visit streaks, and transaction ledgers.`
              : 'Loyalty rules, visit verification, reward milestones, and coupon redemptions are included on Free. Upgrade to Dinovo Pro to access the searchable Customer Directory and guest spend profiles.'
          }
          features={[
            'Search guests by code, name, or mobile number',
            'Filter returning diners with 2+ visits',
            'View per-guest spend totals & recent order history',
            'Full loyalty point transaction audit log per diner',
          ]}
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className="lg:col-span-7 rounded-xl bg-[#FBF8EC] p-5 space-y-4"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              Customers ({customers.length})
            </h2>
            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={onlyReturning}
                onChange={(e) => setOnlyReturning(e.target.checked)}
              />
              Frequently returning (2+ visits)
            </label>
          </div>

          <div className="relative">
            <Search
              className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--dinovo-slate-blue)' }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by guest code, name, or mobile..."
              className="w-full rounded-xl pl-9 pr-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--dinovo-surface)' }}
            />
          </div>

          {filteredCustomers.length === 0 ? (
            <p className="text-xs py-4" style={{ color: 'var(--dinovo-slate-blue)' }}>
              No customer records match your filter yet.
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--dinovo-border)' }}>
              {filteredCustomers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCustomer(c)}
                  className="w-full py-3 px-2 text-left flex items-center justify-between gap-3 hover:bg-[#F7F2E0] cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      {c.name || 'Guest'} · <span className="font-mono text-xs">{c.guestCode}</span>
                    </p>
                    <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      {c.mobile || 'No mobile linked'} · {c.totalVisits} visit(s) · ₹
                      {c.totalSpend.toFixed(0)} spent
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      {c.loyaltyPoints} pts
                    </p>
                    <p className="text-[11px] inline-flex items-center gap-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      <Flame className="h-3 w-3" />
                      {c.currentStreak}d streak
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected Customer Profile */}
        <div
          className="lg:col-span-5 rounded-xl bg-[#FBF8EC] p-5 space-y-4"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Customer Profile &amp; Activity
          </h2>

          {!selectedCustomer ? (
            <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              Select a customer from the list to view their visits, orders, points, and history.
            </p>
          ) : (
            <div className="space-y-4">
              <div
                className="rounded-xl p-3.5"
                style={{ backgroundColor: 'var(--dinovo-surface)' }}
              >
                <p className="font-bold text-sm" style={{ color: 'var(--dinovo-navy)' }}>
                  {selectedCustomer.name || 'Guest Diner'} ({selectedCustomer.guestCode})
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  Points: <strong>{selectedCustomer.loyaltyPoints}</strong> · Visits:{' '}
                  <strong>{selectedCustomer.totalVisits}</strong> · Streak:{' '}
                  <strong>{selectedCustomer.currentStreak}</strong> (Best:{' '}
                  {selectedCustomer.longestStreak})
                </p>
              </div>

              <div>
                <p className="text-xs font-bold mb-1.5" style={{ color: 'var(--dinovo-navy)' }}>
                  Recent Loyalty Transactions
                </p>
                {selectedCustomer.loyaltyTx.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    No transactions yet.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {selectedCustomer.loyaltyTx.map((tx) => (
                      <li key={tx.id} className="flex justify-between gap-2">
                        <span style={{ color: 'var(--dinovo-slate-blue)' }}>{tx.description}</span>
                        <strong style={{ color: 'var(--dinovo-navy)' }}>
                          {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}
                        </strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="text-xs font-bold mb-1.5" style={{ color: 'var(--dinovo-navy)' }}>
                  Digital Order History
                </p>
                {selectedCustomer.orders.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    No digital orders recorded for this guest.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {selectedCustomer.orders.map((o) => (
                      <li key={o.id} className="flex justify-between">
                        <span>
                          {o.orderRef} ({o.status})
                        </span>
                        <strong>₹{o.totalAmount.toFixed(2)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Loyalty Rules & Reward Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleSaveConfig}
          className="rounded-xl bg-[#FBF8EC] p-5 space-y-4"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--dinovo-navy)' }}>
              <Award className="h-4 w-4" />
              Loyalty Program Settings
            </h2>
            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={config.isEnabled}
                onChange={(e) => setConfig({ ...config, isEnabled: e.target.checked })}
              />
              Enabled
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Points per Visit</label>
              <input
                type="number"
                min={0}
                value={config.pointsPerVisit}
                onChange={(e) =>
                  setConfig({ ...config, pointsPerVisit: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Points per ₹100 Spent</label>
              <input
                type="number"
                min={0}
                value={config.pointsPerHundred}
                onChange={(e) =>
                  setConfig({ ...config, pointsPerHundred: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Min Qualifying Spend (₹)</label>
              <input
                type="number"
                min={0}
                value={config.minQualifyingSpend}
                onChange={(e) =>
                  setConfig({ ...config, minQualifyingSpend: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Streak Bonus Points</label>
              <input
                type="number"
                min={0}
                value={config.streakBonusPoints}
                onChange={(e) =>
                  setConfig({ ...config, streakBonusPoints: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
          >
            Save Loyalty Rules
          </button>
        </form>

        <div
          className="rounded-xl bg-[#FBF8EC] p-5 space-y-4"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Reward Milestones &amp; Redemptions
          </h2>

          <form onSubmit={handleCreateMilestone} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={newMilestone.title}
              onChange={(e) => setNewMilestone({ ...newMilestone, title: e.target.value })}
              placeholder="Title (e.g. Free Chai)"
              className="rounded-xl px-3 py-2 text-xs"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
            <input
              type="number"
              min={1}
              required
              value={newMilestone.pointsRequired}
              onChange={(e) =>
                setNewMilestone({ ...newMilestone, pointsRequired: e.target.value })
              }
              placeholder="Points"
              className="rounded-xl px-3 py-2 text-xs"
              style={{ border: '1px solid var(--dinovo-border-strong)' }}
            />
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={newMilestone.rewardValue}
                onChange={(e) => setNewMilestone({ ...newMilestone, rewardValue: e.target.value })}
                placeholder="Reward (e.g. 1 Cup)"
                className="flex-1 rounded-xl px-3 py-2 text-xs min-w-0"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
              <button
                type="submit"
                className="rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer shrink-0"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
                aria-label="Add milestone"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
                style={{ backgroundColor: 'var(--dinovo-surface)' }}
              >
                <div>
                  <p className="font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    {m.title} · {m.pointsRequired} pts
                  </p>
                  <p style={{ color: 'var(--dinovo-slate-blue)' }}>{m.rewardValue}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteMilestone(m.id)}
                  className="p-1.5 rounded-lg cursor-pointer"
                  aria-label="Delete milestone"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {redemptions.length > 0 && (
            <div className="pt-2 space-y-2" style={{ borderTop: '1px solid var(--dinovo-border)' }}>
              <p className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Reward Redemptions
              </p>
              {redemptions.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
                  style={{ backgroundColor: 'var(--dinovo-surface)' }}
                >
                  <div>
                    <p className="font-semibold">
                      {r.redemptionCode} · {r.milestone.title} ({r.customer.guestCode})
                    </p>
                    <p style={{ color: 'var(--dinovo-slate-blue)' }}>Status: {r.status}</p>
                  </div>
                  {r.status === 'ISSUED' && (
                    <button
                      type="button"
                      onClick={() => void handleRedeemConfirm(r.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
                    >
                      <Check className="h-3 w-3" />
                      Mark Redeemed
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
