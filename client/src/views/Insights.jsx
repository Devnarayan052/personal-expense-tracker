import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { TrendingUp, TrendingDown, Minus, AlertTriangle, Sparkles, Lightbulb, RefreshCw, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '../utils/cn';

const CATEGORY_COLORS = {
  Food: '#f59e0b', Transportation: '#3b82f6', Bills: '#8b5cf6',
  Shopping: '#ec4899', Health: '#10b981', Entertainment: '#f97316',
  Travel: '#06b6d4', Education: '#6366f1', Utilities: '#84cc16', Other: '#94a3b8'
};

export default function Insights({ insights, expenses, loading, setView }) {
  const currentMonthExpenses = useMemo(() => {
    const start = new Date(); start.setDate(1); start.setHours(0,0,0,0);
    return expenses.filter(e => new Date(e.date) >= start);
  }, [expenses]);

  if (loading) return (
    <div className="flex flex-col gap-4 pt-2 pb-10">
      {[1,2,3].map(i => <div key={i} className="skeleton h-32 w-full" />)}
    </div>
  );

  if (!insights) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <Sparkles size={40} className="text-slate-200" />
      <p className="text-base font-bold" style={{ color: 'var(--text-muted)' }}>No insights yet</p>
      <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>Add some expenses to unlock AI insights</p>
    </div>
  );

  const { trends = [], forecast, savingTips = [], recurringPatterns = [], categoryBreakdown = [], anomalies = [] } = insights;

  return (
    <div className="flex flex-col gap-5 pb-10 animate-slide-up">
      <div className="flex items-center gap-2">
        <h2 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>AI Insights</h2>
        <div className="badge badge-emerald flex items-center gap-1"><Sparkles size={10} /> Smart</div>
      </div>

      {/* Anomaly Alerts */}
      {anomalies.length > 0 && (
        <div className="flex flex-col gap-3">
          {anomalies.map((a, i) => (
            <div key={i} className="flex gap-3 p-4 rounded-2xl border" style={{ background: '#fff1f2', borderColor: '#fecdd3' }}>
              <div className="w-9 h-9 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <AlertTriangle size={18} className="text-red-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-red-800">Anomaly Detected</p>
                <p className="text-xs text-red-600 mt-1 leading-relaxed">{a.message}</p>
                <div className="flex gap-3 mt-2 text-xs font-bold">
                  <span className="text-red-700">Spent: ₹{a.amount?.toFixed(0)}</span>
                  <span className="text-slate-500">Avg: ₹{a.average?.toFixed(0)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Forecast Card */}
      {forecast && (
        <div className="card" style={{ background: 'linear-gradient(135deg, #7c3aed15, #6366f115)' }}>
          <div className="flex gap-3 items-start">
            <div className="w-10 h-10 rounded-2xl bg-violet-100 flex items-center justify-center flex-shrink-0">
              <TrendingUp size={20} className="text-violet-600" />
            </div>
            <div>
              <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Spending Forecast</h3>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Currently spending <span className="font-bold text-violet-600">₹{forecast.dailyRate.toLocaleString('en-IN')}/day</span>.
                Projected month-end total: <span className="font-bold text-violet-600">₹{forecast.projectedTotal.toLocaleString('en-IN')}</span>.
                {forecast.remainingDays} days remaining.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Month-over-Month Trends */}
      {trends.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-sm mb-4" style={{ color: 'var(--text-primary)' }}>Month-over-Month Trends</h3>
          <div className="flex flex-col gap-3">
            {trends.slice(0, 6).map(t => {
              const up = t.changePercent !== null && t.changePercent > 0;
              const down = t.changePercent !== null && t.changePercent < 0;
              const Icon = up ? TrendingUp : down ? TrendingDown : Minus;
              return (
                <div key={t.category} className="flex items-center justify-between py-2 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: CATEGORY_COLORS[t.category] || '#94a3b8' }} />
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{t.category}</span>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>₹{t.currentMonth?.toLocaleString('en-IN')}</p>
                      <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>this month</p>
                    </div>
                    {t.changePercent !== null && (
                      <div className={cn('flex items-center gap-0.5 text-xs font-bold px-2 py-1 rounded-lg',
                        up ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600')}>
                        <Icon size={12} />
                        {Math.abs(t.changePercent).toFixed(0)}%
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Category Breakdown Donut */}
      {categoryBreakdown.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-sm mb-4" style={{ color: 'var(--text-primary)' }}>All-Time Category Breakdown</h3>
          <div className="flex items-center gap-4">
            <div style={{ width: 120, height: 120, flexShrink: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="total" paddingAngle={3}>
                    {categoryBreakdown.map(entry => (
                      <Cell key={entry.category} fill={CATEGORY_COLORS[entry.category] || '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={v => [`₹${v.toLocaleString('en-IN')}`, '']}
                    contentStyle={{ borderRadius: '12px', border: 'none', background: 'var(--bg-secondary)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 flex flex-col gap-1.5">
              {categoryBreakdown.slice(0, 5).map(c => {
                const totalAll = categoryBreakdown.reduce((s, x) => s + x.total, 0);
                const pct = ((c.total / totalAll) * 100).toFixed(0);
                return (
                  <div key={c.category} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: CATEGORY_COLORS[c.category] || '#94a3b8' }} />
                    <span className="text-xs flex-1" style={{ color: 'var(--text-secondary)' }}>{c.category}</span>
                    <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Saving Tips */}
      {savingTips.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Lightbulb size={16} className="text-amber-500" /> Smart Saving Tips
          </h3>
          <div className="flex flex-col gap-3">
            {savingTips.map((tip, i) => (
              <div key={i} className="flex gap-3 p-3 rounded-xl" style={{ background: 'var(--bg-tertiary)' }}>
                <span className="text-base">{tip.charAt(0)}</span>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{tip.slice(2)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recurring Patterns */}
      {recurringPatterns.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <RefreshCw size={15} className="text-blue-500" /> Recurring Patterns
          </h3>
          <div className="flex flex-col gap-2">
            {recurringPatterns.slice(0, 5).map((p, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                <div>
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{p.description}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{p.category} · {p.count}x logged</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>₹{p.avgAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>avg/occurrence</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No data state */}
      {!anomalies.length && !trends.length && !savingTips.length && (
        <div className="flex flex-col items-center py-12 gap-3 text-center">
          <Sparkles size={36} className="text-emerald-300" />
          <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>Keep logging expenses!</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>You need a few weeks of data for meaningful AI insights.</p>
        </div>
      )}
    </div>
  );
}
