import 'dotenv/config';

const APIFY_TOKEN = process.env.APIFY_TOKEN;

// Use the search scraper (different actor) which accepts keywords
const SEARCH_ACTOR = 'curious_coder~linkedin-jobs-search-scraper';

/**
 * Fetch jobs from LinkedIn via Apify keyword search.
 */
export async function fetchLinkedInJobs(company, limit = 10) {
  if (!APIFY_TOKEN) throw new Error('APIFY_TOKEN not set in .env');

  const input = {
    includeKeyword: `${company} software engineer`,
    locationName: 'India',
    datePosted: 'week',
    jobType: 'FULLTIME',
    pagesToFetch: Math.ceil(limit / 10)
  };

  const url = `https://api.apify.com/v2/acts/${SEARCH_ACTOR}/run-sync-get-dataset-items?token=${APIFY_TOKEN}&memory=256`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(120000)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apify ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = await res.json();

  return data.slice(0, limit).map(job => ({
    title: job.job_title || '',
    company: job.company_name || company,
    location: job.location || '',
    url: job.URL || '',
    salary: job.salary || null,
    date: job.date || null,
    description: job.description || '',
    source: 'linkedin'
  }));
}

/**
 * Fetch jobs from a company careers page URL.
 * Uses direct HTTP fetch + simple HTML extraction.
 * For JS-heavy pages, pass through Firecrawl instead.
 */
export async function fetchPortalJobs(company, careersUrl) {
  // This is a placeholder — will be replaced by firecrawl or manual URLs
  // For now, return empty so pipeline doesn't break
  return [];
}
