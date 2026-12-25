const express     = require('express');
const router      = express.Router();
const protect     = require('../middleware/auth');
const Application = require('../models/Application');
const User        = require('../models/User');
const { scrapeJobs }   = require('../automation/scraper');
const { applyToJob }   = require('../automation/autoApply');

router.use(protect);

// ── GET /api/jobs/search?role=Web+Developer&location=Raipur ──────────────────
// Scrape live job listings from multiple boards
router.get('/search', async (req, res) => {
  const { role = 'Web Developer', location = '' } = req.query;
  try {
    const jobs = await scrapeJobs(role, location);
    res.json({ success: true, count: jobs.length, jobs });
  } catch (err) {
    console.error('[jobs search]', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch jobs' });
  }
});

// ── GET /api/jobs/applications ────────────────────────────────────────────────
// All applications logged by this user
router.get('/applications', async (req, res) => {
  try {
    const { status, source } = req.query;
    const filter = { user: req.user.id };
    if (status) filter.status = status;
    if (source) filter.source = source;

    const apps = await Application.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: apps.length, applications: apps });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── POST /api/jobs/applications ───────────────────────────────────────────────
// Manually log a job application
router.post('/applications', async (req, res) => {
  try {
    const app = await Application.create({ ...req.body, user: req.user.id });

    // Link to user's appliedJobs array
    await User.findByIdAndUpdate(req.user.id, { $push: { appliedJobs: app._id } });

    res.status(201).json({ success: true, message: 'Application saved', application: app });
  } catch (err) {
    console.error('[application POST]', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── PUT /api/jobs/applications/:id ────────────────────────────────────────────
// Update status, notes, follow-up date etc.
router.put('/applications/:id', async (req, res) => {
  try {
    const app = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      { new: true }
    );
    if (!app) return res.status(404).json({ success: false, message: 'Application not found' });
    res.json({ success: true, application: app });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── DELETE /api/jobs/applications/:id ─────────────────────────────────────────
router.delete('/applications/:id', async (req, res) => {
  try {
    const app = await Application.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!app) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, message: 'Application deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── POST /api/jobs/auto-apply ─────────────────────────────────────────────────
// Trigger auto-apply for a single job URL immediately
// Body: { jobUrl, jobTitle, company, source }
router.post('/auto-apply', async (req, res) => {
  const { jobUrl, jobTitle, company, source } = req.body;
  if (!jobUrl) return res.status(400).json({ success: false, message: 'jobUrl is required' });

  try {
    const user   = await User.findById(req.user.id);
    const result = await applyToJob(jobUrl, user.profile);

    // Log the application regardless of outcome
    const app = await Application.create({
      user:      req.user.id,
      jobTitle:  jobTitle || 'Unknown',
      company:   company  || 'Unknown',
      jobUrl,
      source:    source   || 'Other',
      appliedVia:'Auto',
      status:    result.success ? 'Applied' : 'Saved',
      appliedAt: result.success ? new Date() : undefined,
      notes:     result.success ? 'Auto-applied successfully' : `Failed: ${result.error}`,
      screenshotPath: result.screenshot || '',
    });

    await User.findByIdAndUpdate(req.user.id, { $push: { appliedJobs: app._id } });

    res.json({ success: result.success, message: result.success ? 'Applied!' : 'Apply failed', application: app });
  } catch (err) {
    console.error('[auto-apply]', err.message);
    res.status(500).json({ success: false, message: 'Auto-apply failed' });
  }
});

// ── GET /api/jobs/stats ───────────────────────────────────────────────────────
// Dashboard summary stats
router.get('/stats', async (req, res) => {
  try {
    const [total, applied, interviews, offered, rejected] = await Promise.all([
      Application.countDocuments({ user: req.user.id }),
      Application.countDocuments({ user: req.user.id, status: 'Applied' }),
      Application.countDocuments({ user: req.user.id, status: 'Interview' }),
      Application.countDocuments({ user: req.user.id, status: 'Offered' }),
      Application.countDocuments({ user: req.user.id, status: 'Rejected' }),
    ]);
    res.json({ success: true, stats: { total, applied, interviews, offered, rejected } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
