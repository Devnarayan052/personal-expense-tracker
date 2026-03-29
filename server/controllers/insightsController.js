const ExpenseModel = require('../models/Expense');
const path = require('path');
const fs = require('fs');

const readLocalExpenses = () => {
  const file = path.join(__dirname, '../data/expenses.json');
  if (!fs.existsSync(file)) return [];
  try { return JSON.parse(fs.readFileSync(file, 'utf-8')); } catch { return []; }
};

let ss;
try { ss = require('simple-statistics'); } catch { ss = null; }

const mean = (arr) => ss ? ss.mean(arr) : arr.reduce((a, b) => a + b, 0) / arr.length;
const stdDev = (arr) => {
  if (ss) return ss.standardDeviation(arr);
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, x) => s + (x - m) ** 2, 0) / arr.length);
};
const sampleVariance = (arr) => {
  if (arr.length < 2) return 0;
  if (ss) return ss.sampleVariance(arr);
  const m = mean(arr);
  return arr.reduce((s, x) => s + (x - m) ** 2, 0) / (arr.length - 1);
};

exports.generateSmartInsights = async (req, res) => {
  try {
    let expenses;
    // Support both DB mode (Mongoose) and JSON file mode
    if (req._expenses) {
      expenses = req._expenses;
    } else {
      try {
        expenses = await ExpenseModel.find({ userId: req.user.id }).sort({ date: 1 });
        expenses = expenses.map(e => e.toJSON ? e.toJSON() : e);
      } catch {
        expenses = readLocalExpenses();
      }
    }

    if (!expenses.length) {
      return res.json({
        hasAnomalies: false,
        insights: ["Start tracking expenses to get smart insights! 📊"],
        trends: [], forecast: null, savingTips: [], recurringPatterns: [], categoryBreakdown: [], anomalies: []
      });
    }

    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const currentMonthExp = expenses.filter(e => new Date(e.date) >= currentMonthStart);
    const lastMonthExp = expenses.filter(e => { const d = new Date(e.date); return d >= lastMonthStart && d <= lastMonthEnd; });

    // ─── Anomaly Detection ───────────────────────────────────────────────────
    const categoryStats = {};
    expenses.forEach(exp => {
      if (!categoryStats[exp.category]) categoryStats[exp.category] = { amounts: [], expenses: [] };
      categoryStats[exp.category].amounts.push(exp.amount);
      categoryStats[exp.category].expenses.push(exp);
    });

    let hasAnomalies = false;
    const insights = [];
    const anomalies = [];

    Object.entries(categoryStats).forEach(([category, stats]) => {
      if (stats.amounts.length >= 3) {
        const m = mean(stats.amounts);
        const sd = stdDev(stats.amounts);
        const recent = [...stats.expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);
        recent.forEach(r => {
          if (r.amount > m + 2 * sd && sd > 0) {
            hasAnomalies = true;
            const pctOver = ((r.amount / m - 1) * 100).toFixed(0);
            anomalies.push({ type: 'spike', category, description: r.description, amount: r.amount, average: m, message: `Anomaly in ${category}: ₹${r.amount.toFixed(0)} spent on "${r.description}" — ${pctOver}% above your average of ₹${m.toFixed(0)}.` });
            insights.push(`🚨 Spike in ${category}: ₹${r.amount.toFixed(0)} (${pctOver}% above avg)`);
          }
        });
      }
    });

    // ─── Month-over-Month Trends ─────────────────────────────────────────────
    const allCats = [...new Set(expenses.map(e => e.category))];
    const trends = allCats.map(cat => {
      const curr = currentMonthExp.filter(e => e.category === cat).reduce((s, e) => s + e.amount, 0);
      const last = lastMonthExp.filter(e => e.category === cat).reduce((s, e) => s + e.amount, 0);
      return { category: cat, currentMonth: curr, lastMonth: last, changePercent: last > 0 ? ((curr - last) / last) * 100 : null };
    }).sort((a, b) => b.currentMonth - a.currentMonth);

    // ─── Predictive Forecast ─────────────────────────────────────────────────
    let forecast = null;
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const dayOfMonth = now.getDate();
    const currentSpend = currentMonthExp.reduce((s, e) => s + e.amount, 0);
    if (dayOfMonth > 2 && currentSpend > 0) {
      const dailyRate = currentSpend / dayOfMonth;
      forecast = {
        currentSpend, projectedTotal: Math.round(dailyRate * daysInMonth),
        dailyRate: Math.round(dailyRate), remainingDays: daysInMonth - dayOfMonth
      };
    }

    // ─── Saving Tips ─────────────────────────────────────────────────────────
    const savingTips = [];
    const topTrend = trends.find(t => t.changePercent && t.changePercent > 20);
    if (topTrend) savingTips.push(`💡 ${topTrend.category} spending is up ${topTrend.changePercent.toFixed(0)}% vs last month. Consider a category limit.`);
    const subs = expenses.filter(e => e.isSubscription);
    if (subs.length) savingTips.push(`📱 ₹${subs.reduce((s, e) => s + e.amount, 0).toFixed(0)} in ${subs.length} subscription(s). Review unused ones.`);
    if (currentMonthExp.length > 0) {
      const top = [...currentMonthExp].sort((a, b) => b.amount - a.amount)[0];
      savingTips.push(`🎯 Biggest this month: "${top.description}" — ₹${top.amount.toFixed(0)}.`);
    }
    if (!savingTips.length) savingTips.push('🌟 Spending looks stable and balanced. Keep it up!');

    // ─── Recurring Patterns ──────────────────────────────────────────────────
    const descGroups = {};
    expenses.forEach(e => { const k = e.description.toLowerCase().trim(); if (!descGroups[k]) descGroups[k] = []; descGroups[k].push(e); });
    const recurringPatterns = Object.entries(descGroups)
      .filter(([, exps]) => exps.length >= 2)
      .map(([, exps]) => {
        const amounts = exps.map(e => e.amount);
        const avg = mean(amounts);
        const variance = sampleVariance(amounts);
        return { description: exps[0].description, count: exps.length, avgAmount: avg, category: exps[0].category, isSubscription: exps[0].isSubscription, variance };
      })
      .filter(p => p.variance / p.avgAmount < 10)
      .sort((a, b) => b.avgAmount - a.avgAmount);

    // ─── Category Breakdown ──────────────────────────────────────────────────
    const categoryBreakdown = Object.entries(categoryStats).map(([cat, stats]) => ({
      category: cat, total: stats.amounts.reduce((s, a) => s + a, 0), count: stats.amounts.length,
      avgAmount: mean(stats.amounts)
    })).sort((a, b) => b.total - a.total);

    // ─── Final insights summary ──────────────────────────────────────────────
    if (subs.length) insights.push(`📦 ₹${subs.reduce((s, e) => s + e.amount, 0).toFixed(0)} in ${subs.length} subscription(s).`);
    if (!hasAnomalies) insights.push('✅ No unusual spending spikes detected this period.');

    res.json({ hasAnomalies, insights, anomalies, trends, forecast, savingTips, recurringPatterns, categoryBreakdown });
  } catch (err) {
    console.error('Insights Error:', err);
    res.status(500).json({ error: 'Error generating insights' });
  }
};
