const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // select: false means password is NOT returned by default in queries
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },

    // ── Job-search profile ─────────────────────────────────────────────────
    profile: {
      phone:       { type: String, default: '' },
      location:    { type: String, default: '' },
      linkedin:    { type: String, default: '' },
      github:      { type: String, default: '' },
      portfolio:   { type: String, default: '' },
      jobRole:     { type: String, default: 'Web Developer' },
      skills:      { type: [String], default: [] },
      resumePath:  { type: String, default: '' }, // path to uploaded PDF
    },

    // ── Auto-apply toggle ──────────────────────────────────────────────────
    autoApplyEnabled: {
      type: Boolean,
      default: false,
    },

    // ── References ─────────────────────────────────────────────────────────
    appliedJobs: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'Application' }
    ],
  },
  { timestamps: true },
  
);

module.exports = mongoose.model('User', UserSchema);
