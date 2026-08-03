# Home Expense Tracker

A personal expense tracker built with Node.js, Express, and MongoDB — based on your spreadsheet data.

## Features
- **Single entry point**: Select category → add expense → auto-reflects in current month
- **Dashboard**: Shows all categories with Actual vs Target vs Remaining
- **Monthly targets**: Edit target for any category, any month
- **Income tracking**: Track salary, splits (Handumar, Rajnandini, Daba, Papa)
- **History**: View/delete past entries with category filter
- **Persistent data**: MongoDB ensures no data loss

## Prerequisites
- Node.js (v16+)
- MongoDB (running locally or Atlas connection string)

## Setup

```bash
# Install dependencies
npm install

# Make sure MongoDB is running, then seed initial data
npm run seed

# Start the server
npm start
```

Open http://localhost:3000

## Development
```bash
npm run dev
```

## Categories (pre-loaded)
- Rent, EMI, Recharge (Mobile/Internet) — Fixed
- Gym Fees, GYM Protein, Gym Diest, Diet (Food & Nutrition), Petrol, Traveling (Raj), Netflix OTT — Variable
- Home Shopping — Home Purchase
- Outside Food/Mutton/Home Travel — Dinner
- Doctor Medical — DX
- Travling (Long Travel) — Long Travel
- ETC (Extra/Misc) — Buffer
- Regular day Kirana — New Shop
- Rajnandini Money — Savings/Buffer
- Month End Exp — Random
