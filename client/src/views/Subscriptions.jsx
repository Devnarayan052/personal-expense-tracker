import React, { useMemo } from 'react';
import { RefreshCw, AlertCircle, BookOpen } from 'lucide-react';
import { format } from 'date-fns';

const SUB_CATEGORIES = ['Bills', 'Entertainment', 'Education', 'Utilities'];

export default function Subscriptions({ expenses, loading }) {
  const subscriptions = useMemo(() => {
    // Explicit subscriptions
    const explicit = expenses.filter(e => e.isSubscription);
    // Detect by recurring description patterns
    const implicit = [];
    const descMap = {};
    expenses.forEach(e => {
      const key = e.description.toLowerCase().trim();
      if (!descMap[key]) descMap[key] = [];
      descMap[key].push(e);
    });
    Object.entries(descMap).forEach(([key, exps]) => {
      if (exps.length >= 2 && !exps[0].isSubscription && SUB_CATEGORIES.includes(exps[0].category)) {
        const amounts = exps.map(e => e.amount);
        const avg = amounts.reduce((s, a) => s + a, 0) / amounts.length;
        const variance = amounts.reduce((s, a) => s + (a - avg) ** 2, 0) / amounts.length;
        if (variance / avg < 5) implicit.push(exps[0]);
      }
    });
    // Merge unique by description
    const all = [...explicit];
    implicit.forEach(e => { if (!all.find(a => a.description.toLowerCase() === e.description.toLowerCase())) all.push(e); });
    return all;
  }, [expenses]);

  const totalMonthly = subscriptions.reduce((s, e) => s + e.amount, 0);
  const totalYearly = totalMonthly * 12;

  const byCategory = useMemo(() => {
    const map = {};
    subscriptions.forEach(s => {
      if (!map[s.category]) map[s.category] = [];
      map[s.category].push(s);
    });
    return map;
  }, [subscriptions]);

  if (loading) return <div className="skeleton h-64 w-full mt-4" />;

  return (
    <div className="flex flex-col gap-5 pb-10 animate-slide-up">
      <div>
        <h2 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>Subscriptions</h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Recurring payments manager</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="emerald-card !p-4">
          <p className="text-emerald-100 text-[10px] font-bold uppercase tracking-wider mb-1">Monthly Cost</p>
          <p className="text-2xl font-black">₹{totalMonthly.toLocaleString('en-IN')}</p>
          <p className="text-emerald-100 text-xs mt-1">{subscriptions.length} active</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Yearly Projection</p>
          <p className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>₹{totalYearly.toLocaleString('en-IN')}</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>if unchanged</p>
        </div>
      </div>

      {/* Alert if high */}
      {totalMonthly > 2000 && (
        <div className="flex gap-3 p-4 rounded-2xl border" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
          <AlertCircle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 font-semibold leading-relaxed">
            Your subscriptions cost ₹{totalMonthly.toLocaleString('en-IN')}/month. That's ₹{(totalMonthly / 30).toFixed(0)}/day going to recurring charges. Consider reviewing unused services.
          </p>
        </div>
      )}

      {/* Subscriptions by Category */}
      {Object.entries(byCategory).map(([cat, subs]) => (
        <div key={cat}>
          <p className="section-label">{cat}</p>
          <div className="card !p-0 overflow-hidden divide-y" style={{ borderColor: 'var(--border)' }}>
            {subs.map(sub => (
              <div key={sub.id} className="flex items-center gap-3 p-4 hover:bg-[var(--bg-tertiary)] transition-colors">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-100 to-blue-100 flex items-center justify-center flex-shrink-0">
                  <RefreshCw size={16} className="text-violet-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{sub.description}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {sub.wallet} · Last: {format(new Date(sub.date), 'dd MMM')}
                    {sub.isSubscription && <span className="ml-2 badge badge-blue">Marked</span>}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black" style={{ color: 'var(--text-primary)' }}>₹{sub.amount.toLocaleString('en-IN')}</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>/month</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {subscriptions.length === 0 && (
        <div className="flex flex-col items-center py-16 gap-4 text-center">
          <div className="w-16 h-16 rounded-3xl bg-violet-50 flex items-center justify-center">
            <BookOpen size={28} className="text-violet-400" />
          </div>
          <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>No subscriptions detected</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Mark expenses as "Recurring" when adding them and they'll appear here</p>
        </div>
      )}
    </div>
  );
}
