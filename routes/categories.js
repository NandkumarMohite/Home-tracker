const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const requireEditAccess = require('../middleware/requireEditAccess');

router.get('/', async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true }).sort('name');
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requireEditAccess, async (req, res) => {
  try {
    const { name, type } = req.body;
    if (typeof name !== 'string' || !name.trim() || !type) return res.status(400).json({ error: 'Name and type required' });
    const category = await Category.create({ name: name.trim(), type });
    res.status(201).json(category);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'Category already exists' });
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', requireEditAccess, async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(category);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
