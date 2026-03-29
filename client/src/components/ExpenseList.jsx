import React from 'react';

function ExpenseList({ expenses, onDelete }) {
  if (!expenses || expenses.length === 0) {
    return <div className="text-center p-12 text-slate-400 bg-slate-900/30 rounded-xl border border-dashed border-slate-700">No expenses found. Start adding some!</div>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {expenses.map((expense) => {
        const formattedDate = new Date(expense.date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });

        return (
          <li 
            key={expense.id} 
            className="flex justify-between items-center p-4 md:p-5 bg-slate-900/40 border border-slate-700/50 rounded-xl transition-all duration-300 hover:translate-x-1 hover:bg-slate-800/90 hover:border-indigo-500/50 group"
          >
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-lg text-slate-100">{expense.description}</span>
              <span className="text-sm text-slate-400">
                {expense.category} &bull; {formattedDate}
              </span>
            </div>
            <div className="flex items-center gap-4 md:gap-6">
              <span className="font-bold text-xl text-emerald-400">${expense.amount.toFixed(2)}</span>
              <button 
                className="px-3 py-1.5 text-sm bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white font-medium rounded-md transition-all duration-200 opacity-0 group-hover:opacity-100 focus:opacity-100"
                onClick={() => onDelete(expense.id)}
                aria-label="Delete Expense"
              >
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default ExpenseList;
