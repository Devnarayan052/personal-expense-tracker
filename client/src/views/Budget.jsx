import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip, ReferenceLine } from 'recharts';
import { Edit3, Check, Plus, X, TrendingUp, AlertTriangle, Wind } from 'lucide-react';
import { format, subDays, startOfDay } from 'date-fns';
import { cn } from '../utils/cn';

const CATEGORIES = ['Food', 'Transportation', 'Bills', 'Shopping', 'Health', 'Entertainment', 'Travel', 'Education', 'Utilities', 'Other'];

const CAT_COLORS = {
  Food: '#f59e0b', Transportation: '#3b82f6', Bills: '#8b5cf6',
  Shopping: '#ec4899', Health: '#10b981', Entertainment: '#f97316',
  Travel: '#06b6d4', Education: '#6366f1', Utilities: '#84cc16', Other: '#94a3b8'
};

export default function Budget({ expenses, budget, insights, onSaveBudget, loading }) {
  const [editingLimit, setEditingLimit] = useState(false);
  const [newLimit, setNewLimit] = useState('');
  const [editingCatId, setEditingCatId] = useState(null);
  const [catLimitInput, setCatLimitInput] = useState('');

  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

  const currentMonthExpenses = useMemo(() => {
    const start = new Date(); start.setDate(1); start.setHours(0,0,0,0);
    return expenses.filter(e => new Date(e.date) >= start);
  }, [expenses]);

  const totalSpent = currentMonthExpenses.reduce((s, e) => s + e.amount, 0);
  const totalLimit = budget?.totalLimit || 30000;
  const remaining = totalLimit - totalSpent;
  const pct = Math.min((totalSpent / totalLimit) * 100, 100);
  const barColor = pct > 90 ? '#ef4444' : pct > 70 ? '#f59e0b' : '#10b981';

  // Real velocity data from last 7 days
  const velocityData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i);
      const ds = format(startOfDay(d), 'yyyy-MM-dd');
      const val = expenses.filter(e => format(startOfDay(new Date(e.date)), 'yyyy-MM-dd') === ds).reduce((s, e) => s + e.amount, 0);
      return { day: format(d, 'EEE'), spend: val };
    });
  }, [expenses]);

  const avgDay = velocityData.reduce((s, d) => s + d.spend, 0) / 7;

  // Category breakdown vs limits
  const categoryData = useMemo(() => {
    return CATEGORIES.map(cat => {
      const spent = currentMonthExpenses.filter(e => e.category === cat).reduce((s, e) => s + e.amount, 0);
      const limitObj = budget?.categoryLimits?.find(l => l.category === cat);
      return { category: cat, spent, limit: limitObj?.limit || 0, color: CAT_COLORS[cat] };
    }).filter(c => c.spent > 0 || c.limit > 0);
  }, [currentMonthExpenses, budget]);

  const handleSaveLimit = () => {
    if (!newLimit || isNaN(Number(newLimit))) return;
    onSaveBudget({ totalLimit: Number(newLimit), categoryLimits: budget?.categoryLimits || [] });
    setEditingLimit(false);
    setNewLimit('');
  };

  const handleSaveCatLimit = (cat) => {
    const existing = budget?.categoryLimits || [];
    const updated = existing.filter(l => l.category !== cat);
    if (catLimitInput && !isNaN(Number(catLimitInput))) {
      updated.push({ category: cat, limit: Number(catLimitInput) });
    }
    onSaveBudget({ totalLimit: budget?.totalLimit || 30000, categoryLimits: updated });
    setEditingCatId(null);
    setCatLimitInput('');
  };

  if (loading) return <div className="skeleton h-64 w-full mt-4" />;

  return (
    <div className="flex flex-col gap-5 pb-10 animate-slide-up">
      <h2 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>Budget</h2>

      {/* Master Budget Card */}
      <div className="emerald-card">
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-emerald-100 text-xs font-bold uppercase tracking-wider mb-1">Monthly Budget</p>
              {editingLimit ? (
                <div className="flex items-center gap-2">
                  <span className="text-white text-2xl font-black">₹</span>
                  <input autoFocus type="number" value={newLimit} onChange={e => setNewLimit(e.target.value)}
                    className="bg-white/20 text-white text-2xl font-black w-36 rounded-xl px-2 py-1 focus:outline-none placeholder:text-white/50"
                    placeholder={totalLimit} />
                  <button onClick={handleSaveLimit} className="p-2 bg-white/20 rounded-xl text-white hover:bg-white/30"><Check size={18} /></button>
                  <button onClick={() => setEditingLimit(false)} className="p-2 bg-white/10 rounded-xl text-white/70 hover:bg-white/20"><X size={18} /></button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="text-4xl font-black text-white">₹{totalLimit.toLocaleString('en-IN')}</span>
                  <button onClick={() => { setEditingLimit(true); setNewLimit(String(totalLimit)); }}
                    className="p-2 bg-white/15 rounded-xl text-white/70 hover:bg-white/25"><Edit3 size={16} /></button>
                </div>
              )}
            </div>
            <div className="text-right">
              <p className="text-emerald-100 text-[10px] font-bold uppercase">Remaining</p>
              <p className="text-2xl font-black text-white">{remaining >= 0 ? '+' : ''}₹{Math.abs(remaining).toLocaleString('en-IN')}</p>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-emerald-100 mb-2">
            <span>Spent ₹{totalSpent.toLocaleString('en-IN')}</span>
            <span className={cn('font-bold px-2 py-0.5 rounded-lg text-xs', pct > 90 ? 'bg-red-500/30' : pct > 70 ? 'bg-amber-500/30' : 'bg-white/15')}>
              {pct.toFixed(0)}% used
            </span>
          </div>
          <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${pct}%`, background: pct > 90 ? '#fca5a5' : 'white' }} />
          </div>

          {pct > 80 && (
            <div className="mt-4 flex items-center gap-2 bg-white/10 rounded-xl p-3">
              <AlertTriangle size={16} className="text-amber-300" />
              <p className="text-xs text-white font-semibold">
                {pct > 100 ? '🚨 Over budget! Need to cut back.' : `⚠️ ${(100 - pct).toFixed(0)}% budget left for the month.`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Forecast from insights */}
      {insights?.forecast && (
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-100 flex items-center justify-center flex-shrink-0">
            <TrendingUp size={22} className="text-violet-600" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Predicted Month-End</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              At ₹{insights.forecast.dailyRate.toLocaleString('en-IN')}/day, you'll reach
              <span className={cn('font-bold mx-1', insights.forecast.projectedTotal > totalLimit ? 'text-red-500' : 'text-emerald-500')}>
                ₹{insights.forecast.projectedTotal.toLocaleString('en-IN')}
              </span>
              by month-end.
            </p>
          </div>
          {insights.forecast.projectedTotal > totalLimit && (
            <span className="text-xs font-bold text-red-500">⚠️ Over</span>
          )}
        </div>
      )}

      {/* Velocity chart */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Daily Spending Velocity</h3>
          <div className="flex items-center gap-1 text-emerald-500 text-xs font-semibold">
            <Wind size={12} /> avg ₹{Math.round(avgDay).toLocaleString('en-IN')}/day
          </div>
        </div>
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={velocityData}>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 10, fontWeight: 'bold' }} dy={8} />
              <Tooltip formatter={v => [`₹${v.toLocaleString('en-IN')}`, 'Spent']}
                contentStyle={{ borderRadius: '12px', border: 'none', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }} />
              <ReferenceLine y={avgDay} stroke="#10b981" strokeDasharray="4 4" strokeWidth={1.5} />
              <Bar dataKey="spend" radius={[6, 6, 6, 6]} barSize={22}
                fill="#10b981" opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Limits */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Category Budgets</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Tap to set limit</p>
        </div>
        <div className="flex flex-col gap-4">
          {categoryData.map(item => {
            const catPct = item.limit > 0 ? Math.min((item.spent / item.limit) * 100, 100) : 0;
            const isOverCat = item.limit > 0 && item.spent > item.limit;
            return (
              <div key={item.category}>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{item.category}</span>
                    {isOverCat && <span className="badge badge-rose">Over!</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    {editingCatId === item.category ? (
                      <div className="flex items-center gap-1">
                        <input autoFocus type="number" value={catLimitInput} onChange={e => setCatLimitInput(e.target.value)}
                          className="w-20 text-xs font-bold px-2 py-1 rounded-lg border" style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                          placeholder="Limit" />
                        <button onClick={() => handleSaveCatLimit(item.category)} className="p-1 rounded-lg bg-emerald-100 text-emerald-600"><Check size={13} /></button>
                        <button onClick={() => setEditingCatId(null)} className="p-1 rounded-lg bg-slate-100"><X size={13} /></button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                          ₹{item.spent.toLocaleString('en-IN')}{item.limit > 0 ? ` / ₹${item.limit.toLocaleString('en-IN')}` : ''}
                        </span>
                        <button onClick={() => { setEditingCatId(item.category); setCatLimitInput(String(item.limit || '')); }}
                          className="p-1 rounded-lg hover:bg-[var(--bg-tertiary)]" style={{ color: 'var(--text-muted)' }}>
                          <Edit3 size={12} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {item.limit > 0 && (
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${catPct}%`, background: isOverCat ? '#ef4444' : catPct > 70 ? '#f59e0b' : item.color }} />
                  </div>
                )}
              </div>
            );
          })}
          {categoryData.length === 0 && (
            <p className="text-center text-sm py-4" style={{ color: 'var(--text-muted)' }}>Start tracking expenses to see category breakdown</p>
          )}
        </div>
      </div>
    </div>
  );
}
