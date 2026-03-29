import React, { useEffect, useState } from 'react';
import { CheckCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '../utils/cn';

const ICONS = {
  success: CheckCircle,
  warning: AlertTriangle,
  error: AlertTriangle,
  info: Info,
};

const COLORS = {
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-300',
  warning: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/30 dark:border-amber-800 dark:text-amber-300',
  error: 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300',
  info: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-300',
};

export default function Toast({ message, type = 'info', onClose }) {
  const [visible, setVisible] = useState(false);
  const Icon = ICONS[type];

  useEffect(() => {
    setVisible(true);
    return () => setVisible(false);
  }, []);

  return (
    <div className={cn(
      'fixed top-6 left-4 right-4 z-[100] flex items-center gap-3 p-4 rounded-2xl border shadow-xl transition-all duration-300',
      COLORS[type],
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
    )}>
      <Icon size={18} />
      <span className="flex-1 text-sm font-semibold">{message}</span>
      <button onClick={onClose} className="opacity-60 hover:opacity-100"><X size={16} /></button>
    </div>
  );
}
