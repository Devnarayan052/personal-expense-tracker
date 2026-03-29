import React, { useState, useMemo } from 'react';
import { isToday, isYesterday, format } from 'date-fns';
import { Coffee, ShoppingBag, Car, Zap, FileText, Heart, Shield, Plus, Download, Search, Filter, Pencil, Trash2, MapPin, RefreshCw, Plane, BookOpen } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { cn } from '../utils/cn';

const CATEGORY_ICONS = {
  Food: Coffee, Shopping: ShoppingBag, Transportation: Car, Utilities: Zap,
  Bills: FileText, Health: Heart, Entertainment: Shield, Travel: Plane,
  Education: BookOpen, Other: Plus
};

const CATEGORY_COLORS = {
  Food: 'bg-amber-100 text-amber-700', Shopping: 'bg-pink-100 text-pink-700',
  Transportation: 'bg-blue-100 text-blue-700', Bills: 'bg-violet-100 text-violet-700',
  Health: 'bg-emerald-100 text-emerald-700', Entertainment: 'bg-orange-100 text-orange-700',
  Travel: 'bg-cyan-100 text-cyan-700', Education: 'bg-indigo-100 text-indigo-700',
  Utilities: 'bg-lime-100 text-lime-700', Other: 'bg-slate-100 text-slate-600'
};

const WALLETS = ['All', 'Cash', 'Bank', 'Card', 'UPI'];
const CATEGORIES = ['All', 'Food', 'Transportation', 'Bills', 'Shopping', 'Health', 'Entertainment', 'Travel', 'Education', 'Utilities', 'Other'];

export default function Activity({ expenses, loading, onDelete, onEdit }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [walletFilter, setWalletFilter] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const filtered = useMemo(() => {
    return expenses.filter(e => {
      if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
      if (walletFilter !== 'All' && e.wallet !== walletFilter) return false;
      if (search && !e.description.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [expenses, categoryFilter, walletFilter, search]);

  const grouped = useMemo(() => {
    return filtered.reduce((acc, exp) => {
      const d = new Date(exp.date);
      let group = format(d, 'MMM d, yyyy');
      if (isToday(d)) group = 'Today';
      else if (isYesterday(d)) group = 'Yesterday';
      if (!acc[group]) acc[group] = { exps: [], total: 0 };
      acc[group].exps.push(exp);
      acc[group].total += exp.amount;
      return acc;
    }, {});
  }, [filtered]);

  const totalFiltered = filtered.reduce((s, e) => s + e.amount, 0);

  const handleDelete = async (id) => {
    setDeletingId(id);
    await onDelete(id);
    setDeletingId(null);
  };

  const exportCSV = () => {
    if (!expenses.length) return;
    const headers = "Date,Description,Category,Wallet,Amount,Subscription,Location\n";
    const rows = expenses.map(e =>
      `${format(new Date(e.date), 'yyyy-MM-dd')},"${e.description}",${e.category},${e.wallet},${e.amount},${e.isSubscription},"${e.location?.name || ''}"`
    ).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `EmeraldLedger_${format(new Date(), 'yyyy-MM')}.csv`; a.click();
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18); doc.setTextColor(16, 185, 129);
    doc.text('Expensio — Expense Report', 14, 20);
    doc.setFontSize(10); doc.setTextColor(100);
    doc.text(`Generated: ${format(new Date(), 'PPP')}`, 14, 28);

    const rows = expenses.map(e => [
      format(new Date(e.date), 'dd MMM yy'),
      e.description.substring(0, 30),
      e.category, e.wallet,
      `₹${e.amount.toLocaleString('en-IN')}`,
      e.isSubscription ? 'Yes' : 'No'
    ]);

    autoTable(doc, {
      head: [['Date', 'Description', 'Category', 'Wallet', 'Amount', 'Sub']],
      body: rows, startY: 35,
      headStyles: { fillColor: [16, 185, 129], textColor: 255 },
      alternateRowStyles: { fillColor: [240, 253, 244] },
      styles: { fontSize: 9 }
    });

    const total = expenses.reduce((s, e) => s + e.amount, 0);
    doc.setFontSize(12); doc.setTextColor(16, 185, 129);
    doc.text(`Total: ₹${total.toLocaleString('en-IN')}`, 14, doc.lastAutoTable.finalY + 10);
    doc.save(`EmeraldLedger_${format(new Date(), 'yyyy-MM')}.pdf`);
  };

  if (loading) return (
    <div className="flex flex-col gap-4 pt-2 pb-10">
      {[1,2,3,4].map(i => <div key={i} className="skeleton h-16 w-full" />)}
    </div>
  );

  return (
    <div className="flex flex-col gap-5 pb-10 animate-slide-up">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>Activity</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {filtered.length} transactions · ₹{totalFiltered.toLocaleString('en-IN')} total
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCSV} className="btn-secondary flex items-center gap-1.5 !py-2 !px-3 !text-xs">
            <Download size={13} /> CSV
          </button>
          <button onClick={exportPDF} className="flex items-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 transition-colors">
            <FileText size={13} /> PDF
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search transactions..."
          className="input-field !pl-10 !py-3 !text-sm"
        />
      </div>

      {/* Filter toggle */}
      <button onClick={() => setShowFilters(!showFilters)}
        className="flex items-center gap-2 text-sm font-semibold text-emerald-500 hover:text-emerald-600">
        <Filter size={14} /> {showFilters ? 'Hide' : 'Show'} Filters
        {(categoryFilter !== 'All' || walletFilter !== 'All') && (
          <span className="px-1.5 py-0.5 bg-emerald-500 text-white text-[10px] font-bold rounded-full">Active</span>
        )}
      </button>

      {/* Filter Panel */}
      {showFilters && (
        <div className="card !p-4 flex flex-col gap-4 animate-slide-down">
          <div>
            <p className="section-label">Category</p>
            <div className="flex gap-2 flex-wrap">
              {CATEGORIES.map(c => (
                <button key={c} onClick={() => setCategoryFilter(c)}
                  className={cn('px-3 py-1.5 rounded-xl text-xs font-bold border transition-all',
                    categoryFilter === c ? 'bg-emerald-500 text-white border-emerald-500' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-emerald-300')}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="section-label">Wallet</p>
            <div className="flex gap-2 flex-wrap">
              {WALLETS.map(w => (
                <button key={w} onClick={() => setWalletFilter(w)}
                  className={cn('px-3 py-1.5 rounded-xl text-xs font-bold border transition-all',
                    walletFilter === w ? 'bg-emerald-500 text-white border-emerald-500' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-emerald-300')}>
                  {w}
                </button>
              ))}
            </div>
          </div>
          {(categoryFilter !== 'All' || walletFilter !== 'All') && (
            <button onClick={() => { setCategoryFilter('All'); setWalletFilter('All'); }}
              className="text-xs text-red-500 font-semibold flex items-center gap-1">
              <RefreshCw size={12} /> Clear filters
            </button>
          )}
        </div>
      )}

      {/* Expense Groups */}
      {Object.entries(grouped).map(([dateLabel, { exps, total }]) => (
        <div key={dateLabel}>
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{dateLabel}</h3>
            <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>₹{total.toLocaleString('en-IN')}</span>
          </div>
          <div className="card !p-0 overflow-hidden divide-y" style={{ borderColor: 'var(--border)' }}>
            {exps.map(expense => {
              const IconComp = CATEGORY_ICONS[expense.category] || Plus;
              const colorClass = CATEGORY_COLORS[expense.category] || 'bg-slate-100 text-slate-600';
              return (
                <div key={expense.id} className="p-4 flex items-center gap-3 group hover:bg-[var(--bg-tertiary)] transition-colors">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                    <IconComp size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>{expense.description}</p>
                      {expense.isSubscription && (
                        <span className="badge badge-blue">Sub</span>
                      )}
                      {expense.location?.name && (
                        <span className="flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600">
                          <MapPin size={10} />{expense.location.name.substring(0, 12)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs mt-0.5 flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                      <span>{format(new Date(expense.date), 'hh:mm a')}</span>
                      <span>·</span>
                      <span>{expense.category}</span>
                      <span>·</span>
                      <span>{expense.wallet}</span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="text-sm font-black" style={{ color: 'var(--text-primary)' }}>
                      -₹{expense.amount.toLocaleString('en-IN')}
                    </span>
                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => onEdit(expense)}
                        className="p-1.5 rounded-lg bg-blue-50 text-blue-500 hover:bg-blue-100 transition-colors">
                        <Pencil size={12} />
                      </button>
                      <button onClick={() => handleDelete(expense.id)}
                        disabled={deletingId === expense.id}
                        className="p-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors disabled:opacity-50">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {Object.keys(grouped).length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center">
            <Search size={28} className="text-slate-300" />
          </div>
          <div className="text-center">
            <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>No transactions found</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Try adjusting your filters</p>
          </div>
        </div>
      )}
    </div>
  );
}
