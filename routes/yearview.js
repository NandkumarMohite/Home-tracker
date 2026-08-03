const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const Target = require('../models/Target');
const Income = require('../models/Income');
const Category = require('../models/Category');

// Full year overview - like the spreadsheet view
router.get('/', async (req, res) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const categories = await Category.find({ isActive: true }).sort('name');

    // Get all expenses for the year
    const expenses = await Expense.find({ year }).populate('category');
    // Get all targets for the year
    const targets = await Target.find({ year }).populate('category');
    // Get all income for the year
    const incomes = await Income.find({ year }).sort('month');

    // Build expense map: { catId: { 1: amount, 2: amount, ... } }
    const expenseMap = {};
    for (const exp of expenses) {
      const catId = exp.category._id.toString();
      if (!expenseMap[catId]) expenseMap[catId] = {};
      expenseMap[catId][exp.month] = (expenseMap[catId][exp.month] || 0) + exp.amount;
    }

    // Build target map: { catId: { 1: amount, 2: amount, ... } }
    const targetMap = {};
    for (const t of targets) {
      const catId = t.category._id.toString();
      if (!targetMap[catId]) targetMap[catId] = {};
      targetMap[catId][t.month] = t.amount;
    }

    // Build income map
    const incomeMap = {};
    for (const inc of incomes) {
      incomeMap[inc.month] = inc;
    }

    // Build rows for each category
    const rows = categories.map(cat => {
      const catId = cat._id.toString();
      const months = {};
      let yearTotal = 0;
      for (let m = 1; m <= 12; m++) {
        const actual = expenseMap[catId]?.[m] || 0;
        const target = targetMap[catId]?.[m] || 0;
        yearTotal += actual;
        months[m] = { actual, target, remaining: target - actual };
      }
      return { category: cat, months, yearTotal };
    });

    // Monthly totals
    const monthlyTotals = {};
    const monthlyIncomes = {};
    const monthlySavings = {};
    for (let m = 1; m <= 12; m++) {
      let total = 0;
      rows.forEach(r => { total += r.months[m].actual; });
      monthlyTotals[m] = total;
      monthlyIncomes[m] = incomeMap[m]?.receivedSalary || 0;
      monthlySavings[m] = monthlyIncomes[m] - total;
    }

    const yearTotalExpenses = Object.values(monthlyTotals).reduce((a, b) => a + b, 0);
    const yearTotalIncome = Object.values(monthlyIncomes).reduce((a, b) => a + b, 0);

    res.json({
      year,
      rows,
      monthlyTotals,
      monthlyIncomes,
      monthlySavings,
      incomeDetails: incomeMap,
      summary: {
        yearTotalExpenses,
        yearTotalIncome,
        yearTotalSavings: yearTotalIncome - yearTotalExpenses
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
