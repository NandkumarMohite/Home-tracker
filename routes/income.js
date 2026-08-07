const express = require('express');
const router = express.Router();
const Income = require('../models/Income');
const requireEditAccess = require('../middleware/requireEditAccess');

router.get('/', async (req, res) => {
  try {
    const { month, year } = req.query;
    const filter = {};
    if (month) filter.month = parseInt(month);
    if (year) filter.year = parseInt(year);
    const income = await Income.find(filter).sort('-year -month');
    res.json(income);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requireEditAccess, async (req, res) => {
  try {
    const { month, year, ...data } = req.body;
    const now = new Date();
    const m = month || now.getMonth() + 1;
    const y = year || now.getFullYear();

    const income = await Income.findOneAndUpdate(
      { month: m, year: y },
      { ...data, month: m, year: y },
      { upsert: true, new: true }
    );
    res.json(income);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
