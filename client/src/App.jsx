import React, { useState, useEffect, useCallback } from 'react';
import BottomNav from './components/BottomNav';
import Dashboard from './views/Dashboard';
import Activity from './views/Activity';
import AddExpense from './views/AddExpense';
import Budget from './views/Budget';
import Insights from './views/Insights';
import Goals from './views/Goals';
import Subscriptions from './views/Subscriptions';
import Story from './views/Story';
import Splits from './views/Splits';
import Profile from './views/Profile';
import AuthView from './views/AuthView';
import NavigationDrawer from './components/NavigationDrawer';
import Toast from './components/Toast';
import { Bell, Wifi, WifiOff, Menu, User as UserIcon } from 'lucide-react';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

function App() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [token, setTokenState] = useState(localStorage.getItem('token') || null);
  const [view, setView] = useState('dashboard');
  const [expenses, setExpenses] = useState([]);
  const [budget, setBudget] = useState(null);
  const [insights, setInsights] = useState(null);
  const [user, setUser] = useState(null);
  const [goals, setGoals] = useState([]);
  const [splits, setSplits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem('darkMode') === 'true'; } catch { return false; }
  });
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [toast, setToast] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);

  const setToken = (t) => {
    if (t) {
      localStorage.setItem('token', t);
      setTokenState(t);
    } else {
      localStorage.removeItem('token');
      setTokenState(null);
      setUser(null);
    }
  };

  const logout = () => setToken(null);

  // Apply dark mode to document
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  // Online/offline detection
  useEffect(() => {
    const handleOnline = () => { setIsOnline(true); showToast('Back online! Syncing...', 'success'); };
    const handleOffline = () => { setIsOnline(false); showToast('You\'re offline. Data may not save.', 'warning'); };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => { window.removeEventListener('online', handleOnline); window.removeEventListener('offline', handleOffline); };
  }, []);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const apiFetch = useCallback(async (endpoint, options = {}) => {
    if (!token) return { ok: false, status: 401 };
    const headers = { ...options.headers, Authorization: `Bearer ${token}` };
    const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
    if (res.status === 401) {
      setToken(null);
    }
    return res;
  }, [token]);

  const currentMonthString = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

  const fetchAllData = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [expRes, budRes, insRes, userRes, goalsRes, splitsRes] = await Promise.all([
        apiFetch('/expenses'),
        apiFetch(`/budget/${currentMonthString}`),
        apiFetch('/insights'),
        apiFetch('/user'),
        apiFetch('/goals'),
        apiFetch('/splits'),
      ]);
      
      if (userRes && userRes.ok) {
        const userData = await userRes.json();
        setUser(userData);
        if (userData.darkMode !== undefined && userData.darkMode !== darkMode) {
          setDarkMode(userData.darkMode);
        }
      }
      if (expRes && expRes.ok) setExpenses(await expRes.json());
      if (budRes && budRes.ok) setBudget(await budRes.json());
      if (insRes && insRes.ok) setInsights(await insRes.json());
      if (goalsRes && goalsRes.ok) setGoals(await goalsRes.json());
      if (splitsRes && splitsRes.ok) setSplits(await splitsRes.json());
    } catch (err) {
      console.error('Fetch error:', err);
      showToast('Could not reach server. Running in offline mode.', 'warning');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, currentMonthString, darkMode]);

  useEffect(() => { fetchAllData(); }, [fetchAllData]);

  // ─── Expense Handlers ───
  const handleAddExpense = async (data) => {
    try {
      const res = await apiFetch('/expenses', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (res.ok) {
        showToast('Expense added! 🎉', 'success');
        setView('activity');
        fetchAllData();
      }
    } catch (err) { showToast('Failed to save expense', 'error'); }
  };

  const handleEditExpense = async (id, data) => {
    try {
      const res = await apiFetch(`/expenses/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (res.ok) {
        showToast('Expense updated!', 'success');
        setEditingExpense(null);
        setView('activity');
        fetchAllData();
      }
    } catch (err) { showToast('Failed to update expense', 'error'); }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await apiFetch(`/expenses/${id}`, { method: 'DELETE' });
      showToast('Expense deleted', 'info');
      fetchAllData();
    } catch (err) { showToast('Failed to delete', 'error'); }
  };

  // ─── Goal Handlers ───
  const handleAddGoal = async (data) => {
    try {
      const res = await apiFetch('/goals', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (res.ok) { showToast('Goal created! 🎯', 'success'); fetchAllData(); }
    } catch (err) { showToast('Failed to create goal', 'error'); }
  };

  const handleUpdateGoal = async (id, data) => {
    try {
      const res = await apiFetch(`/goals/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (res.ok) { showToast('Goal updated!', 'success'); fetchAllData(); }
    } catch (err) { showToast('Failed to update goal', 'error'); }
  };

  const handleDeleteGoal = async (id) => {
    try {
      await apiFetch(`/goals/${id}`, { method: 'DELETE' });
      showToast('Goal removed', 'info');
      fetchAllData();
    } catch (err) {}
  };

  // ─── Split Handlers ───
  const handleAddSplit = async (data) => {
    try {
      const res = await apiFetch('/splits', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (res.ok) { showToast('Split created! ✂️', 'success'); fetchAllData(); }
    } catch (err) { showToast('Failed to create split', 'error'); }
  };

  const handleUpdateSplit = async (id, data) => {
    try {
      const res = await apiFetch(`/splits/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (res.ok) { showToast('Split updated!', 'success'); fetchAllData(); }
    } catch (err) { showToast('Failed to update split', 'error'); }
  };

  const handleDeleteSplit = async (id) => {
    try {
      await apiFetch(`/splits/${id}`, { method: 'DELETE' });
      showToast('Split removed', 'info');
      fetchAllData();
    } catch (err) {}
  };

  // ─── User Settings ───
  const handleUpdateUser = async (data) => {
    try {
      const res = await apiFetch('/user', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (res.ok) { const u = await res.json(); setUser(prev => ({ ...prev, ...u })); }
    } catch (err) {}
  };

  const handleToggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    handleUpdateUser({ darkMode: newMode });
  };

  // ─── Budget Handler ───
  const handleSaveBudget = async (data) => {
    try {
      const res = await apiFetch('/budget', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, monthString: currentMonthString })
      });
      if (res.ok) { setBudget(await res.json()); showToast('Budget saved! 💰', 'success'); }
    } catch (err) { showToast('Failed to save budget', 'error'); }
  };

  // Trigger edit expense
  const openEditExpense = (expense) => {
    setEditingExpense(expense);
    setView('add');
  };

  if (!token) {
    return <AuthView setToken={setToken} />;
  }

  const sharedProps = { expenses, budget, insights, user, goals, splits, loading, setView, showToast, fetchAllData };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <div className="w-full max-w-lg mx-auto relative min-h-screen flex flex-col pb-24">

        {/* Header */}
        <header className="flex justify-between items-center px-6 pt-10 pb-4">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsDrawerOpen(true)} className="p-2 -ml-2 rounded-xl transition-colors hover:bg-neutral-800/50" style={{ color: 'var(--text-secondary)' }}>
              <Menu size={26} />
            </button>
            <div>
              <h1 className="font-bold text-lg" style={{ color: 'var(--accent)' }}>Expensio</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!isOnline && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 text-amber-600 text-xs font-semibold border border-amber-100 dark:bg-amber-900/20 dark:border-amber-900/30">
                <WifiOff size={12} /> Offline
              </div>
            )}
            <button
              onClick={() => setView('profile')}
              className="relative w-10 h-10 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-2 ring-transparent transition-all hover:ring-emerald-500/50" style={{ background: 'var(--accent-gradient)' }}
            >
              <span className="text-white font-bold text-sm">
                {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon size={18} />}
              </span>
              {insights?.hasAnomalies && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-neutral-900" />
              )}
            </button>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 px-6">
          {view === 'dashboard' && <Dashboard {...sharedProps} />}
          {view === 'activity' && <Activity {...sharedProps} onDelete={handleDeleteExpense} onEdit={openEditExpense} />}
          {view === 'add' && (
            <AddExpense
              onAdd={handleAddExpense}
              onEdit={handleEditExpense}
              editingExpense={editingExpense}
              onCancel={() => { setEditingExpense(null); setView('activity'); }}
            />
          )}
          {view === 'budget' && <Budget {...sharedProps} onSaveBudget={handleSaveBudget} />}
          {view === 'insights' && <Insights {...sharedProps} />}
          {view === 'goals' && <Goals {...sharedProps} onAdd={handleAddGoal} onUpdate={handleUpdateGoal} onDelete={handleDeleteGoal} />}
          {view === 'subscriptions' && <Subscriptions {...sharedProps} />}
          {view === 'story' && <Story {...sharedProps} />}
          {view === 'splits' && <Splits {...sharedProps} onAdd={handleAddSplit} onUpdate={handleUpdateSplit} onDelete={handleDeleteSplit} />}
          {view === 'profile' && (
            <Profile
              {...sharedProps}
              darkMode={darkMode}
              onToggleDarkMode={handleToggleDarkMode}
              onUpdateUser={handleUpdateUser}
              onLogout={logout}
            />
          )}
        </main>

        <NavigationDrawer 
          isOpen={isDrawerOpen} 
          onClose={() => setIsDrawerOpen(false)} 
          currentView={view} 
          setView={setView} 
          user={user} 
          onLogout={logout} 
        />
        <BottomNav setView={setView} />
      </div>

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

export default App;
