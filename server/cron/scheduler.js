const cron        = require('node-cron');
const User        = require('../models/User');
const Application = require('../models/Application');
const { scrapeJobs }  = require('../automation/scraper');
const { applyToJob }  = require('../automation/autoApply');

const MAX_PER_RUN = parseInt(process.env.MAX_APPLY_PER_RUN || '5', 10);

// ── Core job runner ───────────────────────────────────────────────────────────
async function runAutoApply() {
  console.log(`\n[Cron] Starting auto-apply run at ${new Date().toISOString()}`);

  // Find all users who have opted in to auto-apply
  const users = await User.find({ autoApplyEnabled: true });
  console.log(`[Cron] ${users.length} user(s) with auto-apply enabled`);

  for (const user of users) {
    console.log(`[Cron] Processing user: ${user.email}`);

    try {
      // Scrape fresh jobs matching this user's target role
      const jobs = await scrapeJobs(
        user.profile.jobRole || 'Web Developer',
        user.profile.location || 'India'
      );

      // Skip jobs already in this user's application list
      const existingUrls = new Set(
        (await Application.find({ user: user._id }).select('jobUrl')).map((a) => a.jobUrl)
      );

      const newJobs = jobs
        .filter((j) => !existingUrls.has(j.jobUrl))
        .slice(0, MAX_PER_RUN);

      console.log(`[Cron] ${newJobs.length} new jobs to apply for ${user.email}`);

      for (const job of newJobs) {
        // Small delay between applications to look human
        await sleep(3000 + Math.random() * 4000);

        const result = await applyToJob(job.jobUrl, user.profile);

        // Always record the attempt
        await Application.create({
          user:      user._id,
          jobTitle:  job.title   || 'Unknown',
          company:   job.company || 'Unknown',
          location:  job.location,
          jobUrl:    job.jobUrl,
          source:    job.source  || 'Other',
          appliedVia:'Auto',
          status:    result.success ? 'Applied' : 'Saved',
          appliedAt: result.success ? new Date() : undefined,
          notes:     result.success
            ? 'Auto-applied by scheduler'
            : `Scheduler failed: ${result.error}`,
          screenshotPath: result.screenshot || '',
        });

        console.log(
          `[Cron] ${result.success ? 'APPLIED' : 'FAILED'} → ${job.title} at ${job.company}`
        );
      }

    } catch (err) {
      console.error(`[Cron] Error processing user ${user.email}:`, err.message);
    }
  }

  console.log(`[Cron] Run complete at ${new Date().toISOString()}\n`);
}

// ── Schedule ──────────────────────────────────────────────────────────────────
// Default: every 6 hours ("0 */6 * * *")
// Override via CRON_SCHEDULE in .env
const schedule = process.env.CRON_SCHEDULE || '0 */6 * * *';

cron.schedule(schedule, runAutoApply, {
  timezone: 'Asia/Kolkata', // IST
});

console.log(`[Cron] Auto-apply scheduler started. Schedule: "${schedule}"`);

// ── Utility ───────────────────────────────────────────────────────────────────
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Export so it can be triggered manually from a route if needed
module.exports = { runAutoApply };
