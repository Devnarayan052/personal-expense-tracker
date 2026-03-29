const mongoose = require('mongoose');

const BudgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  monthString: { // Format: YYYY-MM
    type: String,
    required: true
  },
  totalLimit: {
    type: Number,
    required: [true, 'Please provide a total limit amount for this month']
  },
  categoryLimits: [{
    category: {
      type: String
    },
    limit: {
      type: Number
    }
  }]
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

// Ensure a user only has one active budget tracker document per month
BudgetSchema.index({ userId: 1, monthString: 1 }, { unique: true });

module.exports = mongoose.model('Budget', BudgetSchema);
