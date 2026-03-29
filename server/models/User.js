const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  username: { type: String, default: 'PrimaryUser' },
  currentStreakDays: { type: Number, default: 0 },
  lastLogDate: { type: String, default: null },
  badges: [{ type: String }],
  xpPoints: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  darkMode: { type: Boolean, default: false },
  dailyLimit: { type: Number, default: 0 },
  weeklyLimit: { type: Number, default: 0 },
  totalSaved: { type: Number, default: 0 }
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

module.exports = mongoose.model('User', UserSchema);
