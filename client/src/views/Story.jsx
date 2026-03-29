import React, { useRef } from 'react';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { Download, Flame, Trophy, Star, Calendar, TrendingUp } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const MONTH_NAME = format(new Date(), 'MMMM yyyy');

export default function Story({ expenses, budget, insights, user, goals, loading }) {
  const storyRef = useRef(null);

  const currentMonthExpenses = expenses.filter(e => {
    const start = new Date(); start.setDate(1); start.setHours(0,0,0,0);
    return new Date(e.date) >= start;
  });

  const totalSpent = currentMonthExpenses.reduce((s, e) => s + e.amount, 0);
  const avgPerDay = new Date().getDate() > 0 ? (totalSpent / new Date().getDate()) : 0;
  const topExpense = [...currentMonthExpenses].sort((a, b) => b.amount - a.amount)[0];

  // Category breakdown for chart
  const catMap = {};
  currentMonthExpenses.forEach(e => { catMap[e.category] = (catMap[e.category] || 0) + e.amount; });
  const catData = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value }));

  // Savings rate vs budget
  const savingsRate = budget?.totalLimit > 0 ? Math.max(0, ((budget.totalLimit - totalSpent) / budget.totalLimit) * 100) : null;

  const funFacts = [
    `You logged ${currentMonthExpenses.length} transactions this month 📝`,
    topExpense ? `Your biggest splurge: "${topExpense.description}" at ₹${topExpense.amount.toLocaleString('en-IN')} 💸` : null,
    user?.currentStreakDays > 0 ? `You're on a ${user.currentStreakDays}-day logging streak 🔥 Keep it up!` : null,
    savingsRate !== null ? `You've saved ${savingsRate.toFixed(0)}% of your budget this month 💚` : null,
    goals?.length > 0 ? `You're working towards ${goals.length} savings goal${goals.length > 1 ? 's' : ''} 🎯` : null,
    insights?.recurringPatterns?.length > 0 ? `${insights.recurringPatterns.length} recurring expense pattern${insights.recurringPatterns.length > 1 ? 's' : ''} detected 🔁` : null,
  ].filter(Boolean);

  const handleExportPDF = async () => {
    if (!storyRef.current) return;
    try {
      const canvas = await html2canvas(storyRef.current, { scale: 2, backgroundColor: '#f8fafc', useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`EmeraldLedger_Story_${format(new Date(), 'yyyy-MM')}.pdf`);
    } catch (err) {
      console.error('PDF export error:', err);
    }
  };

  if (loading) return <div className="skeleton h-80 w-full mt-4" />;

  return (
    <div className="flex flex-col gap-5 pb-10 animate-slide-up">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>Monthly Story</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Your {MONTH_NAME} in numbers</p>
        </div>
        <button onClick={handleExportPDF}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-500 text-white text-sm font-bold shadow-lg shadow-red-500/30 hover:bg-red-600 active:scale-95 transition-all">
          <Download size={15} /> PDF
        </button>
      </div>

      {/* Story Content (captured for PDF) */}
      <div ref={storyRef} className="flex flex-col gap-4 p-1">

        {/* Hero Story Card */}
        <div className="emerald-card">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <Calendar size={18} className="text-emerald-100" />
              <h3 className="text-lg font-black text-white">{MONTH_NAME} Recap</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-emerald-100 text-[10px] font-bold uppercase tracking-wider">Total Spent</p>
                <p className="text-3xl font-black text-white">₹{totalSpent.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <p className="text-emerald-100 text-[10px] font-bold uppercase tracking-wider">Avg / Day</p>
                <p className="text-3xl font-black text-white">₹{Math.round(avgPerDay).toLocaleString('en-IN')}</p>
              </div>
              <div>
                <p className="text-emerald-100 text-[10px] font-bold uppercase tracking-wider">Transactions</p>
                <p className="text-3xl font-black text-white">{currentMonthExpenses.length}</p>
              </div>
              <div>
                <p className="text-emerald-100 text-[10px] font-bold uppercase tracking-wider">Budget Left</p>
                <p className="text-3xl font-black text-white">
                  {budget ? `${Math.max(0, ((budget.totalLimit - totalSpent) / budget.totalLimit * 100)).toFixed(0)}%` : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Top Spending Chart */}
        {catData.length > 0 && (
          <div className="card">
            <h3 className="font-bold text-sm mb-4" style={{ color: 'var(--text-primary)' }}>Top Spending Categories</h3>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catData} layout="vertical">
                  <XAxis type="number" hide />
                  <Tooltip formatter={v => [`₹${v.toLocaleString('en-IN')}`, '']} contentStyle={{ borderRadius: '12px', border: 'none', background: 'var(--bg-secondary)' }} />
                  <Bar dataKey="value" fill="url(#storyGrad)" radius={[0, 8, 8, 0]} barSize={16}>
                    <defs>
                      <linearGradient id="storyGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#059669" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                    </defs>
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Achievements */}
        {user?.badges?.length > 0 && (
          <div className="card">
            <h3 className="font-bold text-sm mb-3 flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <Trophy size={16} className="text-amber-500" /> Badges Earned
            </h3>
            <div className="flex gap-2 flex-wrap">
              {user.badges.map(b => (
                <div key={b} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 rounded-xl border border-amber-100">
                  <Star size={12} className="text-amber-500" fill="currentColor" />
                  <span className="text-xs font-bold text-amber-700">{b.replace(/_/g, ' ')}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1 progress-track">
                <div className="progress-fill bg-amber-400" style={{ width: `${Math.min((user.xpPoints || 0) % 500 / 5, 100)}%` }} />
              </div>
              <span className="text-xs font-bold text-amber-600">Lv.{user.level || 1} · {user.xpPoints || 0} XP</span>
            </div>
          </div>
        )}

        {/* Streak */}
        {user?.currentStreakDays > 0 && (
          <div className="card flex items-center gap-4" style={{ background: 'linear-gradient(135deg, #fff7ed, #fef3c7)' }}>
            <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Flame size={28} className="text-orange-500" fill="currentColor" />
            </div>
            <div>
              <p className="text-2xl font-black text-orange-700">{user.currentStreakDays} Day Streak</p>
              <p className="text-xs text-orange-600 font-semibold">Keep logging daily to keep your streak alive!</p>
            </div>
          </div>
        )}

        {/* Fun Facts / Highlights */}
        <div className="card">
          <h3 className="font-bold text-sm mb-4 flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
            <TrendingUp size={16} className="text-emerald-500" /> Highlights &amp; Fun Facts
          </h3>
          <div className="flex flex-col gap-3">
            {funFacts.map((fact, i) => (
              <div key={i} className="flex gap-3 p-3 rounded-xl" style={{ background: 'var(--bg-tertiary)' }}>
                <span className="text-base">{fact.slice(fact.length - 2)}</span>
                <p className="text-xs font-semibold leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {fact.slice(0, fact.length - 2).trim()}
                </p>
              </div>
            ))}
            {funFacts.length === 0 && (
              <p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>Add more expenses to generate your story!</p>
            )}
          </div>
        </div>

        {/* Goals progress */}
        {goals && goals.length > 0 && (
          <div className="card">
            <h3 className="font-bold text-sm mb-4" style={{ color: 'var(--text-primary)' }}>Goals Progress</h3>
            <div className="flex flex-col gap-3">
              {goals.slice(0, 3).map(g => {
                const pct = Math.min((g.currentAmount / g.targetAmount) * 100, 100);
                return (
                  <div key={g.id}>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{g.icon} {g.name}</span>
                      <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>{pct.toFixed(0)}%</span>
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
    </div>
  );
}
