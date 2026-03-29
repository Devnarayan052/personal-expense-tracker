const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const Expense = require('./models/Expense');
const Budget = require('./models/Budget');
const User = require('./models/User');
const Goal = require('./models/Goal');
const Split = require('./models/Split');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/expense_tracker_db';
const DATA_DIR = path.join(__dirname, 'data');

const migrate = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Migrate User
    if (fs.existsSync(path.join(DATA_DIR, 'user.json'))) {
      const userJSON = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'user.json'), 'utf-8'));
      await User.findOneAndUpdate({ username: 'PrimaryUser' }, userJSON, { upsert: true, new: true });
      console.log('✅ Migrated User data');
    }

    // Migrate Expenses
    if (fs.existsSync(path.join(DATA_DIR, 'expenses.json'))) {
      const expenses = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'expenses.json'), 'utf-8'));
      if (expenses.length > 0) {
        // Just insert ones that don't exist based on a description+date composite check or simpler approach: delete old & replace. 
        // For safety, let's keep it simple: insert them. Wait, if there are 3 we want to preserve them.
        for (const e of expenses) {
          const exists = await Expense.findOne({ description: e.description, amount: e.amount, date: new Date(e.date) });
          if (!exists) {
            await Expense.create({
              description: e.description,
              amount: e.amount,
              category: e.category,
              wallet: e.wallet,
              date: e.date,
              isSubscription: e.isSubscription,
              notes: e.notes,
              tags: e.tags,
            });
          }
        }
        console.log(`✅ Migrated ${expenses.length} Expenses`);
      }
    }

    // Migrate Budgets
    if (fs.existsSync(path.join(DATA_DIR, 'budgets.json'))) {
      const budgets = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'budgets.json'), 'utf-8'));
      for (const b of budgets) {
        await Budget.findOneAndUpdate({ monthString: b.monthString }, b, { upsert: true });
      }
      console.log(`✅ Migrated Budgets`);
    }

    // Migrate Goals
    if (fs.existsSync(path.join(DATA_DIR, 'goals.json'))) {
      const goals = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'goals.json'), 'utf-8'));
      for (const g of goals) {
         const exists = await Goal.findOne({ name: g.name });
         if (!exists) await Goal.create({ ...g, color: g.color, icon: g.icon });
      }
      console.log(`✅ Migrated Goals`);
    }

    // Migrate Splits
    if (fs.existsSync(path.join(DATA_DIR, 'splits.json'))) {
      const splits = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'splits.json'), 'utf-8'));
      for (const s of splits) {
         const exists = await Split.findOne({ title: s.title });
         if (!exists) await Split.create(s);
      }
      console.log(`✅ Migrated Splits`);
    }

    console.log('🎉 Migration Complete!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
};

migrate();
