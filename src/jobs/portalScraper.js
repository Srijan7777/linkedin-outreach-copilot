import chalk from 'chalk';
import { execSync } from 'child_process';
import { readFileSync, existsSync, mkdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const cacheDir = join(__dirname, '../../.firecrawl');
mkdirSync(cacheDir, { recursive: true });

/**
 * Check if cached file exists and was scraped today.
 */
function isCacheValid(filePath) {
  if (!existsSync(filePath)) return false;
  const stat = statSync(filePath);
  const fileDate = new Date(stat.mtime).toDateString();
  const today = new Date().toDateString();
  return fileDate === today;
}

/**
 * Scrape a careers page using Firecrawl CLI.
 * Uses file-based cache — skips Firecrawl if already scraped today.
 */
export async function scrapePortal(company, careersUrl) {
  const slug = company.toLowerCase().replace(/\s+/g, '-');
  const outFile = join(cacheDir, `${slug}-careers.md`);

  // Cache hit — already scraped today, 0 credits used
  if (isCacheValid(outFile)) {
    console.log(chalk.gray(`   ♻️  Using today's cache for ${company} (0 credits)`));
    const content = readFileSync(outFile, 'utf-8');
    return parseJobsFromMarkdown(content, company, careersUrl);
  }

  console.log(chalk.gray(`   Scraping ${careersUrl}...`));

  try {
    execSync(
      `firecrawl scrape "${careersUrl}" --only-main-content -o "${outFile}"`,
      { timeout: 60000, stdio: 'pipe' }
    );
  } catch (err) {
    throw new Error(`Firecrawl failed: ${err.message.slice(0, 200)}`);
  }

  if (!existsSync(outFile)) {
    throw new Error('Firecrawl produced no output');
  }

  const content = readFileSync(outFile, 'utf-8');
  return parseJobsFromMarkdown(content, company, careersUrl);
}

/**
 * Parse job cards from scraped markdown.
 * Handles common career page patterns:
 *   ### [Job Title](url)
 *   Location info
 *   Description / qualifications
 */
function parseJobsFromMarkdown(content, company, baseUrl) {
  const jobs = [];
  const lines = content.split('\n');
  const seen = new Set();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Match heading with link: ### [Title](url)
    const headingMatch = line.match(/^#{1,4}\s*\[([^\]]+)\]\(([^)]+)\)/);
    if (headingMatch) {
      const title = headingMatch[1].trim();
      let url = headingMatch[2].trim();

      if (!isJobTitle(title)) continue;
      if (seen.has(url)) continue;
      seen.add(url);

      // Make URL absolute
      if (url.startsWith('/')) {
        try { url = new URL(url, baseUrl).href; } catch {}
      }

      // Collect description: everything until next heading or "Read more"
      const descLines = [];
      let location = '';
      let date = '';

      for (let j = i + 1; j < Math.min(i + 30, lines.length); j++) {
        const nextLine = lines[j];
        // Stop at next job heading
        if (nextLine.match(/^#{1,4}\s*\[/)) break;
        // Stop at "Read more" link
        if (nextLine.includes('Read more')) break;

        // Extract location
        if (!location && (nextLine.includes('Location') || nextLine.startsWith('- ')) && !nextLine.includes('qualif')) {
          const locText = nextLine.replace(/^[-\s*|]+/, '').replace('Locations', '').trim();
          if (locText.length > 2 && locText.length < 100) location = locText;
        }

        // Extract date
        if (!date && nextLine.match(/posted|updated/i)) {
          date = nextLine.replace(/[()]/g, '').trim();
        }

        if (nextLine.trim()) descLines.push(nextLine.trim());
      }

      jobs.push({
        title,
        company,
        location: cleanLocation(location),
        url,
        date: date || null,
        salary: null,
        description: descLines.join('\n'),
        source: 'portal'
      });

      continue;
    }

    // Also match inline links: [Title](url) that look like job links
    const inlineLinks = [...line.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)];
    for (const match of inlineLinks) {
      const title = match[1].trim();
      let url = match[2].trim();

      if (!isJobTitle(title)) continue;
      if (seen.has(url)) continue;
      if (url.includes('Read more') || url.includes('#')) continue;
      seen.add(url);

      if (url.startsWith('/')) {
        try { url = new URL(url, baseUrl).href; } catch {}
      }

      const context = lines.slice(Math.max(0, i - 1), Math.min(i + 8, lines.length))
        .filter(l => l.trim()).join('\n');

      jobs.push({
        title,
        company,
        location: '',
        url,
        date: null,
        salary: null,
        description: context,
        source: 'portal'
      });
    }
  }

  return jobs;
}

function isJobTitle(text) {
  const jobWords = ['engineer', 'developer', 'sde', 'architect', 'manager', 'analyst',
    'designer', 'lead', 'intern', 'associate', 'specialist', 'scientist', 'software'];
  const lower = text.toLowerCase();
  return jobWords.some(w => lower.includes(w)) && text.length > 3 && text.length < 120;
}

function cleanLocation(loc) {
  return loc
    .replace(/^[-|,\s]+/, '')
    .replace(/\|/g, ',')
    .replace(/Job ID:.*/, '')
    .trim();
}
