const axios   = require('axios');
const cheerio = require('cheerio');

// ── Naukri scraper ────────────────────────────────────────────────────────────
async function scrapeNaukri(role, location = '') {
  const query = encodeURIComponent(role);
  const loc   = encodeURIComponent(location);
  const url   = `https://www.naukri.com/${query.toLowerCase().replace(/%20/g, '-')}-jobs${loc ? `-in-${loc.toLowerCase()}` : ''}`;

  try {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      timeout: 20000,
    });

    const $    = cheerio.load(data);
    const jobs = [];

    // Naukri job cards use class "jobTuple"
    $('.jobTuple, .job-container, article.jobTupleHeader').each((_i, el) => {
      const title   = $(el).find('.title, .jobTitle, h2 a').first().text().trim();
      const company = $(el).find('.companyInfo span, .comp-name').first().text().trim();
      const loc     = $(el).find('.location span, .loc').first().text().trim();
      const link    = $(el).find('a.title, a.jobTitle, h2 a').first().attr('href') || '';

      if (title && company) {
        jobs.push({
          title,
          company,
          location: loc,
          jobUrl:   link.startsWith('http') ? link : `https://www.naukri.com${link}`,
          source:   'Naukri',
        });
      }
    });

    console.log(`[Naukri] Found ${jobs.length} jobs for "${role}"`);
    return jobs;
  } catch (err) {
    console.error('[Naukri scraper error]', err.message);
    return [];
  }
}

// ── Indeed scraper (India) ────────────────────────────────────────────────────
async function scrapeIndeed(role, location = '') {
  const q   = encodeURIComponent(role);
  const l   = encodeURIComponent(location || 'India');
  const url = `https://in.indeed.com/jobs?q=${q}&l=${l}`;

  try {
    const { data } = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' },
      timeout: 20000,
    });

    const $    = cheerio.load(data);
    const jobs = [];

    $('.job_seen_beacon, .jobsearch-SerpJobCard, .tapItem').each((_i, el) => {
      const title   = $(el).find('h2.jobTitle span, .title a').first().text().trim();
      const company = $(el).find('.companyName, .company').first().text().trim();
      const loc     = $(el).find('.companyLocation, .location').first().text().trim();
      const id      = $(el).attr('data-jk') || '';

      if (title && company) {
        jobs.push({
          title,
          company,
          location: loc,
          jobUrl:   `https://in.indeed.com/viewjob?jk=${id}`,
          source:   'Indeed',
        });
      }
    });

    console.log(`[Indeed] Found ${jobs.length} jobs for "${role}"`);
    return jobs;
  } catch (err) {
    console.error('[Indeed scraper error]', err.message);
    return [];
  }
}

// ── LinkedIn (public search, no login) ────────────────────────────────────────
async function scrapeLinkedIn(role, location = 'India') {
  const keywords = encodeURIComponent(role);
  const loc      = encodeURIComponent(location);
  const url      = `https://www.linkedin.com/jobs/search?keywords=${keywords}&location=${loc}&f_TPR=r86400`;

  try {
    const { data } = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
      timeout: 20000,
    });

    const $    = cheerio.load(data);
    const jobs = [];

    $('.jobs-search__results-list li, .base-card').each((_i, el) => {
      const title   = $(el).find('.base-search-card__title, h3').first().text().trim();
      const company = $(el).find('.base-search-card__subtitle, h4').first().text().trim();
      const loc     = $(el).find('.job-search-card__location, .base-search-card__metadata').first().text().trim();
      const link    = $(el).find('a.base-card__full-link, a').first().attr('href') || '';

      if (title && company) {
        jobs.push({
          title,
          company,
          location: loc,
          jobUrl:   link.split('?')[0], // clean URL
          source:   'LinkedIn',
        });
      }
    });

    console.log(`[LinkedIn] Found ${jobs.length} jobs for "${role}"`);
    return jobs;
  } catch (err) {
    console.error('[LinkedIn scraper error]', err.message);
    return [];
  }
}

// ── Main export — scrapes all boards and merges results ───────────────────────
async function scrapeJobs(role = 'Web Developer', location = '') {
  // Run all scrapers in parallel for speed
  const [naukri, indeed, linkedin] = await Promise.all([
    scrapeNaukri(role, location),
    scrapeIndeed(role, location),
    scrapeLinkedIn(role, location || 'India'),
  ]);

  const all = [...naukri, ...indeed, ...linkedin];

  // De-duplicate by URL
  const seen = new Set();
  const unique = all.filter((job) => {
    if (seen.has(job.jobUrl)) return false;
    seen.add(job.jobUrl);
    return true;
  });

  console.log(`[scrapeJobs] Total unique jobs: ${unique.length}`);
  return unique;
}

module.exports = { scrapeJobs, scrapeNaukri, scrapeIndeed, scrapeLinkedIn };
