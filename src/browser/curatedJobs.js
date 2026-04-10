import { launchBrowser, closeBrowser } from './browser.js';
import { randomDelay } from './utils.js';
import chalk from 'chalk';

/**
 * Scrapes LinkedIn's personalized "Jobs for you" feed using your saved session.
 * Navigates to linkedin.com/jobs/collections/recommended/
 */
export async function fetchCuratedJobs(limit = 20) {
  console.log(chalk.gray('\n🔐 Opening browser with your LinkedIn session...'));
  const { context, page } = await launchBrowser();

  const jobs = [];

  try {
    await page.goto('https://www.linkedin.com/jobs/collections/recommended/', {
      waitUntil: 'domcontentloaded'
    });
    await randomDelay(3000, 4000);

    // Scroll to load more jobs
    let lastCount = 0;
    for (let i = 0; i < 5; i++) {
      await page.evaluate(() => window.scrollBy(0, 800));
      await randomDelay(1500, 2500);
      const count = await page.$$eval('a[href*="/jobs/view/"]', els => els.length);
      if (count >= limit || count === lastCount) break;
      lastCount = count;
    }

    // Extract jobs from the page
    const extracted = await page.evaluate(() => {
      const seen = new Set();
      const results = [];

      document.querySelectorAll('a[href*="/jobs/view/"]').forEach(a => {
        const url = a.href.split('?')[0];
        if (seen.has(url)) return;
        seen.add(url);

        // Walk up to find the job card container
        const card = a.closest('li') || a.closest('[class*="job-card"]') || a.parentElement;

        const title = card?.querySelector(
          '[class*="job-card-list__title"], [class*="job-card__title"], strong, h3'
        )?.innerText?.trim() || a.innerText?.trim() || '';

        const company = card?.querySelector(
          '[class*="job-card__company"], [class*="subtitle"], [class*="t-14"]'
        )?.innerText?.trim() || '';

        const location = card?.querySelector(
          '[class*="job-card__location"], [class*="t-black--light"]'
        )?.innerText?.trim() || '';

        if (!title) return;
        results.push({ job_title: title, company_name: company, location, URL: url, date: null, source: 'curated' });
      });

      return results;
    });

    jobs.push(...extracted.slice(0, limit));
    console.log(chalk.green(`✅ Found ${jobs.length} curated jobs from your LinkedIn feed`));

  } finally {
    await closeBrowser(context);
  }

  return jobs;
}
