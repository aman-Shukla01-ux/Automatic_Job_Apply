const mongoose = require('mongoose');

const ResumeSchema = new mongoose.Schema(
  {
    // Each resume belongs to one user
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // one resume document per user (update, don't duplicate)
    },

    // ── Personal info ──────────────────────────────────────────────────────
    name:     { type: String, default: '' },
    email:    { type: String, default: '' },
    phone:    { type: String, default: '' },
    location: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    github:   { type: String, default: '' },

    // ── Resume sections ────────────────────────────────────────────────────
    summary: { type: String, default: '' },

    skills: {
      frontend:  { type: [String], default: [] },
      backend:   { type: [String], default: [] },
      database:  { type: [String], default: [] },
      tools:     { type: [String], default: [] },
      softSkills:{ type: [String], default: [] },
    },

    experience: [
      {
        company:     { type: String },
        role:        { type: String },
        startDate:   { type: String },
        endDate:     { type: String },
        current:     { type: Boolean, default: false },
        description: { type: String },
      }
    ],

    education: [
      {
        institution: { type: String },
        degree:      { type: String },
        field:       { type: String },
        startYear:   { type: String },
        endYear:     { type: String },
        grade:       { type: String },
      }
    ],

    projects: [
      {
        title:       { type: String },
        description: { type: String },
        techStack:   { type: [String], default: [] },
        link:        { type: String },
      }
    ],

    certifications: [
      {
        name:     { type: String },
        issuer:   { type: String },
        year:     { type: String },
      }
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Resume', ResumeSchema);
