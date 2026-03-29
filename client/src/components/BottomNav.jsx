import React from 'react';
import { Plus } from 'lucide-react';

export default function BottomNav({ setView }) {
  // We've repurposed BottomNav to be a pure Floating Action Button (FAB) based on user feedback.
  return (
    <div className="fixed bottom-6 left-0 right-0 flex justify-center z-40 pointer-events-none">
      <button 
        onClick={() => setView('add')}
        className="pointer-events-auto flex items-center justify-center w-16 h-16 rounded-[24px] bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-[0_8px_30px_rgb(16,185,129,0.3)] transition-transform active:scale-95 hover:-translate-y-1 hover:shadow-[0_12px_40px_rgb(16,185,129,0.4)]"
      >
        <Plus size={32} className="text-neutral-950" strokeWidth={2.5} />
      </button>
    </div>
  );
}
