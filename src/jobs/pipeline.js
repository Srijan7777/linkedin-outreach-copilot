import chalk from 'chalk';
import ora from 'ora';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { fetchLinkedInJobs } from './fetcher.js';
import { scrapePortal } from './portalScraper.js';
import { filterJobs } from './filter.js';
import { saveJob } from '../data/db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export async function runPipeline(options = {}) {
  const { companies: companyNames, limit = 10, source = 'all' } = options;

  const allCompanies = JSON.parse(
    readFileSync(join(__dirname, '../../config/companies.json'), 'utf-8')
  );

  const companies = companyNames
    ? allCompanies.filter(c => companyNames.some(n => c.name.toLowerCase().includes(n.toLowerCase())))
    : allCompanies;

  if (companies.length === 0) {
    console.log(chalk.red('No matching companies in config/companies.json'));
    return [];
  }

  console.log(chalk.cyan(`\n🏭 Job Pipeline — ${companies.length} companies\n`));
  const allResults = [];

  for (const company of companies) {
    console.log(chalk.bold(`\n📦 ${company.name}`));

    // --- Source 1: LinkedIn via Apify ---
    if (source === 'all' || source === 'linkedin') {
      const spinner = ora(`  LinkedIn: searching...`).start();
      try {
        const linkedinJobs = await fetchLinkedInJobs(company.name, limit);
        const filtered = filterJobs(linkedinJobs);
        spinner.succeed(`  LinkedIn: ${linkedinJobs.length} found → ${filtered.length} match your profile`);

        let saved = 0;
        for (const job of filtered) {
          if (await saveJob(job)) saved++;
        }
        if (saved > 0) console.log(chalk.gray(`    💾 ${saved} new job(s) saved`));
        allResults.push(...filtered);
      } catch (err) {
        spinner.fail(`  LinkedIn: ${err.message}`);
      }
    }

    // --- Source 2: Career portal via Firecrawl ---
    if ((source === 'all' || source === 'portal') && company.careersUrl) {
      const spinner = ora(`  Portal: scraping ${company.careersUrl}...`).start();
      try {
        const portalJobs = await scrapePortal(company.name, company.careersUrl);
        const filtered = filterJobs(portalJobs);
        spinner.succeed(`  Portal: ${portalJobs.length} found → ${filtered.length} match your profile`);

        let saved = 0;
        for (const job of filtered) {
          if (await saveJob(job)) saved++;
        }
        if (saved > 0) console.log(chalk.gray(`    💾 ${saved} new job(s) saved`));
        allResults.push(...filtered);
      } catch (err) {
        spinner.fail(`  Portal: ${err.message}`);
      }
    }
  }

  console.log(chalk.cyan(`\n✅ Pipeline done: ${allResults.length} relevant jobs total\n`));
  return allResults;
}
