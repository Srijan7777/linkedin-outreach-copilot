import { randomDelay } from './utils.js';
import chalk from 'chalk';

export async function scrapeCompanyPeople(page, company, limit = 5, roleFilter = null) {
  const query = encodeURIComponent(company);
  // network=%5B%22F%22%5D = ["F"] = 1st degree connections only
  const url = `https://www.linkedin.com/search/results/people/?keywords=${query}&network=%5B%22F%22%5D&origin=FACETED_SEARCH`;

  console.log(chalk.gray(`\n🔍 Navigating to: ${url}`));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await randomDelay(3000, 5000);

  // Scroll a bit to trigger lazy loading
  await page.evaluate(() => window.scrollBy(0, 400));
  await randomDelay(1000, 2000);

  // Extract profiles directly in browser context — more resilient than Playwright selectors
  const profiles = await page.evaluate((company) => {
    const results = [];
    // Every profile card has an anchor pointing to linkedin.com/in/...
    const anchors = Array.from(document.querySelectorAll('a[href*="/in/"]'));

    const seen = new Set();

    for (const a of anchors) {
      // Clean URL — strip query params
      const url = a.href.split('?')[0];
      if (!url.includes('/in/') || seen.has(url)) continue;
      seen.add(url);

      // Walk up to find the card container
      const card = a.closest('li') || a.closest('div[class*="result"]') || a.parentElement;

      // Name: prefer aria-hidden spans inside the link (LinkedIn pattern)
      const nameEl = a.querySelector('span[aria-hidden="true"]') || a;
      const name = nameEl.innerText?.trim();
      if (!name || name.length < 2) continue;

      // Title: sibling element after the name link
      const titleEl = card?.querySelector(
        '[class*="subtitle"], [class*="primary-subtitle"], [class*="summary"], [class*="t-14"]'
      );
      const title = titleEl?.innerText?.trim() || '';

      results.push({ name, title, url, company });
    }

    return results;
  }, company);

  // Apply role filter if set
  const filtered = roleFilter
    ? profiles.filter(p => p.title.toLowerCase().includes(roleFilter.toLowerCase()))
    : profiles;

  const limited = filtered.slice(0, limit);
  limited.forEach(p => console.log(chalk.gray(`   + ${p.name} — ${p.title}`)));

  return limited;
}
