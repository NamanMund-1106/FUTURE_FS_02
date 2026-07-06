const express = require('express');
const router = express.Router();
const Lead = require('../models/Lead');
const protect = require('../middleware/authMiddleware');

// @route   GET /api/leads
// @desc    Get all leads
router.get('/', protect, async (req, res) => {
  try {
    const leads = await Lead.find().sort({ createdAt: -1 }); // newest first
    res.json(leads);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/leads/:id
// @desc    Get a single lead by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    res.json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/leads
// @desc    Create a new lead
router.post('/', protect, async (req, res) => {
  try {
    const { name, email, phone, source, status } = req.body;
    const newLead = new Lead({ name, email, phone, source, status });
    const savedLead = await newLead.save();
    res.status(201).json(savedLead);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @route   PUT /api/leads/:id
// @desc    Update a lead (e.g. change status, edit details)
router.put('/:id', protect, async (req, res) => {
  try {
    const updatedLead = await Lead.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true } // return updated doc, enforce schema rules
    );
    if (!updatedLead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    res.json(updatedLead);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @route   DELETE /api/leads/:id
// @desc    Delete a lead
router.delete('/:id', protect, async (req, res) => {
  try {
    const deletedLead = await Lead.findByIdAndDelete(req.params.id);
    if (!deletedLead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    res.json({ message: 'Lead deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/leads/:id/notes
// @desc    Add a follow-up note to a lead
router.post('/:id/notes', protect, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    lead.notes.push({ text: req.body.text });
    const updatedLead = await lead.save();
    res.status(201).json(updatedLead);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;