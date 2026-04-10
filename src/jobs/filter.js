import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import chalk from 'chalk';

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadProfile() {
  const path = join(__dirname, '../../config/profile.json');
  if (!existsSync(path)) return getDefaultProfile();
  return JSON.parse(readFileSync(path, 'utf-8'));
}

function getDefaultProfile() {
  return {
    targetTitles: [
      'software engineer', 'backend engineer', 'senior software engineer',
      'full stack engineer', 'sde', 'software developer',
      'java developer', 'backend developer', 'platform engineer'
    ],
    targetSkills: [
      'java', 'spring boot', 'microservices', 'rest api', 'node.js', 'nodejs',
      'react', 'postgresql', 'docker', 'kubernetes', 'kafka', 'aws',
      'python', 'c++', 'c#', 'distributed systems', 'api', 'linux'
    ],
    excludeTitles: [
      'principal', 'director', 'vp', 'data scientist',
      'machine learning', 'devops', 'sre', 'qa engineer', 'test engineer'
    ],
    preferredLocations: [
      'india', 'ind', 'bangalore', 'bengaluru', 'hyderabad', 'pune',
      'delhi', 'mumbai', 'gurgaon', 'noida', 'chennai', 'remote'
    ]
  };
}

/**
 * Filter jobs based on candidate profile.
 * Logs rejection reason for each job so you can debug.
 */
export function filterJobs(jobs, verbose = true) {
  const profile = loadProfile();
  const results = [];

  for (const job of jobs) {
    const title = (job.title || '').toLowerCase();
    const description = (job.description || '').toLowerCase();
    const location = (job.location || '').toLowerCase();
    const allText = `${title} ${description} ${location}`;

    // 1. Title must match at least one target
    const titleMatch = profile.targetTitles.some(t => title.includes(t));
    if (!titleMatch) {
      if (verbose) console.log(chalk.gray(`     ✗ "${job.title}" — title doesn't match targets`));
      continue;
    }

    // 2. Title must NOT match excluded
    const excluded = profile.excludeTitles.some(t => title.includes(t));
    if (excluded) {
      if (verbose) console.log(chalk.gray(`     ✗ "${job.title}" — excluded title`));
      continue;
    }

    // 3. Location: if we have location data, check it. If no location data, let it pass
    if (location && location.length > 2) {
      const locationMatch = profile.preferredLocations.some(l => location.includes(l));
      if (!locationMatch) {
        if (verbose) console.log(chalk.gray(`     ✗ "${job.title}" — location: ${job.location}`));
        continue;
      }
    }

    // 4. Skills: OPTIONAL boost, not a hard filter
    //    If description exists, check for skills but don't reject if none match
    //    (career pages often have minimal descriptions)
    let skillScore = 0;
    if (description) {
      skillScore = profile.targetSkills.filter(s => allText.includes(s)).length;
    }

    if (verbose) console.log(chalk.green(`     ✓ "${job.title}" — ${job.location || 'no location'} (${skillScore} skill matches)`));

    results.push({ ...job, skillScore });
  }

  // Sort by skill relevance (higher = better match)
  results.sort((a, b) => (b.skillScore || 0) - (a.skillScore || 0));

  return results;
}
