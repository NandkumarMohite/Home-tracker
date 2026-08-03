const mongoose = require('mongoose');

const incomeSchema = new mongoose.Schema({
  expectedSalary: { type: Number, default: 79000 },
  receivedSalary: { type: Number, required: true },
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true },
  handumar: { type: Number, default: 0 },
  rajnandini: { type: Number, default: 0 },
  baba: { type: Number, default: 0 },
  papa: { type: Number, default: 0 },
  papaMoneyGiven: { type: Number, default: 0 },
  status: { type: Boolean, default: true },
  notes: { type: String, default: '' }
}, { timestamps: true });

incomeSchema.index({ month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Income', incomeSchema);
