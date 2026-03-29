import React, { useState, useRef } from 'react';
import { Plus, Trash2, Check, Users, Scissors, X, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../utils/cn';

export default function Splits({ splits, onAdd, onUpdate, onDelete, loading }) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [paidBy, setPaidBy] = useState('You');
  const [participants, setParticipants] = useState([{ name: '', share: '' }]);
  const [submitting, setSubmitting] = useState(false);

  const addParticipant = () => setParticipants(p => [...p, { name: '', share: '' }]);
  const removeParticipant = (i) => setParticipants(p => p.filter((_, idx) => idx !== i));
  const updateParticipant = (i, field, value) => {
    setParticipants(p => p.map((pt, idx) => idx === i ? { ...pt, [field]: value } : pt));
  };

  const splitEvenly = () => {
    const each = totalAmount ? (Number(totalAmount) / participants.length).toFixed(2) : '';
    setParticipants(p => p.map(pt => ({ ...pt, share: each })));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !totalAmount || submitting) return;
    const validParticipants = participants.filter(p => p.name && p.share);
    if (!validParticipants.length) return;
    setSubmitting(true);
    await onAdd({ title, totalAmount: Number(totalAmount), paidBy, participants: validParticipants.map(p => ({ ...p, share: Number(p.share), settled: false })) });
    setShowForm(false); setTitle(''); setTotalAmount(''); setPaidBy('You'); setParticipants([{ name: '', share: '' }]);
    setSubmitting(false);
  };

  const handleSettle = async (split, participantIdx) => {
    const updated = split.participants.map((p, i) => i === participantIdx ? { ...p, settled: true } : p);
    await onUpdate(split.id, { ...split, participants: updated });
  };

  const totalOwed = splits.reduce((sum, s) => {
    return sum + s.participants.filter(p => !p.settled).reduce((a, p) => a + p.share, 0);
  }, 0);

  if (loading) return <div className="skeleton h-64 w-full mt-4" />;

  return (
    <div className="flex flex-col gap-5 pb-10 animate-slide-up">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>Splits</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {totalOwed > 0 ? `₹${totalOwed.toLocaleString('en-IN')} pending from others` : 'All settled up! 🎉'}
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="w-10 h-10 bg-violet-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-violet-500/30 transition-all hover:bg-violet-600 active:scale-95">
          {showForm ? <X size={20} /> : <Plus size={20} />}
        </button>
      </div>

      {/* Summary */}
      {totalOwed > 0 && (
        <div className="card" style={{ background: 'linear-gradient(135deg, #7c3aed15, #ec489915)' }}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-violet-100 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Users size={22} className="text-violet-600" />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Pending Collections</p>
              <p className="text-2xl font-black text-violet-600">₹{totalOwed.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>
      )}

      {/* Add Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card flex flex-col gap-5 animate-slide-down">
          <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>New Split</h3>

          <div>
            <p className="section-label">What was the expense?</p>
            <input value={title} onChange={e => setTitle(e.target.value)} className="input-field" placeholder="e.g. Dinner at Barbeque Nation" required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="section-label">Total Amount (₹)</p>
              <input type="number" value={totalAmount} onChange={e => setTotalAmount(e.target.value)} className="input-field" placeholder="2000" required />
            </div>
            <div>
              <p className="section-label">Paid by</p>
              <input value={paidBy} onChange={e => setPaidBy(e.target.value)} className="input-field" placeholder="You" />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <p className="section-label !mb-0">Participants</p>
              <button type="button" onClick={splitEvenly} className="text-xs text-emerald-500 font-bold">Split Evenly</button>
            </div>
            <div className="flex flex-col gap-2">
              {participants.map((p, i) => (
                <div key={i} className="flex gap-2">
                  <input value={p.name} onChange={e => updateParticipant(i, 'name', e.target.value)} className="input-field flex-1 !py-2 !text-sm" placeholder="Name" />
                  <input type="number" value={p.share} onChange={e => updateParticipant(i, 'share', e.target.value)} className="input-field w-28 !py-2 !text-sm" placeholder="₹ Share" />
                  {participants.length > 1 && (
                    <button type="button" onClick={() => removeParticipant(i)} className="p-2 rounded-xl text-red-400 hover:text-red-500 hover:bg-red-50">
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={addParticipant}
              className="mt-3 w-full py-2.5 rounded-xl border-2 border-dashed text-sm font-bold text-violet-500 border-violet-300 hover:bg-violet-50 transition-colors">
              + Add person
            </button>
          </div>

          <button type="submit" disabled={submitting || !title || !totalAmount} className="btn-primary" style={{ background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)' }}>
            {submitting ? 'Creating...' : '✂️ Create Split'}
          </button>
        </form>
      )}

      {/* Splits List */}
      {splits.map(split => {
        const pending = split.participants.filter(p => !p.settled);
        const settled = split.participants.filter(p => p.settled);
        const pendingTotal = pending.reduce((s, p) => s + p.share, 0);
        const allSettled = pending.length === 0;
        return (
          <div key={split.id} className="card">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>{split.title}</h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Paid by {split.paidBy} · {format(new Date(split.date || split.createdAt), 'dd MMM yyyy')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <p className="text-sm font-black" style={{ color: 'var(--text-primary)' }}>₹{split.totalAmount.toLocaleString('en-IN')}</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>total</p>
                </div>
                <button onClick={() => onDelete(split.id)} className="p-2 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {allSettled ? (
              <div className="p-3 rounded-xl bg-emerald-50 text-center text-sm font-bold text-emerald-700">
                ✅ All settled up!
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Pending — ₹{pendingTotal.toLocaleString('en-IN')}</p>
                {pending.map((p, i) => {
                  const realIdx = split.participants.findIndex(sp => sp.name === p.name && !sp.settled);
                  return (
                    <div key={i} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--bg-tertiary)' }}>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-violet-100 rounded-full flex items-center justify-center text-xs font-bold text-violet-700">
                          {p.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{p.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-violet-600">₹{Number(p.share).toLocaleString('en-IN')}</span>
                        <button onClick={() => handleSettle(split, realIdx)}
                          className="p-1.5 bg-emerald-100 text-emerald-600 rounded-lg hover:bg-emerald-200 transition-colors">
                          <Check size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {settled.length > 0 && (
                  <p className="text-xs font-semibold text-emerald-600 mt-2">✅ {settled.map(p => p.name).join(', ')} settled</p>
                )}
              </div>
            )}
          </div>
        );
      })}

      {splits.length === 0 && !showForm && (
        <div className="flex flex-col items-center py-16 gap-4 text-center">
          <div className="w-16 h-16 rounded-3xl bg-violet-50 flex items-center justify-center">
            <Scissors size={28} className="text-violet-400" />
          </div>
          <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>No splits yet</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Split expenses with friends and track who owes you</p>
          <button onClick={() => setShowForm(true)} className="btn-primary !w-auto !px-6" style={{ background: 'linear-gradient(135deg, #7c3aed, #8b5cf6)' }}>Create First Split</button>
        </div>
      )}
    </div>
  );
}
