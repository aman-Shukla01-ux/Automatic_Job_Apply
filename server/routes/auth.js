const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

const User    = require('../models/User');
const protect = require('../middleware/auth');

// ── Helper: sign and return a JWT ─────────────────────────────────────────────
const sendToken = (user, statusCode, res) => {
  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  res.status(statusCode).json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email },
  });
};

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password min 6 characters'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const { name, email, password } = req.body;
    try {
      if (await User.findOne({ email }))
        return res.status(400).json({ success: false, message: 'Email already registered' });

      const salt   = await bcrypt.genSalt(12);
      const hashed = await bcrypt.hash(password, salt);
      const user   = await User.create({ name, email, password: hashed });

      sendToken(user, 201, res);
    } catch (err) {
      console.error('[register]', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const { email, password } = req.body;
    try {
      const user = await User.findOne({ email }).select('+password');
      if (!user || !(await bcrypt.compare(password, user.password)))
        return res.status(401).json({ success: false, message: 'Invalid email or password' });

      sendToken(user, 200, res);
    } catch (err) {
      console.error('[login]', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// ── GET /api/auth/me  (protected) ─────────────────────────────────────────────
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── PUT /api/auth/profile  (protected) ────────────────────────────────────────
router.put('/profile', protect, async (req, res) => {
  try {
    const updated = await User.findByIdAndUpdate(
      req.user.id,
      { profile: req.body.profile },
      { new: true, runValidators: true }
    ).select('-password');
    res.json({ success: true, user: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── PUT /api/auth/change-password  (protected) ────────────────────────────────
router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password min 6 chars'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const { currentPassword, newPassword } = req.body;
    try {
      const user = await User.findById(req.user.id).select('+password');
      if (!(await bcrypt.compare(currentPassword, user.password)))
        return res.status(401).json({ success: false, message: 'Current password is incorrect' });

      user.password = await bcrypt.hash(newPassword, await bcrypt.genSalt(12));
      await user.save();
      res.json({ success: true, message: 'Password updated successfully' });
    } catch (err) {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// ── POST /api/auth/logout  (protected) ────────────────────────────────────────
router.post('/logout', protect, (_req, res) => {
  res.json({ success: true, message: 'Logged out — please delete your token on the client' });
});

module.exports = router;
