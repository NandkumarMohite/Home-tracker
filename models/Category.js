const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  type: { type: String, enum: ['Fixed Expense', 'Variable Expense', 'Home Purchase', 'Dinner', 'DX', 'Long Travel', 'Buffer', 'New Shop', 'Savings/Buffer', 'Random', 'Income'], required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Category', categorySchema);
