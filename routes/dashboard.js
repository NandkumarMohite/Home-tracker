const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const Target = require('../models/Target');
const Income = require('../models/Income');
const Category = require('../models/Category');

router.get('/', async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year = parseInt(req.query.year) || now.getFullYear();

    const categories = await Category.find({ isActive: true }).sort('name');
    const expenses = await Expense.find({ month, year }).populate('category');
    const targets = await Target.find({ month, year }).populate('category');
    const income = await Income.findOne({ month, year });

    // Aggregate expenses by category
    const expenseByCategory = {};
    for (const exp of expenses) {
      const catId = exp.category._id.toString();
      if (!expenseByCategory[catId]) {
        expenseByCategory[catId] = { total: 0, entries: [] };
      }
      expenseByCategory[catId].total += exp.amount;
      expenseByCategory[catId].entries.push(exp);
    }

    // Build target map
    const targetByCategory = {};
    for (const t of targets) {
      targetByCategory[t.category._id.toString()] = t.amount;
    }

    // Build dashboard rows
    const rows = categories.map(cat => {
      const catId = cat._id.toString();
      const actual = expenseByCategory[catId]?.total || 0;
      const target = targetByCategory[catId] || 0;
      const remaining = target - actual;
      return {
        category: cat,
        actual,
        target,
        remaining,
        variance: actual - target,
        entries: expenseByCategory[catId]?.entries || []
      };
    });

    const totalExpenses = rows.reduce((sum, r) => sum + r.actual, 0);
    const totalTarget = rows.reduce((sum, r) => sum + r.target, 0);
    const monthlyIncome = income?.receivedSalary || 0;
    const totalSavings = monthlyIncome - totalExpenses;

    res.json({
      month,
      year,
      rows,
      summary: {
        totalExpenses,
        totalTarget,
        monthlyIncome,
        totalSavings,
        moneyRemaining: monthlyIncome - totalExpenses
      },
      income
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
