import React from 'react';
import { Home, Activity, Sparkles, User, Target, CreditCard, BookOpen, Scissors, X, LogOut, ChevronRight } from 'lucide-react';
import { cn } from '../utils/cn';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home, highlight: false },
  { id: 'activity', label: 'Activity', icon: Activity, highlight: false },
  { id: 'budget', label: 'Budget', icon: CreditCard, highlight: false },
  { id: 'insights', label: 'Smart Insights', icon: Sparkles, highlight: true },
  { id: 'goals', label: 'Goals', icon: Target, highlight: false },
  { id: 'splits', label: 'Splits', icon: Scissors, highlight: false },
  { id: 'subscriptions', label: 'Subscriptions', icon: BookOpen, highlight: false },
  { id: 'story', label: 'Money Story', icon: BookOpen, highlight: false },
];

export default function NavigationDrawer({ isOpen, onClose, currentView, setView, user, onLogout }) {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] animate-fade-in" 
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed top-0 left-0 bottom-0 w-[280px] sm:w-[320px] bg-neutral-900 shadow-2xl z-[110] animate-slide-in-left flex flex-col border-r border-neutral-800">
        
        {/* Header Profile Summary */}
        <div className="p-6 pb-8 border-b border-neutral-800/50 bg-neutral-950/30">
          <div className="flex justify-between items-start mb-6">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20" style={{ background: 'var(--accent-gradient)' }}>
              <span className="text-white font-black text-lg">EX</span>
            </div>
            <button 
              onClick={onClose}
              className="p-2 rounded-full hover:bg-neutral-800 transition-colors text-neutral-400"
            >
              <X size={20} />
            </button>
          </div>
          
          <div>
            <h2 className="text-lg font-bold text-white truncate">{user?.name || 'My Account'}</h2>
            <p className="text-xs text-neutral-400 mt-1 truncate">{user?.email || 'Manage your finances'}</p>
          </div>
          
          <button 
            onClick={() => { setView('profile'); onClose(); }}
            className="mt-4 flex items-center text-xs font-semibold text-emerald-500 hover:text-emerald-400"
          >
            View Profile <ChevronRight size={14} className="ml-1" />
          </button>
        </div>

        {/* Scrollable Navigation Links */}
        <div className="flex-1 overflow-y-auto px-4 py-4 scrollbar-hide space-y-1">
          <p className="px-4 text-[10px] font-bold uppercase tracking-widest text-neutral-500 mb-3 mt-2">Menu</p>
          
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => { setView(item.id); onClose(); }}
                className={cn(
                  "w-full flex items-center px-4 py-3.5 rounded-2xl transition-all duration-200 group text-sm font-medium",
                  isActive 
                    ? "bg-emerald-500/10 text-emerald-500" 
                    : "text-neutral-400 hover:bg-neutral-800/50 hover:text-neutral-200"
                )}
              >
                <Icon 
                  size={20} 
                  className={cn(
                    "mr-3 transition-colors", 
                    isActive ? "text-emerald-400" : "text-emerald-700/60 group-hover:text-emerald-400"
                  )} 
                />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-neutral-800/50">
          <button
            onClick={() => { onLogout(); onClose(); }}
            className="w-full flex items-center px-4 py-3 rounded-xl text-emerald-400 hover:bg-emerald-500/10 transition-colors text-sm font-medium"
          >
            <LogOut size={20} className="mr-3" />
            Sign Out
          </button>
        </div>
      </div>
    </>
  );
}
