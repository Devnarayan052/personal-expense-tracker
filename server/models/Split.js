const mongoose = require('mongoose');

const SplitSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  totalAmount: { type: Number, required: true },
  paidBy: { type: String, default: 'You' },
  participants: [{
    name: { type: String, required: true },
    share: { type: Number, required: true },
    settled: { type: Boolean, default: false }
  }],
  expenseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expense' },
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

module.exports = mongoose.model('Split', SplitSchema);
