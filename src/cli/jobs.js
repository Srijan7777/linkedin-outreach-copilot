import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import { fetchJobs } from '../apify/jobScraper.js';
import { fetchCuratedJobs } from '../browser/curatedJobs.js';
import { saveJob, getAllJobs } from '../data/db.js';

export async function jobsCommand() {
  console.log(chalk.cyan('\n🔍 Job Search Workflow\n'));

  const { mode } = await inquirer.prompt([{
    type: 'list',
    name: 'mode',
    message: 'How do you want to search?',
    choices: [
      { name: '⭐  My curated "Jobs for you" feed (personalized, needs browser)', value: 'curated' },
      { name: '🔗  Paste a LinkedIn Jobs URL (saved search / filtered URL)', value: 'url' },
      { name: '🔍  Search by keywords + filters (via Apify)', value: 'keyword' }
    ]
  }]);

  // Curated mode — use Playwright with saved session
  if (mode === 'curated') {
    const { limit } = await inquirer.prompt([
      { type: 'input', name: 'limit', message: 'Max jobs to fetch:', default: '20' }
    ]);
    let jobs = [];
    try {
      jobs = await fetchCuratedJobs(parseInt(limit));
    } catch (err) {
      console.log(chalk.red(`Failed: ${err.message}`));
      return;
    }
    if (jobs.length === 0) {
      console.log(chalk.yellow('No curated jobs found.'));
      return;
    }
    await reviewJobs(jobs);
    return;
  }

  let fetchParams = {};

  if (mode === 'url') {
    const { linkedinUrl, limit } = await inquirer.prompt([
      {
        type: 'input',
        name: 'linkedinUrl',
        message: 'Paste your LinkedIn Jobs URL:',
        validate: v => v.includes('linkedin.com/jobs') ? true : 'Must be a linkedin.com/jobs URL'
      },
      { type: 'input', name: 'limit', message: 'Max jobs to fetch:', default: '20' }
    ]);
    fetchParams = { linkedinUrl, limit: parseInt(limit) };
  } else {
    const answers = await inquirer.prompt([
      { type: 'input', name: 'keyword', message: 'Job title / keywords:', default: 'Backend Engineer Java' },
      { type: 'input', name: 'location', message: 'Location (blank = any):', default: 'India' },
      {
        type: 'list', name: 'datePosted', message: 'Posted within:',
        choices: [
          { name: 'Past 24 hours', value: 'today' },
          { name: 'Past 3 days', value: '3days' },
          { name: 'Past week', value: 'week' },
          { name: 'Past month', value: 'month' }
        ]
      },
      {
        type: 'list', name: 'jobType', message: 'Job type:',
        choices: [
          { name: 'Full-time', value: 'FULLTIME' },
          { name: 'Contract', value: 'CONTRACTOR' },
          { name: 'Part-time', value: 'PARTTIME' },
          { name: 'Internship', value: 'INTERN' },
          { name: 'Any', value: '' }
        ]
      },
      { type: 'input', name: 'limit', message: 'Max jobs to fetch:', default: '20' }
    ]);
    fetchParams = {
      keyword: answers.keyword,
      location: answers.location,
      datePosted: answers.datePosted,
      jobType: answers.jobType,
      limit: parseInt(answers.limit)
    };
  }

  const spinner = ora('Fetching jobs from LinkedIn via Apify...').start();

  let jobs = [];
  try {
    jobs = await fetchJobs(fetchParams);
    spinner.succeed(`Found ${jobs.length} jobs`);
  } catch (err) {
    spinner.fail(`Failed to fetch jobs: ${err.message}`);
    return;
  }

  if (jobs.length === 0) {
    console.log(chalk.yellow('No jobs found. Try different keywords or a wider date range.'));
    return;
  }

  // Display jobs and let user sort/filter
  await reviewJobs(jobs);
}

async function reviewJobs(jobs) {
  const { sortBy } = await inquirer.prompt([{
    type: 'list',
    name: 'sortBy',
    message: 'Sort results by:',
    choices: [
      { name: '📅 Most recent first', value: 'date' },
      { name: '🏢 Company name (A-Z)', value: 'company' },
      { name: '💼 Job title (A-Z)', value: 'title' }
    ]
  }]);

  let sorted = [...jobs];
  if (sortBy === 'date') sorted.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  if (sortBy === 'company') sorted.sort((a, b) => (a.company_name || '').localeCompare(b.company_name || ''));
  if (sortBy === 'title') sorted.sort((a, b) => (a.job_title || '').localeCompare(b.job_title || ''));

  console.log(chalk.cyan(`\n${'─'.repeat(60)}`));
  sorted.forEach((job, i) => {
    const date = job.date ? chalk.gray(`[${job.date}]`) : '';
    const salary = job.salary ? chalk.green(` 💰 ${job.salary}`) : '';
    console.log(`${chalk.bold(`${i + 1}.`)} ${chalk.white(job.job_title)} ${chalk.gray('at')} ${chalk.yellow(job.company_name)}${salary}`);
    console.log(`   ${chalk.gray(job.location || 'Location N/A')} ${date}`);
    console.log(`   ${chalk.blue(job.URL || '')}\n`);
  });
  console.log(chalk.cyan(`${'─'.repeat(60)}\n`));

  // Let user pick jobs to save
  const { selected } = await inquirer.prompt([{
    type: 'checkbox',
    name: 'selected',
    message: 'Select jobs to save to your list (space to toggle):',
    choices: sorted.map((job, i) => ({
      name: `${job.job_title} @ ${job.company_name}`,
      value: i
    }))
  }]);

  for (const idx of selected) {
    await saveJob(sorted[idx]);
  }

  if (selected.length > 0) {
    console.log(chalk.green(`\n✅ Saved ${selected.length} job(s) to data/outreach.json`));
    console.log(chalk.gray('   Run "outreach" workflow to message people at these companies.\n'));
  }

  // Offer to run outreach on saved companies
  if (selected.length > 0) {
    const savedCompanies = [...new Set(selected.map(i => sorted[i].company_name))];
    const { runOutreach } = await inquirer.prompt([{
      type: 'confirm',
      name: 'runOutreach',
      message: `Start outreach for ${savedCompanies.join(', ')}?`,
      default: false
    }]);

    if (runOutreach) {
      const { outreachCommand } = await import('./outreach.js');
      for (const company of savedCompanies) {
        await outreachCommand({ company, limit: '5' });
      }
    }
  }
}
