require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Target = require('../models/Target');
const Income = require('../models/Income');
const Expense = require('../models/Expense');

const categories = [
  { name: 'Rent', type: 'Fixed Expense' },
  { name: 'EMI', type: 'Fixed Expense' },
  { name: 'Recharge (Mobile/Internet)', type: 'Fixed Expense' },
  { name: 'Gym Fees', type: 'Variable Expense' },
  { name: 'GYM Protein', type: 'Variable Expense' },
  { name: 'Gym Diest', type: 'Variable Expense' },
  { name: 'Diet (Food & Nutrition)', type: 'Variable Expense' },
  { name: 'Petrol', type: 'Variable Expense' },
  { name: 'Traveling (Raj)', type: 'Variable Expense' },
  { name: 'Home Shopping', type: 'Home Purchase' },
  { name: 'Netflix OTT', type: 'Variable Expense' },
  { name: 'Outside Food/Mutton/Home Travel', type: 'Dinner' },
  { name: 'Doctor Medical', type: 'DX' },
  { name: 'Travling (Long Travel)', type: 'Long Travel' },
  { name: 'ETC (Extra/Misc)', type: 'Buffer' },
  { name: 'Regular day Kirana', type: 'New Shop' },
  { name: 'Rajnandini Money', type: 'Savings/Buffer' },
  { name: 'Month End Exp', type: 'Random' }
];

// Historical expenses from spreadsheet: [Jan, Feb, Mar, Apr, May, Jun, Jul, Aug(till date)]
const historicalExpenses = {
  'Rent':                         [0, 12950, 13448, 13068, 13069, 12732, 12876, 0],
  'EMI':                          [7500, 5158, 8926, 6246, 15000, 11627, 7000, 5845],
  'Recharge (Mobile/Internet)':   [650, 303, 300, 700, 701, 700, 700, 300],
  'Gym Fees':                     [3000, 0, 3000, 0, 0, 0, 3000, 0],
  'GYM Protein':                  [0, 4000, 0, 0, 0, 0, 0, 0],
  'Gym Diest':                    [0, 0, 2500, 0, 0, 0, 8660, 1586],
  'Diet (Food & Nutrition)':      [10000, 2100, 4000, 6000, 6001, 6000, 1000, 1000],
  'Petrol':                       [1500, 0, 1500, 1500, 1501, 1500, 1500, 250],
  'Traveling (Raj)':              [1000, 1800, 2236, 2000, 2001, 2000, 2000, 500],
  'Home Shopping':                [3500, 0, 0, 1000, 1001, 0, 0, 0],
  'Netflix OTT':                  [0, 199, 199, 199, 200, 199, 199, 199],
  'Outside Food/Mutton/Home Travel': [6000, 3333, 1000, 2000, 1000, 2000, 2000, 0],
  'Doctor Medical':               [0, 0, 0, 500, 501, 500, 500, 0],
  'Travling (Long Travel)':       [0, 0, 1282, 1000, 1001, 2000, 0, 0],
  'ETC (Extra/Misc)':             [4000, 0, 160, 1000, 1001, 1000, 10965, 329],
  'Regular day Kirana':           [0, 0, 157, 500, 501, 500, 500, 0],
  'Rajnandini Money':             [0, 0, 2000, 2000, 2001, 0, 2500, 999],
  'Month End Exp':                [0, 0, 4000, 2500, 5000, 0, 2000, 0]
};

const defaultTargets = {
  'Rent': 13501,
  'EMI': 5845,
  'Recharge (Mobile/Internet)': 1288,
  'Gym Fees': 3000,
  'GYM Protein': 0,
  'Gym Diest': 8661,
  'Diet (Food & Nutrition)': 1000,
  'Petrol': 1500,
  'Traveling (Raj)': 2000,
  'Home Shopping': 0,
  'Netflix OTT': 199,
  'Outside Food/Mutton/Home Travel': 493,
  'Doctor Medical': 1001,
  'Travling (Long Travel)': 0,
  'ETC (Extra/Misc)': 3500,
  'Regular day Kirana': 0,
  'Rajnandini Money': 0,
  'Month End Exp': 0
};

// Income from the spreadsheet bottom table
const incomeData = [
  // 2025 - Baba tips (₹6000 × 3)
  { month: 10, year: 2025, expectedSalary: 0, receivedSalary: 0, handumar: 0, rajnandini: 0, baba: 6000, papa: 0, papaMoneyGiven: 0, status: true, notes: 'Baba tip' },
  { month: 11, year: 2025, expectedSalary: 0, receivedSalary: 0, handumar: 0, rajnandini: 0, baba: 6000, papa: 0, papaMoneyGiven: 0, status: true, notes: 'Baba tip' },
  { month: 12, year: 2025, expectedSalary: 0, receivedSalary: 0, handumar: 0, rajnandini: 0, baba: 6000, papa: 0, papaMoneyGiven: 0, status: true, notes: 'Baba tip' },
  // 2026
  { month: 1, year: 2026, expectedSalary: 79000, receivedSalary: 58000, handumar: 49000, rajnandini: 9000, baba: 18000, papa: 1500, papaMoneyGiven: 0, status: true, notes: 'Regular Monthly Pay' },
  { month: 2, year: 2026, expectedSalary: 79000, receivedSalary: 63297, handumar: 48287, rajnandini: 15000, baba: 12000, papa: 18000, papaMoneyGiven: 0, status: true, notes: 'Monthly Credit' },
  { month: 3, year: 2026, expectedSalary: 79000, receivedSalary: 76123, handumar: 40923, rajnandini: 27200, baba: 12000, papa: 26000, papaMoneyGiven: 4000, status: true, notes: 'Regular Monthly Pay' },
  { month: 4, year: 2026, expectedSalary: 79000, receivedSalary: 78396, handumar: 50398, rajnandini: 28000, baba: 12000, papa: 26000, papaMoneyGiven: 0, status: true, notes: 'Regular Monthly Pay' },
  { month: 5, year: 2026, expectedSalary: 79000, receivedSalary: 76298, handumar: 48298, rajnandini: 28000, baba: 12000, papa: 0, papaMoneyGiven: 0, status: true, notes: 'Regular Monthly Pay' },
  { month: 6, year: 2026, expectedSalary: 79001, receivedSalary: 75298, handumar: 48298, rajnandini: 27000, baba: 12000, papa: 20000, papaMoneyGiven: 6000, status: true, notes: 'Regular Monthly Pay' },
  { month: 7, year: 2026, expectedSalary: 79000, receivedSalary: 109400, handumar: 82000, rajnandini: 27400, baba: 12000, papa: 45000, papaMoneyGiven: 3000, status: true, notes: 'Regular Monthly Pay' },
  { month: 8, year: 2026, expectedSalary: 79001, receivedSalary: 65043, handumar: 65043, rajnandini: 0, baba: 0, papa: 40000, papaMoneyGiven: 0, status: true, notes: '' }
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // Seed categories
  for (const cat of categories) {
    await Category.findOneAndUpdate({ name: cat.name }, cat, { upsert: true, new: true });
  }
  console.log('Categories seeded');

  const catDocs = await Category.find({});
  const catMap = {};
  catDocs.forEach(c => { catMap[c.name] = c._id; });

  // Clear old imported expenses and re-seed with correct data
  await Expense.deleteMany({ note: 'Imported from spreadsheet' });

  // Seed historical expenses (Jan-Aug 2026)
  for (const [catName, monthlyAmounts] of Object.entries(historicalExpenses)) {
    if (!catMap[catName]) continue;
    for (let m = 0; m < monthlyAmounts.length; m++) {
      const amount = monthlyAmounts[m];
      if (amount <= 0) continue;
      const month = m + 1;
      const year = 2026;
      await Expense.create({
        category: catMap[catName],
        amount,
        month,
        year,
        note: 'Imported from spreadsheet',
        date: new Date(year, month - 1, 15)
      });
    }
  }
  console.log('Historical expenses seeded (Jan-Aug 2026)');

  // Seed targets for all months Jan-Aug 2026
  for (let month = 1; month <= 8; month++) {
    for (const [name, amount] of Object.entries(defaultTargets)) {
      if (catMap[name]) {
        await Target.findOneAndUpdate(
          { category: catMap[name], month, year: 2026 },
          { amount },
          { upsert: true }
        );
      }
    }
  }
  console.log('Targets seeded for all months (Jan-Aug 2026)');

  // Seed income data
  for (const inc of incomeData) {
    await Income.findOneAndUpdate(
      { month: inc.month, year: inc.year },
      inc,
      { upsert: true }
    );
  }
  console.log('Income data seeded (Jan-Aug 2026)');

  await mongoose.disconnect();
  console.log('Done! All historical data preserved.');
}

seed().catch(err => { console.error(err); process.exit(1); });
