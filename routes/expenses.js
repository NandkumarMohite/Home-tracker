const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const requireEditAccess = require('../middleware/requireEditAccess');

router.get('/', async (req, res) => {
  try {
    const { month, year, category } = req.query;
    const filter = {};
    if (month) filter.month = parseInt(month);
    if (year) filter.year = parseInt(year);
    if (category) filter.category = category;
    const expenses = await Expense.find(filter).populate('category').sort('-date');
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requireEditAccess, async (req, res) => {
  try {
    const { category, amount, month, year, note } = req.body;
    if (!category || amount === undefined) return res.status(400).json({ error: 'Category and amount required' });

    const now = new Date();
    const expense = await Expense.create({
      category,
      amount: parseFloat(amount),
      month: month || now.getMonth() + 1,
      year: year || now.getFullYear(),
      note: note || ''
    });
    const populated = await expense.populate('category');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', requireEditAccess, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate('category');
    res.json(expense);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', requireEditAccess, async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
