import React, { useMemo } from 'react';
import { AreaChart, Area, PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ArrowUpRight, ArrowDownRight, Target, AlertTriangle, Flame, TrendingUp, Plus, Sparkles } from 'lucide-react';
import { format, subDays, startOfDay } from 'date-fns';

const CATEGORY_COLORS = {
  Food: '#f59e0b', Transportation: '#3b82f6', Bills: '#8b5cf6',
  Shopping: '#ec4899', Health: '#10b981', Entertainment: '#f97316',
  Travel: '#06b6d4', Education: '#6366f1', Utilities: '#84cc16', Other: '#94a3b8'
};

export default function Dashboard({ expenses, budget, insights, user, goals, loading, setView }) {
  const currentMonthExpenses = useMemo(() => {
    const start = new Date(); start.setDate(1); start.setHours(0,0,0,0);
    return expenses.filter(e => new Date(e.date) >= start);
  }, [expenses]);

  const totalThisMonth = currentMonthExpenses.reduce((s, e) => s + e.amount, 0);

  const chartData = useMemo(() => {
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i);
      return { name: format(d, 'EEE'), dateStr: format(startOfDay(d), 'yyyy-MM-dd'), val: 0 };
    });
    expenses.forEach(e => {
      const ds = format(startOfDay(new Date(e.date)), 'yyyy-MM-dd');
      const day = last7.find(d => d.dateStr === ds);
      if (day) day.val += e.amount;
    });
    return last7;
  }, [expenses]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    currentMonthExpenses.forEach(e => { map[e.category] = (map[e.category] || 0) + e.amount; });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5);
  }, [currentMonthExpenses]);

  const todaySpend = useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    return expenses.filter(e => format(new Date(e.date), 'yyyy-MM-dd') === todayStr).reduce((s, e) => s + e.amount, 0);
  }, [expenses]);

  const budgetPercent = budget ? Math.min((totalThisMonth / budget.totalLimit) * 100, 100) : 0;
  const budgetColor = budgetPercent > 90 ? '#ef4444' : budgetPercent > 70 ? '#f59e0b' : '#10b981';

  const topTrend = insights?.trends?.find(t => t.changePercent && t.changePercent > 0);
  const activeGoals = (goals || []).filter(g => !g.isCompleted).slice(0, 2);

  if (loading) return (
    <div className="flex flex-col gap-5 pt-2 pb-10 animate-pulse">
      <div className="skeleton h-36 w-full" />
      <div className="skeleton h-48 w-full" />
      <div className="skeleton h-24 w-full" />
    </div>
  );

  return (
    <div className="flex flex-col gap-5 pb-10 animate-slide-up">

      {/* Hero Balance Card */}
      <div className="emerald-card">
        <div className="relative z-10">
          <p className="text-emerald-100 text-xs font-bold uppercase tracking-widest mb-1">This Month's Spend</p>
          <div className="text-5xl font-black tracking-tight mb-3">
            ₹{totalThisMonth.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
          </div>
          <div className="flex items-center gap-4">
            {topTrend ? (
              <div className="flex items-center gap-1 text-emerald-100 text-sm font-semibold">
                {topTrend.changePercent > 0
                  ? <ArrowUpRight size={16} className="text-rose-300" />
                  : <ArrowDownRight size={16} className="text-emerald-300" />}
                <span>{Math.abs(topTrend.changePercent).toFixed(0)}% on {topTrend.category}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-emerald-100 text-sm font-semibold">
                <TrendingUp size={16} /> Stable spending
              </div>
            )}
            {user?.currentStreakDays > 0 && (
              <div className="flex items-center gap-1 bg-white/15 px-2 py-1 rounded-lg">
                <Flame size={14} className="text-orange-300" fill="currentColor" />
                <span className="text-white text-xs font-bold">{user.currentStreakDays}d</span>
              </div>
            )}
          </div>

          {budget && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-emerald-100 mb-1.5">
                <span>Budget used</span>
                <span>{budgetPercent.toFixed(0)}% of ₹{budget.totalLimit.toLocaleString('en-IN')}</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-1.5 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-1000"
                  style={{ width: `${budgetPercent}%`, background: budgetPercent > 90 ? '#fca5a5' : 'white' }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="stat-card">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Today</span>
          <span className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>₹{todaySpend.toLocaleString('en-IN')}</span>
          {user?.dailyLimit > 0 && (
            <span className="text-[10px] font-semibold" style={{ color: todaySpend > user.dailyLimit ? '#ef4444' : '#10b981' }}>
              {todaySpend > user.dailyLimit ? '⚠️ Over limit' : `₹${(user.dailyLimit - todaySpend).toLocaleString()} left`}
            </span>
          )}
        </div>
        <div className="stat-card">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Txns</span>
          <span className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>{currentMonthExpenses.length}</span>
          <span className="text-[10px] font-semibold text-emerald-500">This month</span>
        </div>
        <div className="stat-card">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Avg/day</span>
          <span className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>
            ₹{new Date().getDate() > 0 ? Math.round(totalThisMonth / new Date().getDate()).toLocaleString('en-IN') : 0}
          </span>
          <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>daily rate</span>
        </div>
      </div>

      {/* Anomaly Alert */}
      {insights?.hasAnomalies && (
        <button onClick={() => setView('insights')}
          className="w-full text-left p-4 rounded-2xl flex gap-3 items-start border transition-all hover:-translate-y-0.5 active:scale-[0.99]"
          style={{ background: '#fff1f2', borderColor: '#fecdd3' }}>
          <div className="p-2 rounded-xl bg-red-100 text-red-600 flex-shrink-0"><AlertTriangle size={18} /></div>
          <div>
            <p className="text-sm font-bold text-red-800">🚨 Spending Anomaly Detected</p>
            <p className="text-xs text-red-600 mt-0.5 leading-relaxed">
              {insights.anomalies?.[0]?.message || 'Unusual spending behavior detected.'}
            </p>
          </div>
        </button>
      )}

      {/* 7-Day Spending Chart */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Weekly Overview</h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Last 7 days spending</p>
          </div>
          <button onClick={() => setView('activity')}
            className="text-xs font-bold text-emerald-500 hover:text-emerald-600">View all →</button>
        </div>
        <div className="h-28">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Tooltip
                formatter={(v) => [`₹${v.toLocaleString('en-IN')}`, 'Spent']}
                contentStyle={{ borderRadius: '12px', border: 'none', background: 'var(--bg-secondary)', color: 'var(--text-primary)', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}
              />
              <Area type="monotone" dataKey="val" stroke="#10b981" strokeWidth={2.5} fill="url(#grad)" dot={{ fill: '#10b981', r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Donut */}
      {categoryBreakdown.length > 0 && (
        <div className="card">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Spending by Category</h3>
            <button onClick={() => setView('insights')} className="text-xs font-bold text-emerald-500">Full breakdown →</button>
          </div>
          <div className="flex items-center gap-6">
            <div style={{ width: 110, height: 110, flexShrink: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="value" paddingAngle={2}>
                    {categoryBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`₹${v.toLocaleString('en-IN')}`, '']} contentStyle={{ borderRadius: '10px', border: 'none', background: 'var(--bg-secondary)', fontSize: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 flex flex-col gap-3">
              {categoryBreakdown.slice(0, 4).map(cat => (
                <div key={cat.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: CATEGORY_COLORS[cat.name] || '#94a3b8' }} />
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>{cat.name}</span>
                  </div>
                  <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>₹{cat.value.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Active Goals */}
      {activeGoals.length > 0 && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-sm flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <Target size={16} className="text-emerald-500" /> Savings Goals
            </h3>
            <button onClick={() => setView('goals')} className="text-xs font-bold text-emerald-500">Manage →</button>
          </div>
          <div className="flex flex-col gap-3">
            {activeGoals.map(g => {
              const pct = Math.min((g.currentAmount / g.targetAmount) * 100, 100);
              return (
                <div key={g.id}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{g.name}</span>
                    <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                      ₹{g.currentAmount.toLocaleString('en-IN')} / ₹{g.targetAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: g.color || '#10b981' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}


    </div>
  );
}
