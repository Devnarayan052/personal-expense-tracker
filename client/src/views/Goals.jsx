import React, { useState } from 'react';
import { Target, Plus, Trash2, Check, Edit3, X, Trophy, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../utils/cn';

const GOAL_COLORS = [
  '#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#ef4444', '#06b6d4', '#f97316'
];

const GOAL_ICONS = ['🎯', '🏠', '🚗', '✈️', '💍', '📱', '💻', '🎓', '💰', '🏖️'];

function CircleProgress({ percent, color, size = 80 }) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (percent / 100) * circ;
  return (
    <svg width={size} height={size} className="ring-progress" style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg-tertiary)" strokeWidth={8} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={8}
        strokeDasharray={`${circ}`} strokeDashoffset={offset}
        strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)' }} />
    </svg>
  );
}

export default function Goals({ goals, onAdd, onUpdate, onDelete, loading }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('');
  const [deadline, setDeadline] = useState('');
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [icon, setIcon] = useState(GOAL_ICONS[0]);
  const [addingTo, setAddingTo] = useState(null);
  const [addAmount, setAddAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name || !target || submitting) return;
    setSubmitting(true);
    await onAdd({ name, targetAmount: Number(target), currentAmount: Number(current) || 0, deadline: deadline || null, color, icon });
    setShowForm(false); setName(''); setTarget(''); setCurrent(''); setDeadline(''); setSubmitting(false);
  };

  const handleAddFunds = async (goal) => {
    if (!addAmount) return;
    await onUpdate(goal.id, { currentAmount: Math.min(goal.currentAmount + Number(addAmount), goal.targetAmount) });
    setAddingTo(null); setAddAmount('');
  };

  const totalGoalValue = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);

  if (loading) return <div className="skeleton h-64 w-full mt-4" />;

  return (
    <div className="flex flex-col gap-5 pb-10 animate-slide-up">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>Goals</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            ₹{totalSaved.toLocaleString('en-IN')} saved of ₹{totalGoalValue.toLocaleString('en-IN')} target
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/30 transition-all hover:bg-emerald-600 active:scale-95">
          {showForm ? <X size={20} /> : <Plus size={20} />}
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="card flex flex-col gap-5 animate-slide-down">
          <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>New Savings Goal</h3>

          <div className="flex gap-2 flex-wrap">
            {GOAL_ICONS.map(ic => (
              <button key={ic} type="button" onClick={() => setIcon(ic)}
                className={cn('w-10 h-10 text-xl rounded-xl transition-all', icon === ic ? 'bg-emerald-100 scale-110 shadow' : 'bg-[var(--bg-tertiary)] hover:bg-[var(--border)]')}>
                {ic}
              </button>
            ))}
          </div>

          <input value={name} onChange={e => setName(e.target.value)} className="input-field" placeholder="Goal name (e.g. Emergency Fund)" required />
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="section-label">Target (₹)</p>
              <input type="number" value={target} onChange={e => setTarget(e.target.value)} className="input-field" placeholder="50,000" required />
            </div>
            <div>
              <p className="section-label">Already saved (₹)</p>
              <input type="number" value={current} onChange={e => setCurrent(e.target.value)} className="input-field" placeholder="0" />
            </div>
          </div>

          <div>
            <p className="section-label">Deadline (optional)</p>
            <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className="input-field" />
          </div>

          <div>
            <p className="section-label">Color</p>
            <div className="flex gap-2 flex-wrap">
              {GOAL_COLORS.map(c => (
                <button key={c} type="button" onClick={() => setColor(c)}
                  className={cn('w-8 h-8 rounded-full border-2 transition-all', color === c ? 'border-white scale-125 shadow-lg' : 'border-transparent')}
                  style={{ background: c }} />
              ))}
            </div>
          </div>

          <button type="submit" disabled={submitting || !name || !target} className="btn-primary">
            {submitting ? 'Creating...' : '🎯 Create Goal'}
          </button>
        </form>
      )}

      {/* Goals List */}
      {goals.length === 0 && !showForm && (
        <div className="flex flex-col items-center py-16 gap-4 text-center">
          <div className="w-16 h-16 rounded-3xl bg-emerald-50 flex items-center justify-center text-3xl">🎯</div>
          <div>
            <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>No savings goals yet</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Set a target and start saving!</p>
          </div>
          <button onClick={() => setShowForm(true)} className="btn-primary !w-auto !px-6">Create First Goal</button>
        </div>
      )}

      {goals.map(goal => {
        const pct = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
        const daysLeft = goal.deadline ? Math.max(0, Math.ceil((new Date(goal.deadline) - new Date()) / 86400000)) : null;
        const dailyNeeded = goal.deadline && daysLeft > 0 ? ((goal.targetAmount - goal.currentAmount) / daysLeft).toFixed(0) : null;
        
        return (
          <div key={goal.id} className={cn('card transition-all hover:-translate-y-0.5', goal.isCompleted && 'opacity-90')}>
            <div className="flex items-start gap-4">
              <div className="relative flex-shrink-0">
                <CircleProgress percent={pct} color={goal.color} size={80} />
                <div className="absolute inset-0 flex items-center justify-center flex-col" style={{ transform: 'rotate(90deg) scale(-1,1)' }}>
                  <span className="text-xl" style={{ transform: 'rotate(180deg)' }}>{goal.icon}</span>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-black text-base truncate" style={{ color: 'var(--text-primary)' }}>{goal.name}</h3>
                  {goal.isCompleted && <Trophy size={16} className="text-amber-500 flex-shrink-0" />}
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl font-black" style={{ color: goal.color }}>
                    {pct.toFixed(0)}%
                  </span>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>₹{goal.currentAmount.toLocaleString('en-IN')}</span>
                    {' '}of ₹{goal.targetAmount.toLocaleString('en-IN')}
                  </div>
                </div>
                {daysLeft !== null && (
                  <p className="text-[11px] font-semibold" style={{ color: daysLeft < 30 ? '#ef4444' : 'var(--text-muted)' }}>
                    ⏰ {daysLeft} days left · ₹{dailyNeeded}/day needed
                  </p>
                )}
              </div>
              <button onClick={() => onDelete(goal.id)}
                className="p-2 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors flex-shrink-0">
                <Trash2 size={15} />
              </button>
            </div>

            {!goal.isCompleted && (
              <div className="mt-4">
                {addingTo === goal.id ? (
                  <div className="flex gap-2 animate-slide-down">
                    <input type="number" value={addAmount} onChange={e => setAddAmount(e.target.value)} autoFocus
                      className="input-field !py-2 flex-1" placeholder="Amount to add (₹)" />
                    <button onClick={() => handleAddFunds(goal)}
                      className="px-4 py-2 bg-emerald-500 text-white rounded-xl font-bold text-sm hover:bg-emerald-600 transition-colors">Add</button>
                    <button onClick={() => setAddingTo(null)} className="px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>✕</button>
                  </div>
                ) : (
                  <button onClick={() => setAddingTo(goal.id)}
                    className="w-full py-2.5 rounded-2xl text-sm font-bold border-2 border-dashed transition-all hover:border-solid"
                    style={{ borderColor: goal.color, color: goal.color }}>
                    + Add Funds
                  </button>
                )}
              </div>
            )}

            {goal.isCompleted && (
              <div className="mt-3 p-3 rounded-xl text-center text-sm font-bold text-amber-700 bg-amber-50">
                🎉 Goal Achieved! Congratulations!
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
