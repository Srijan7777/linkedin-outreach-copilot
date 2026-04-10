import inquirer from 'inquirer';
import chalk from 'chalk';
import { runPipeline } from '../jobs/pipeline.js';
import { getAllJobs } from '../data/db.js';

export async function pipelineCommand(options = {}) {
  console.log(chalk.cyan('\n🏭 Job Pipeline\n'));

  let companies = null;
  let limit = 10;
  let source = 'all';

  if (options.companies) {
    companies = options.companies.split(',').map(s => s.trim());
    limit = parseInt(options.limit || '10');
  } else {
    const answers = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'companies',
        message: 'Select companies (or press Enter for all):',
        choices: [
          { name: 'Amazon', value: 'Amazon' },
          { name: 'Google', value: 'Google' },
          { name: 'Meta', value: 'Meta' },
          { name: 'Visa', value: 'Visa' },
          { name: 'CRED', value: 'CRED' }
        ]
      },
      {
        type: 'list',
        name: 'source',
        message: 'Fetch jobs from:',
        choices: [
          { name: '🔗  LinkedIn only (via Apify)', value: 'linkedin' },
          { name: '🌐  Career portals only (via Firecrawl)', value: 'portal' },
          { name: '📦  Both LinkedIn + portals', value: 'all' }
        ]
      },
      {
        type: 'input',
        name: 'limit',
        message: 'Max jobs per company:',
        default: '10'
      }
    ]);

    companies = answers.companies.length > 0 ? answers.companies : null;
    limit = parseInt(answers.limit);
    source = answers.source;
  }

  const results = await runPipeline({ companies, limit, source });

  if (results.length === 0) return;

  // Display results
  console.log(chalk.cyan(`\n${'─'.repeat(70)}`));
  console.log(chalk.bold(`  ${results.length} relevant jobs found\n`));

  results.forEach((job, i) => {
    const salary = job.salary ? chalk.green(` 💰 ${job.salary}`) : '';
    const applicants = job.applicants ? chalk.gray(` (${job.applicants} applicants)`) : '';
    const date = job.date ? chalk.gray(` [${job.date}]`) : '';
    console.log(`  ${chalk.bold(`${i + 1}.`)} ${chalk.white(job.title)} ${chalk.gray('@')} ${chalk.yellow(job.company)}${salary}${applicants}`);
    console.log(`     ${chalk.gray(job.location)}${date}`);
    if (job.url) console.log(`     ${chalk.blue(job.url)}`);
    console.log();
  });
  console.log(chalk.cyan(`${'─'.repeat(70)}\n`));

  console.log(chalk.green(`All jobs saved to data/outreach.json`));
  console.log(chalk.gray('Run "View saved jobs" to see everything, or "Send outreach" to message people.\n'));
}
