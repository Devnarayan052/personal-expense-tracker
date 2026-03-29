const mongoose = require('mongoose');

const ExpenseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, required: [true, 'Please add a description'] },
  amount: { type: Number, required: [true, 'Please add an amount'] },
  category: {
    type: String,
    enum: ['Food', 'Utilities', 'Transportation', 'Entertainment', 'Shopping', 'Health', 'Bills', 'Travel', 'Education', 'Other'],
    default: 'Other'
  },
  wallet: { type: String, enum: ['Cash', 'Bank', 'Card', 'UPI'], default: 'Card' },
  isSubscription: { type: Boolean, default: false },
  notes: { type: String, default: '' },
  tags: [{ type: String }],
  location: {
    name: { type: String, default: '' },
    lat: { type: Number },
    lng: { type: Number }
  },
  splitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Split' },
  date: { type: Date, default: Date.now }
}, {
  timestamps: true,
  toJSON: {
    transform: function (doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
    }
  }
});

module.exports = mongoose.model('Expense', ExpenseSchema);
