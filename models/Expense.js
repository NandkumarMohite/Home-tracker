const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  amount: { type: Number, required: true },
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true },
  note: { type: String, default: '' },
  date: { type: Date, default: Date.now }
}, { timestamps: true });

expenseSchema.index({ category: 1, month: 1, year: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
