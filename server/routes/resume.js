const express = require('express');
const router  = express.Router();
const protect = require('../middleware/auth');
const Resume  = require('../models/Resume');

// All resume routes require authentication
router.use(protect);

// ── GET /api/resume ───────────────────────────────────────────────────────────
// Fetch the current user's resume (or empty shell if not yet created)
router.get('/', async (req, res) => {
  try {
    let resume = await Resume.findOne({ user: req.user.id });

    // Auto-create an empty resume on first access
    if (!resume) {
      resume = await Resume.create({
        user:  req.user.id,
        name:  req.user.name,
        email: req.user.email,
      });
    }

    res.json({ success: true, resume });
  } catch (err) {
    console.error('[resume GET]', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── PUT /api/resume ───────────────────────────────────────────────────────────
// Create or fully update the user's resume
router.put('/', async (req, res) => {
  try {
    const resume = await Resume.findOneAndUpdate(
      { user: req.user.id },
      { ...req.body, user: req.user.id },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ success: true, message: 'Resume saved', resume });
  } catch (err) {
    console.error('[resume PUT]', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── PATCH /api/resume/section ─────────────────────────────────────────────────
// Update only a specific section (e.g. just "skills" or just "projects")
// Body: { section: 'skills', data: { frontend: ['React','HTML'] } }
router.patch('/section', async (req, res) => {
  const { section, data } = req.body;

  const allowedSections = [
    'summary', 'skills', 'experience', 'education',
    'projects', 'certifications', 'name', 'email',
    'phone', 'location', 'linkedin', 'github',
  ];

  if (!allowedSections.includes(section)) {
    return res.status(400).json({ success: false, message: `Invalid section: ${section}` });
  }

  try {
    const resume = await Resume.findOneAndUpdate(
      { user: req.user.id },
      { $set: { [section]: data } },
      { new: true, upsert: true }
    );
    res.json({ success: true, message: `${section} updated`, resume });
  } catch (err) {
    console.error('[resume PATCH]', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── DELETE /api/resume ────────────────────────────────────────────────────────
// Delete the user's entire resume (reset to blank)
router.delete('/', async (req, res) => {
  try {
    await Resume.findOneAndDelete({ user: req.user.id });
    res.json({ success: true, message: 'Resume deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
