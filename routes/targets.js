const express = require('express');
const router = express.Router();
const Target = require('../models/Target');
const requireEditAccess = require('../middleware/requireEditAccess');

router.get('/', async (req, res) => {
  try {
    const { month, year } = req.query;
    const filter = {};
    if (month) filter.month = parseInt(month);
    if (year) filter.year = parseInt(year);
    const targets = await Target.find(filter).populate('category');
    res.json(targets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requireEditAccess, async (req, res) => {
  try {
    const { category, amount, month, year } = req.body;
    if (!category || amount === undefined || !month || !year) {
      return res.status(400).json({ error: 'Category, amount, month, and year required' });
    }

    const target = await Target.findOneAndUpdate(
      { category, month: parseInt(month), year: parseInt(year) },
      { amount: parseFloat(amount) },
      { upsert: true, new: true }
    ).populate('category');
    res.json(target);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk update targets
router.post('/bulk', requireEditAccess, async (req, res) => {
  try {
    const { targets, month, year } = req.body;
    const results = [];
    for (const t of targets) {
      const result = await Target.findOneAndUpdate(
        { category: t.category, month: parseInt(month), year: parseInt(year) },
        { amount: parseFloat(t.amount) },
        { upsert: true, new: true }
      ).populate('category');
      results.push(result);
    }
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
