import React, { useState } from 'react';

function ExpenseForm({ onAddExpense }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!description || !amount) return;

    onAddExpense({
      description,
      amount: parseFloat(amount),
      category,
      date: new Date().toISOString()
    });

    setDescription('');
    setAmount('');
    setCategory('Food');
  };

  const inputClass = "w-full p-3 bg-slate-900/60 border border-slate-700/50 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all";

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-2 text-left">
        <label htmlFor="description" className="text-sm font-medium text-slate-400">Description</label>
        <input
          id="description"
          type="text"
          className={inputClass}
          placeholder="e.g. Weekly Groceries"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>

      <div className="flex flex-col gap-2 text-left">
        <label htmlFor="amount" className="text-sm font-medium text-slate-400">Amount ($)</label>
        <input
          id="amount"
          type="number"
          className={inputClass}
          placeholder="0.00"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
      </div>

      <div className="flex flex-col gap-2 text-left">
        <label htmlFor="category" className="text-sm font-medium text-slate-400">Category</label>
        <select
          id="category"
          className={inputClass}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="Food">Food & Dining</option>
          <option value="Utilities">Utilities & Bills</option>
          <option value="Transportation">Transportation</option>
          <option value="Entertainment">Entertainment</option>
          <option value="Shopping">Shopping</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <button 
        type="submit" 
        className="mt-2 w-full p-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(99,102,241,0.4)]"
      >
        Add Expense
      </button>
    </form>
  );
}

export default ExpenseForm;
