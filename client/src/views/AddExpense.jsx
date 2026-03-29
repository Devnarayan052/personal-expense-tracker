import React, { useState, useEffect } from 'react';
import { Coffee, ShoppingBag, Car, Zap, FileText, Heart, Shield, Plus, Mic, MicOff, MapPin, Camera, X, ChevronDown, Repeat, Plane, BookOpen } from 'lucide-react';
import { cn } from '../utils/cn';

const CATEGORIES = [
  { name: 'Food', icon: Coffee, keywords: ['food', 'coffee', 'groceries', 'dinner', 'lunch', 'restaurant', 'pizza', 'burger', 'chai', 'snack'] },
  { name: 'Transportation', icon: Car, keywords: ['uber', 'ola', 'auto', 'cab', 'bus', 'metro', 'flight', 'taxi', 'petrol', 'fuel', 'train'] },
  { name: 'Bills', icon: FileText, keywords: ['bill', 'rent', 'internet', 'wifi', 'electricity', 'water', 'gas', 'mobile', 'recharge'] },
  { name: 'Shopping', icon: ShoppingBag, keywords: ['amazon', 'flipkart', 'clothes', 'shoes', 'gift', 'shopping', 'market', 'mall'] },
  { name: 'Health', icon: Heart, keywords: ['doctor', 'pharmacy', 'medicine', 'gym', 'workout', 'hospital', 'clinic', 'health'] },
  { name: 'Entertainment', icon: Shield, keywords: ['movie', 'game', 'netflix', 'spotify', 'prime', 'party', 'ticket', 'concert'] },
  { name: 'Travel', icon: Plane, keywords: ['hotel', 'trip', 'travel', 'holiday', 'vacation', 'airbnb', 'stay', 'tour'] },
  { name: 'Education', icon: BookOpen, keywords: ['course', 'book', 'school', 'college', 'tuition', 'exam', 'study', 'udemy'] },
  { name: 'Utilities', icon: Zap, keywords: ['electricity', 'water', 'gas', 'broadband', 'dth', 'utility'] },
  { name: 'Other', icon: Plus, keywords: [] },
];

const WALLETS = ['Cash', 'Bank', 'Card', 'UPI'];

export default function AddExpense({ onAdd, onEdit, editingExpense, onCancel }) {
  const isEditing = !!editingExpense;
  
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Food');
  const [wallet, setWallet] = useState('Card');
  const [isSubscription, setIsSubscription] = useState(false);
  const [notes, setNotes] = useState('');
  const [listening, setListening] = useState(false);
  const [captureLocation, setCaptureLocation] = useState(false);
  const [location, setLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Pre-fill when editing
  useEffect(() => {
    if (editingExpense) {
      setAmount(String(editingExpense.amount));
      setDescription(editingExpense.description);
      setCategory(editingExpense.category || 'Food');
      setWallet(editingExpense.wallet || 'Card');
      setIsSubscription(editingExpense.isSubscription || false);
      setNotes(editingExpense.notes || '');
      setDate(new Date(editingExpense.date).toISOString().split('T')[0]);
      if (editingExpense.location?.name) setLocation(editingExpense.location);
    }
  }, [editingExpense]);

  // Auto-categorize from description
  useEffect(() => {
    if (!isEditing && description) {
      const lower = description.toLowerCase();
      const match = CATEGORIES.find(c => c.keywords.some(kw => lower.includes(kw)));
      if (match) setCategory(match.name);
    }
  }, [description, isEditing]);

  const handleLocationToggle = async () => {
    if (captureLocation) { setCaptureLocation(false); setLocation(null); return; }
    setCaptureLocation(true);
    setLocationLoading(true);
    try {
      const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000 }));
      const { latitude, longitude } = pos.coords;
      // Reverse geocode using open-meteo / browser simple approach
      const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
      const data = await resp.json();
      const name = data.address?.suburb || data.address?.neighbourhood || data.address?.city || 'Your Location';
      setLocation({ name, lat: latitude, lng: longitude });
    } catch {
      setLocation({ name: 'Location captured', lat: 0, lng: 0 });
    } finally {
      setLocationLoading(false);
    }
  };

  const handleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Voice not supported in this browser'); return; }
    const r = new SR(); r.lang = 'en-IN'; r.continuous = false; r.interimResults = false;
    r.onstart = () => setListening(true);
    r.onresult = (event) => {
      const t = event.results[0][0].transcript.toLowerCase();
      const nums = t.match(/\d+(\.\d{1,2})?/g);
      if (nums?.length) setAmount(nums[0]);
      const clean = t.replace(/spent|rupees?|rs\.?|₹|dollar|dollars?|bucks?|on|for/gi, '').trim();
      if (clean) setDescription(clean.charAt(0).toUpperCase() + clean.slice(1));
    };
    r.onerror = r.onend = () => setListening(false);
    r.start();
  };

  const handleReceiptScan = (e) => {
    const file = e.target.files[0];
    if (file) { setReceiptFile(file); setDescription(prev => prev || 'Scanned Receipt'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !description || submitting) return;
    setSubmitting(true);
    const data = {
      amount: Number(amount), description, category, wallet,
      isSubscription, notes, date: new Date(date).toISOString(),
      location: location || {}
    };
    if (isEditing) {
      await onEdit(editingExpense.id, data);
    } else {
      await onAdd(data);
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col pb-10 animate-slide-up">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>
          {isEditing ? 'Edit Expense' : 'New Expense'}
        </h2>
        {isEditing && (
          <button type="button" onClick={onCancel}
            className="p-2 rounded-xl" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        )}
      </div>

      {/* Amount Input */}
      <div className="relative flex flex-col items-center py-8 mb-4">
        <span className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>Amount</span>
        <div className="flex items-center gap-2">
          <span className="text-4xl font-black" style={{ color: 'var(--text-muted)' }}>₹</span>
          <input type="number" step="0.01" min="0"
            className="text-6xl font-black bg-transparent border-none focus:outline-none focus:ring-0 w-48 text-center placeholder:opacity-20"
            style={{ color: 'var(--text-primary)' }}
            placeholder="0" value={amount} onChange={e => setAmount(e.target.value)} autoFocus={!isEditing} />
        </div>
        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex flex-col gap-2">
          <button type="button" onClick={handleVoice}
            className={cn('p-3 rounded-2xl transition-all shadow-md',
              listening ? 'bg-red-500 text-white animate-pulse' : 'bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:bg-emerald-50 hover:text-emerald-600')}>
            {listening ? <Mic size={22} /> : <MicOff size={22} />}
          </button>
          <label className="p-3 rounded-2xl bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:bg-amber-50 hover:text-amber-600 transition-all shadow-md cursor-pointer">
            <Camera size={22} />
            <input type="file" accept="image/*" capture="environment" onChange={handleReceiptScan} className="hidden" />
          </label>
        </div>
        {receiptFile && (
          <p className="text-xs text-amber-600 font-semibold mt-2 flex items-center gap-1">
            <Camera size={12} /> {receiptFile.name} scanned
          </p>
        )}
      </div>

      {/* Main form card */}
      <div className="card flex flex-col gap-6">

        {/* Description */}
        <div>
          <p className="section-label">What was this for?</p>
          <input type="text" value={description} onChange={e => setDescription(e.target.value)}
            className="input-field" placeholder="e.g. Coffee at Starbucks" />
        </div>

        {/* Categories */}
        <div>
          <p className="section-label">Category <span className="text-emerald-500 normal-case font-semibold">(auto-detecting)</span></p>
          <div className="grid grid-cols-5 gap-2">
            {CATEGORIES.map(c => {
              const Icon = c.icon;
              const sel = category === c.name;
              return (
                <button type="button" key={c.name} onClick={() => setCategory(c.name)}
                  className={cn('flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border-2 transition-all',
                    sel ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-[var(--border)] text-[var(--text-muted)] hover:border-emerald-200')}>
                  <Icon size={18} strokeWidth={sel ? 2.5 : 2} />
                  <span className="text-[9px] font-bold text-center leading-tight">{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Wallet */}
        <div>
          <p className="section-label">Wallet</p>
          <div className="flex gap-2 flex-wrap">
            {WALLETS.map(w => (
              <button type="button" key={w} onClick={() => setWallet(w)}
                className={cn('px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all',
                  wallet === w ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-emerald-200')}>
                {w}
              </button>
            ))}
          </div>
        </div>

        {/* Date */}
        <div>
          <p className="section-label">Date</p>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="input-field" />
        </div>

        {/* Notes */}
        <div>
          <p className="section-label">Notes (optional)</p>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
            className="input-field resize-none" placeholder="Any extra details..." />
        </div>

        {/* Toggles Row */}
        <div className="grid grid-cols-2 gap-3">
          {/* Subscription toggle */}
          <button type="button" onClick={() => setIsSubscription(!isSubscription)}
            className={cn('flex items-center gap-2 p-3 rounded-2xl border-2 transition-all text-left',
              isSubscription ? 'border-violet-400 bg-violet-50 text-violet-700' : 'border-[var(--border)] text-[var(--text-muted)]')}>
            <Repeat size={18} />
            <div>
              <p className="text-xs font-bold">Recurring</p>
              <p className="text-[10px] mt-0.5">Subscription</p>
            </div>
          </button>

          {/* Location toggle */}
          <button type="button" onClick={handleLocationToggle}
            className={cn('flex items-center gap-2 p-3 rounded-2xl border-2 transition-all text-left',
              captureLocation ? 'border-emerald-400 bg-emerald-50 text-emerald-700' : 'border-[var(--border)] text-[var(--text-muted)]')}>
            <MapPin size={18} />
            <div>
              <p className="text-xs font-bold">
                {locationLoading ? 'Getting...' : captureLocation && location ? 'Tagged!' : 'Location'}
              </p>
              <p className="text-[10px] mt-0.5">{location?.name?.substring(0, 14) || 'Tap to tag'}</p>
            </div>
          </button>
        </div>

        {/* Submit */}
        <button type="submit" disabled={!amount || !description || submitting} className="btn-primary mt-2">
          {submitting ? '⏳ Saving...' : isEditing ? '✏️ Update Expense' : '✅ Save Expense'}
        </button>
      </div>
    </form>
  );
}
