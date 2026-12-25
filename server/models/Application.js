const mongoose = require('mongoose');

const ApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ── Job details ────────────────────────────────────────────────────────
    jobTitle:   { type: String, required: true },
    company:    { type: String, required: true },
    location:   { type: String, default: '' },
    jobUrl:     { type: String, required: true },
    source:     {
      type: String,
      enum: ['LinkedIn', 'Indeed', 'Naukri', 'Manual', 'Other'],
      default: 'Manual',
    },
    salary:     { type: String, default: 'Not disclosed' },
    jobType:    {
      type: String,
      enum: ['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'],
      default: 'Full-time',
    },

    // ── Application status ─────────────────────────────────────────────────
   status: {
    type: String,
    enum: [
        'Saved',
        'Applied',
        'Manual Review',
        'Failed',
        'In Review',
        'Interview',
        'Offered',
        'Rejected'
    ],
    default: 'Saved'
},

    // ── Automation metadata ────────────────────────────────────────────────
    appliedVia:       { type: String, enum: ['Auto', 'Manual'], default: 'Manual' },
    screenshotPath:   { type: String, default: '' },
    notes:            { type: String, default: '' },
    appliedAt:        { type: Date },
    followUpDate:     { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Application', ApplicationSchema);
