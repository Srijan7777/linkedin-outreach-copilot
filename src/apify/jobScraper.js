import 'dotenv/config';

const ACTOR_ID = 'hKByXkMQaC5Qt9UMN';
const APIFY_TOKEN = process.env.APIFY_TOKEN;

/**
 * Fetch jobs via Apify.
 * Supports two modes:
 *  1. Direct LinkedIn URL  → paste any linkedin.com/jobs/search URL
 *  2. Keyword search       → keyword + location + filters
 */
export async function fetchJobs({ linkedinUrl, keyword, location, datePosted, jobType, limit = 20 }) {
  if (!APIFY_TOKEN) {
    throw new Error('APIFY_TOKEN not set in .env — get a free token at https://apify.com');
  }

  let input;

  if (linkedinUrl) {
    // Mode 1: direct URL — actor accepts startUrls array
    input = {
      startUrls: [{ url: linkedinUrl }],
      pagesToFetch: Math.ceil(limit / 10)
    };
  } else {
    // Mode 2: keyword search
    input = {
      includeKeyword: keyword,
      ...(location && { locationName: location }),
      ...(datePosted && { datePosted }),
      ...(jobType && { jobType }),
      pagesToFetch: Math.ceil(limit / 10)
    };
  }

  const apiUrl = `https://api.apify.com/v2/acts/${ACTOR_ID}/run-sync-get-dataset-items?token=${APIFY_TOKEN}&memory=256`;

  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(120000)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apify error ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data.slice(0, limit);
}
