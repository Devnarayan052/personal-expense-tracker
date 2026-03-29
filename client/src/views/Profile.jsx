import React, { useState } from 'react';
import { Moon, Sun, Trophy, Flame, Star, Lock, Download, Settings, ChevronRight, Shield, Bell, Target } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../utils/cn';

const ALL_BADGE_DEFS = [
  { id: 'first_step', name: 'First Step', desc: 'Log your first expense', emoji: '👶', xp: 50 },
  { id: 'streak_3', name: '3-Day Streak', desc: '3 consecutive days of logging', emoji: '🔥', xp: 100 },
  { id: 'streak_7', name: 'Weekly Warrior', desc: '7-day logging streak', emoji: '⚡', xp: 250 },
  { id: 'streak_30', name: 'Month Master', desc: '30-day streak', emoji: '👑', xp: 1000 },
  { id: 'frugal_5', name: 'Frugal Five', desc: '5 expenses under ₹100', emoji: '🌱', xp: 150 },
  { id: 'budget_boss', name: 'Budget Boss', desc: 'Stay under budget', emoji: '🏆', xp: 500 },
];

export default function Profile({ user, darkMode, onToggleDarkMode, onUpdateUser, expenses, goals, loading }) {
  const [editingLimits, setEditingLimits] = useState(false);
  const [dailyLimit, setDailyLimit] = useState('');
  const [weeklyLimit, setWeeklyLimit] = useState('');

  const earnedBadges = new Set(user?.badges || []);
  const xp = user?.xpPoints || 0;
  const level = user?.level || 1;
  const xpToNext = 500;
  const xpInLevel = xp % xpToNext;
  const xpProgress = (xpInLevel / xpToNext) * 100;

  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
  const totalTransactions = expenses.length;
  const activeGoals = (goals || []).filter(g => !g.isCompleted).length;

  const handleSaveLimits = () => {
    onUpdateUser({
      dailyLimit: Number(dailyLimit) || user?.dailyLimit || 0,
      weeklyLimit: Number(weeklyLimit) || user?.weeklyLimit || 0
    });
    setEditingLimits(false);
  };

  return (
    <div className="flex flex-col gap-5 pb-10 animate-slide-up">
      {/* Profile Hero */}
      <div className="card text-center py-6">
        <div className="w-20 h-20 mx-auto mb-4 rounded-3xl flex items-center justify-center shadow-xl shadow-emerald-500/30" style={{ background: 'var(--accent-gradient)' }}>
          <span className="text-4xl">{earnedBadges.size > 0 ? '😎' : '👋'}</span>
        </div>
        <h2 className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>Financial Architect</h2>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Member since {format(new Date(), 'MMMM yyyy')}</p>

        {/* XP Bar */}
        <div className="mt-4 mx-4">
          <div className="flex justify-between text-xs font-bold mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <span>Level {level}</span>
            <span>{xp.toLocaleString()} XP</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${xpProgress}%`, background: 'linear-gradient(90deg, #10b981, #06b6d4)' }} />
          </div>
          <p className="text-[10px] mt-1 text-right" style={{ color: 'var(--text-muted)' }}>{xpToNext - xpInLevel} XP to Level {level + 1}</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mt-5">
          {[
            { label: 'Transactions', value: totalTransactions, icon: '💳' },
            { label: 'Total Spent', value: `₹${(totalSpent / 1000).toFixed(1)}K`, icon: '💰' },
            { label: 'Active Goals', value: activeGoals, icon: '🎯' },
          ].map(stat => (
            <div key={stat.label} className="rounded-2xl py-3 px-2" style={{ background: 'var(--bg-tertiary)' }}>
              <p className="text-xl mb-0.5">{stat.icon}</p>
              <p className="text-base font-black" style={{ color: 'var(--text-primary)' }}>{stat.value}</p>
              <p className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Streak Card */}
      {user?.currentStreakDays > 0 && (
        <div className="card flex items-center gap-4 animate-bounce-in" style={{ background: 'linear-gradient(135deg, #fff7ed, #fef3c7)' }}>
          <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center animate-float flex-shrink-0">
            <Flame size={28} className="text-orange-500" fill="currentColor" />
          </div>
          <div>
            <p className="text-2xl font-black text-orange-700">{user.currentStreakDays} Day Streak</p>
            <p className="text-xs text-orange-600 font-semibold">Keep logging to protect your streak! 🎯</p>
          </div>
        </div>
      )}

      {/* Badge Gallery */}
      <div className="card">
        <h3 className="font-bold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <Trophy size={16} className="text-amber-500" /> Badge Collection
          <span className="badge badge-amber">{earnedBadges.size}/{ALL_BADGE_DEFS.length}</span>
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {ALL_BADGE_DEFS.map(badge => {
            const earned = earnedBadges.has(badge.id);
            return (
              <div key={badge.id}
                className={cn('flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all',
                  earned ? 'border-amber-200 bg-amber-50' : 'border-[var(--border)] opacity-50')}>
                <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center text-2xl',
                  earned ? 'bg-amber-100 animate-bounce-in' : 'bg-[var(--bg-tertiary)] grayscale')}>
                  {earned ? badge.emoji : <Lock size={18} className="text-slate-400" />}
                </div>
                <div className="text-center">
                  <p className="text-[11px] font-bold" style={{ color: earned ? '#92400e' : 'var(--text-muted)' }}>{badge.name}</p>
                  <p className="text-[9px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{badge.desc}</p>
                  {earned && (
                    <p className="text-[9px] font-bold text-amber-600 mt-1">+{badge.xp} XP</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Settings */}
      <div className="card">
        <h3 className="font-bold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <Settings size={16} /> App Settings
        </h3>

        {/* Dark Mode Toggle */}
        <div className="flex items-center justify-between py-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-3">
            {darkMode ? <Moon size={18} className="text-indigo-500" /> : <Sun size={18} className="text-amber-500" />}
            <div>
              <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Dark Mode</p>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{darkMode ? 'Currently on' : 'Currently off'}</p>
            </div>
          </div>
          <button onClick={onToggleDarkMode}
            className={cn('w-12 h-6 rounded-full transition-all duration-300 relative', darkMode ? 'bg-indigo-500' : 'bg-slate-200')}>
            <div className={cn('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-300', darkMode ? 'left-6' : 'left-0.5')} />
          </button>
        </div>

        {/* Spending Limits */}
        <div className="py-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <Bell size={18} className="text-red-500" />
              <div>
                <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Spending Limits</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Daily & Weekly alerts</p>
              </div>
            </div>
            <button onClick={() => {
              setEditingLimits(!editingLimits);
              setDailyLimit(String(user?.dailyLimit || ''));
              setWeeklyLimit(String(user?.weeklyLimit || ''));
            }} className="text-xs text-emerald-500 font-bold">
              {editingLimits ? 'Cancel' : 'Edit'}
            </button>
          </div>
          {editingLimits ? (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="section-label">Daily (₹)</p>
                  <input type="number" value={dailyLimit} onChange={e => setDailyLimit(e.target.value)} className="input-field !py-2 !text-sm" placeholder="e.g. 1000" />
                </div>
                <div>
                  <p className="section-label">Weekly (₹)</p>
                  <input type="number" value={weeklyLimit} onChange={e => setWeeklyLimit(e.target.value)} className="input-field !py-2 !text-sm" placeholder="e.g. 5000" />
                </div>
              </div>
              <button onClick={handleSaveLimits} className="btn-primary !py-2.5 text-sm">Save Limits</button>
            </div>
          ) : (
            <div className="flex gap-3">
              <div className="flex-1 p-2.5 rounded-xl" style={{ background: 'var(--bg-tertiary)' }}>
                <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Daily</p>
                <p className="text-sm font-black mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {user?.dailyLimit > 0 ? `₹${user.dailyLimit.toLocaleString('en-IN')}` : 'Not set'}
                </p>
              </div>
              <div className="flex-1 p-2.5 rounded-xl" style={{ background: 'var(--bg-tertiary)' }}>
                <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Weekly</p>
                <p className="text-sm font-black mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {user?.weeklyLimit > 0 ? `₹${user.weeklyLimit.toLocaleString('en-IN')}` : 'Not set'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Quick Nav Settings Links */}
        {[
          { label: 'Subscription Manager', icon: Shield, view: 'subscriptions', color: 'text-violet-500' },
          { label: 'Monthly Story Report', icon: Star, view: 'story', color: 'text-pink-500' },
          { label: 'Expense Splits', icon: Target, view: 'splits', color: 'text-blue-500' },
        ].map(link => {
          const Icon = link.icon;
          return (
            <div key={link.label} className="flex items-center justify-between py-3 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-3">
                <Icon size={18} className={link.color} />
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{link.label}</p>
              </div>
              <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
            </div>
          );
        })}
      </div>

      {/* Version */}
      <p className="text-center text-xs pb-4" style={{ color: 'var(--text-muted)' }}>
        Expensio v2.0 · Built with 💚
      </p>
    </div>
  );
}
