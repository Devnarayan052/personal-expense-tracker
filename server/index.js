require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const auth = require('./middleware/auth');

// Models & Controllers
const Expense = require('./models/Expense');
const Budget = require('./models/Budget');
const User = require('./models/User');
const Goal = require('./models/Goal');
const Split = require('./models/Split');
const { generateSmartInsights } = require('./controllers/insightsController');

const app = express();
const PORT = process.env.PORT || 5001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/expense_tracker_db';
const JWT_SECRET = process.env.JWT_SECRET || 'emerald_ledger_secret_key';

app.use(cors());
app.use(express.json());

// Multer storage for receipt uploads
const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// ─── JSON File-based fallback store ───────────
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

const readStore = (name) => {
  const file = path.join(DATA_DIR, `${name}.json`);
  if (!fs.existsSync(file)) return [];
  try { return JSON.parse(fs.readFileSync(file, 'utf-8')); } catch { return []; }
};

const writeStore = (name, data) => {
  const file = path.join(DATA_DIR, `${name}.json`);
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
};

const genId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

// ─── Connection state ────────────────────────────────────────────────────────
let useDB = false;

mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => { useDB = true; app.locals.useDB = true; console.log(`✅ MongoDB Connected`); })
  .catch(() => { useDB = false; app.locals.useDB = false; console.log(`⚠️  MongoDB unavailable — using local JSON store`); });

/* ─────────────────────────────────────────────
   GAMIFICATION HELPER
───────────────────────────────────────────── */
const ALL_BADGES = [
  { id: 'first_step', name: 'First Step', desc: 'Log your first expense', xp: 50 },
  { id: 'streak_3', name: '3-Day Streak', desc: '3 consecutive days of logging', xp: 100 },
  { id: 'streak_7', name: 'Weekly Warrior', desc: '7-day logging streak', xp: 250 },
  { id: 'streak_30', name: 'Month Master', desc: '30-day streak', xp: 1000 },
  { id: 'frugal_5', name: 'Frugal Five', desc: '5 expenses under ₹100', xp: 150 },
  { id: 'budget_boss', name: 'Budget Boss', desc: 'Stay under budget', xp: 500 },
];

const processGamification = async (user, extraXP = 10) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];

    if (user.lastLogDate !== todayStr) {
      if (user.lastLogDate) {
        const diffDays = Math.round((new Date() - new Date(user.lastLogDate)) / 86400000);
        user.currentStreakDays = diffDays === 1 ? (user.currentStreakDays || 0) + 1 : 1;
      } else { user.currentStreakDays = 1; }
      user.lastLogDate = todayStr;
    }

    user.xpPoints = (user.xpPoints || 0) + extraXP;
    user.level = Math.floor(user.xpPoints / 500) + 1;

    const badgeSet = new Set(user.badges || []);
    if (!badgeSet.has('first_step')) { badgeSet.add('first_step'); user.xpPoints += 50; }
    if ((user.currentStreakDays || 0) >= 3 && !badgeSet.has('streak_3')) { badgeSet.add('streak_3'); user.xpPoints += 100; }
    if ((user.currentStreakDays || 0) >= 7 && !badgeSet.has('streak_7')) { badgeSet.add('streak_7'); user.xpPoints += 250; }
    if ((user.currentStreakDays || 0) >= 30 && !badgeSet.has('streak_30')) { badgeSet.add('streak_30'); user.xpPoints += 1000; }
    user.badges = Array.from(badgeSet);

    if (useDB) {
      await user.save();
    } else {
      let users = readStore('users');
      const idx = users.findIndex(u => u.id === user.id);
      if (idx !== -1) {
        users[idx] = user;
        writeStore('users', users);
      }
    }
    return user;
  } catch (err) { console.error('Gamification Error:', err); }
};

/* ─────────────────────────────────────────────
   ROUTES: AUTH
───────────────────────────────────────────── */
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Please enter all fields' });

    const hashedPassword = await bcrypt.hash(password, 10);
    let user;

    if (useDB) {
      const existing = await User.findOne({ email });
      if (existing) return res.status(400).json({ error: 'User already exists' });

      user = await User.create({ name, email, password: hashedPassword });
    } else {
      let users = readStore('users');
      if (users.find(u => u.email === email)) return res.status(400).json({ error: 'User already exists' });

      user = { id: genId(), name, email, password: hashedPassword, currentStreakDays: 0, lastLogDate: null, badges: [], xpPoints: 0, level: 1, darkMode: false, dailyLimit: 0, weeklyLimit: 0, totalSaved: 0, createdAt: new Date().toISOString() };
      users.push(user);
      writeStore('users', users);
    }

    const token = jwt.sign({ id: user.id || user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user.id || user._id, name: user.name, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server Error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    let user;

    if (useDB) {
      user = await User.findOne({ email });
    } else {
      user = readStore('users').find(u => u.email === email);
    }

    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id || user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id || user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

/* ─────────────────────────────────────────────
   ROUTES: USER (Protected)
───────────────────────────────────────────── */
app.get('/api/user', auth, async (req, res) => {
  res.json({ ...(req.user.toJSON ? req.user.toJSON() : req.user), allBadges: ALL_BADGES });
});

app.patch('/api/user', auth, async (req, res) => {
  try {
    if (useDB) {
      const updated = await User.findByIdAndUpdate(req.user.id, req.body, { new: true });
      return res.json({ ...updated.toJSON(), allBadges: ALL_BADGES });
    } else {
      let users = readStore('users');
      const idx = users.findIndex(u => u.id === req.user.id);
      users[idx] = { ...users[idx], ...req.body };
      writeStore('users', users);
      res.json({ ...users[idx], allBadges: ALL_BADGES });
    }
  } catch (err) { res.status(500).json({ error: 'Error updating user' }); }
});

/* ─────────────────────────────────────────────
   ROUTES: EXPENSES (Protected)
───────────────────────────────────────────── */
app.get('/api/expenses', auth, async (req, res) => {
  try {
    if (useDB) {
      const { category, wallet, startDate, endDate, search } = req.query;
      const filter = { userId: req.user.id };
      if (category && category !== 'All') filter.category = category;
      if (wallet && wallet !== 'All') filter.wallet = wallet;
      if (startDate || endDate) { filter.date = {}; if (startDate) filter.date.$gte = new Date(startDate); if (endDate) filter.date.$lte = new Date(endDate); }
      if (search) filter.description = { $regex: search, $options: 'i' };
      return res.json(await Expense.find(filter).sort({ date: -1 }));
    }
    let data = readStore('expenses').filter(e => e.userId === req.user.id).sort((a, b) => new Date(b.date) - new Date(a.date));
    const { category, wallet, search } = req.query;
    if (category && category !== 'All') data = data.filter(e => e.category === category);
    if (wallet && wallet !== 'All') data = data.filter(e => e.wallet === wallet);
    if (search) data = data.filter(e => e.description.toLowerCase().includes(search.toLowerCase()));
    res.json(data);
  } catch (err) { res.status(500).json({ error: 'Error fetching expenses' }); }
});

app.post('/api/expenses', auth, async (req, res) => {
  try {
    const { description, amount, category, wallet, isSubscription, date, notes, tags, location } = req.body;
    if (!description || !amount) return res.status(400).json({ error: 'Description and amount are required' });

    if (useDB) {
      const exp = await Expense.create({ userId: req.user.id, description, amount: parseFloat(amount), category: category || 'Other', wallet: wallet || 'Card', isSubscription: isSubscription || false, notes: notes || '', tags: tags || [], location: location || {}, date: date || new Date() });
      await processGamification(req.user, 15);
      return res.status(201).json(exp);
    }
    const exp = { id: genId(), userId: req.user.id, description, amount: parseFloat(amount), category: category || 'Other', wallet: wallet || 'Card', isSubscription: isSubscription || false, notes: notes || '', tags: tags || [], location: location || {}, date: date || new Date().toISOString(), createdAt: new Date().toISOString() };
    const data = readStore('expenses');
    data.push(exp);
    writeStore('expenses', data);
    await processGamification(req.user, 15);
    res.status(201).json(exp);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error creating expense' }); }
});

app.patch('/api/expenses/:id', auth, async (req, res) => {
  try {
    const { description, amount, category, wallet, isSubscription, notes, tags, location, date } = req.body;
    if (useDB) {
      const exp = await Expense.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { description, amount: parseFloat(amount), category, wallet, isSubscription, notes, tags, location, date }, { new: true });
      if (!exp) return res.status(404).json({ error: 'Expense not found' });
      return res.json(exp);
    }
    let data = readStore('expenses');
    const idx = data.findIndex(e => e.id === req.params.id && e.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Expense not found' });
    data[idx] = { ...data[idx], description, amount: parseFloat(amount), category, wallet, isSubscription, notes, tags, location, date, updatedAt: new Date().toISOString() };
    writeStore('expenses', data);
    res.json(data[idx]);
  } catch (err) { res.status(500).json({ error: 'Error updating expense' }); }
});

app.delete('/api/expenses/:id', auth, async (req, res) => {
  try {
    if (useDB) {
      const exp = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
      if (!exp) return res.status(404).json({ error: 'Not found' });
      return res.status(204).send();
    }
    let data = readStore('expenses');
    const idx = data.findIndex(e => e.id === req.params.id && e.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Not found' });
    data.splice(idx, 1);
    writeStore('expenses', data);
    res.status(204).send();
  } catch (err) { res.status(500).json({ error: 'Error deleting expense' }); }
});

app.get('/api/expenses/recurring', auth, async (req, res) => {
  try {
    const allExp = useDB ? await Expense.find({ userId: req.user.id }).sort({ date: -1 }) : readStore('expenses').filter(e => e.userId === req.user.id);
    const groups = {};
    allExp.forEach(e => { const k = e.description.toLowerCase().trim(); if (!groups[k]) groups[k] = []; groups[k].push(e); });
    const recurring = Object.values(groups).filter(g => g.length >= 2).map(g => ({ description: g[0].description, category: g[0].category, count: g.length, avgAmount: g.reduce((s, e) => s + e.amount, 0) / g.length, isSubscription: g[0].isSubscription, lastDate: g[0].date })).sort((a, b) => b.avgAmount - a.avgAmount);
    res.json(recurring);
  } catch (err) { res.status(500).json({ error: 'Error fetching recurring' }); }
});

app.post('/api/receipt/parse', auth, upload.single('receipt'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ parsed: true, suggestion: { description: 'Scanned Receipt', amount: null, category: 'Shopping' }, message: 'Receipt received. Please verify the details.' });
});

/* ─────────────────────────────────────────────
   ROUTES: BUDGET (Protected)
───────────────────────────────────────────── */
app.get('/api/budget/:monthString', auth, async (req, res) => {
  try {
    if (useDB) {
      const b = await Budget.findOne({ monthString: req.params.monthString, userId: req.user.id });
      return res.json(b || { monthString: req.params.monthString, totalLimit: 30000, categoryLimits: [] });
    }
    const budgets = readStore('budgets').filter(b => b.userId === req.user.id);
    const b = budgets.find(b => b.monthString === req.params.monthString);
    res.json(b || { monthString: req.params.monthString, totalLimit: 30000, categoryLimits: [] });
  } catch (err) { res.status(500).json({ error: 'Error fetching budget' }); }
});

app.post('/api/budget', auth, async (req, res) => {
  try {
    const { monthString, totalLimit, categoryLimits } = req.body;
    if (useDB) {
      const b = await Budget.findOneAndUpdate({ monthString, userId: req.user.id }, { monthString, totalLimit, categoryLimits, userId: req.user.id }, { new: true, upsert: true });
      return res.json(b);
    }
    let budgets = readStore('budgets');
    const idx = budgets.findIndex(b => b.monthString === monthString && b.userId === req.user.id);
    const updated = { id: idx >= 0 ? budgets[idx].id : genId(), userId: req.user.id, monthString, totalLimit, categoryLimits };
    if (idx >= 0) budgets[idx] = updated; else budgets.push(updated);
    writeStore('budgets', budgets);
    res.json(updated);
  } catch (err) { res.status(500).json({ error: 'Error updating budget' }); }
});

/* ─────────────────────────────────────────────
   ROUTES: INSIGHTS (Protected)
───────────────────────────────────────────── */
app.get('/api/insights', auth, async (req, res) => {
  try {
    if (!useDB) {
      const expenses = readStore('expenses').filter(e => e.userId === req.user.id);
      req._expenses = expenses;
    }
    // controller itself fetches with {userId: req.user.id} if useDB
    generateSmartInsights(req, res);
  } catch (err) { res.status(500).json({ error: 'Error generating insights' }); }
});

/* ─────────────────────────────────────────────
   ROUTES: GOALS (Protected)
───────────────────────────────────────────── */
app.get('/api/goals', auth, async (req, res) => {
  try {
    if (useDB) return res.json(await Goal.find({ userId: req.user.id }).sort({ createdAt: -1 }));
    res.json(readStore('goals').filter(g => g.userId === req.user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  } catch (err) { res.status(500).json({ error: 'Error fetching goals' }); }
});

app.post('/api/goals', auth, async (req, res) => {
  try {
    const { name, targetAmount, currentAmount, deadline, color, icon } = req.body;
    if (useDB) {
      const g = await Goal.create({ userId: req.user.id, name, targetAmount, currentAmount: currentAmount || 0, deadline, color: color || '#10b981', icon: icon || 'Target' });
      return res.status(201).json(g);
    }
    const g = { id: genId(), userId: req.user.id, name, targetAmount, currentAmount: currentAmount || 0, deadline: deadline || null, color: color || '#10b981', icon: icon || '🎯', isCompleted: false, createdAt: new Date().toISOString() };
    const goals = readStore('goals'); goals.push(g); writeStore('goals', goals);
    res.status(201).json(g);
  } catch (err) { res.status(500).json({ error: 'Error creating goal' }); }
});

app.patch('/api/goals/:id', auth, async (req, res) => {
  try {
    if (useDB) {
      const g = await Goal.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, req.body, { new: true });
      if (!g) return res.status(404).json({ error: 'Goal not found' });
      if (g.currentAmount >= g.targetAmount && !g.isCompleted) { g.isCompleted = true; await g.save(); await processGamification(req.user, 200); }
      return res.json(g);
    }
    let goals = readStore('goals');
    const idx = goals.findIndex(g => g.id === req.params.id && g.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Goal not found' });
    goals[idx] = { ...goals[idx], ...req.body, updatedAt: new Date().toISOString() };
    if (goals[idx].currentAmount >= goals[idx].targetAmount && !goals[idx].isCompleted) { goals[idx].isCompleted = true; await processGamification(req.user, 200); }
    writeStore('goals', goals);
    res.json(goals[idx]);
  } catch (err) { res.status(500).json({ error: 'Error updating goal' }); }
});

app.delete('/api/goals/:id', auth, async (req, res) => {
  try {
    if (useDB) { await Goal.findOneAndDelete({ _id: req.params.id, userId: req.user.id }); return res.status(204).send(); }
    let goals = readStore('goals'); goals = goals.filter(g => g.id !== req.params.id || g.userId !== req.user.id); writeStore('goals', goals); res.status(204).send();
  } catch (err) { res.status(500).json({ error: 'Error deleting goal' }); }
});

/* ─────────────────────────────────────────────
   ROUTES: SPLITS (Protected)
───────────────────────────────────────────── */
app.get('/api/splits', auth, async (req, res) => {
  try {
    if (useDB) return res.json(await Split.find({ userId: req.user.id }).sort({ createdAt: -1 }));
    res.json(readStore('splits').filter(s=> s.userId === req.user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  } catch (err) { res.status(500).json({ error: 'Error fetching splits' }); }
});

app.post('/api/splits', auth, async (req, res) => {
  try {
    const { title, totalAmount, paidBy, participants, expenseId, date } = req.body;
    if (useDB) {
      const s = await Split.create({ userId: req.user.id, title, totalAmount, paidBy: paidBy || 'You', participants, expenseId, date: date || new Date() });
      return res.status(201).json(s);
    }
    const s = { id: genId(), userId: req.user.id, title, totalAmount, paidBy: paidBy || 'You', participants, expenseId: expenseId || null, date: date || new Date().toISOString(), createdAt: new Date().toISOString() };
    const splits = readStore('splits'); splits.push(s); writeStore('splits', splits);
    res.status(201).json(s);
  } catch (err) { res.status(500).json({ error: 'Error creating split' }); }
});

app.patch('/api/splits/:id', auth, async (req, res) => {
  try {
    if (useDB) {
      const s = await Split.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, req.body, { new: true });
      if (!s) return res.status(404).json({ error: 'Split not found' });
      return res.json(s);
    }
    let splits = readStore('splits');
    const idx = splits.findIndex(s => s.id === req.params.id && s.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Split not found' });
    splits[idx] = { ...splits[idx], ...req.body, updatedAt: new Date().toISOString() };
    writeStore('splits', splits);
    res.json(splits[idx]);
  } catch (err) { res.status(500).json({ error: 'Error updating split' }); }
});

app.delete('/api/splits/:id', auth, async (req, res) => {
  try {
    if (useDB) { await Split.findOneAndDelete({ _id: req.params.id, userId: req.user.id }); return res.status(204).send(); }
    let splits = readStore('splits'); splits = splits.filter(s => s.id !== req.params.id || s.userId !== req.user.id); writeStore('splits', splits); res.status(204).send();
  } catch (err) { res.status(500).json({ error: 'Error deleting split' }); }
});

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT} ${useDB ? '(MongoDB)' : '(JSON file store)'}`));
