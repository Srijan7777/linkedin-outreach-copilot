#!/usr/bin/env node
import { program } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { outreachCommand } from './cli/outreach.js';
import { jobsCommand } from './cli/jobs.js';
import { viewSavedCommand } from './cli/view.js';
import { pipelineCommand } from './cli/pipelineCli.js';

async function mainMenu() {
  console.log(chalk.cyan.bold('\n╔══════════════════════════════════════════╗'));
  console.log(chalk.cyan.bold('║        LinkedIn Job Copilot 🚀            ║'));
  console.log(chalk.cyan.bold('╚══════════════════════════════════════════╝\n'));

  const { action } = await inquirer.prompt([{
    type: 'list',
    name: 'action',
    message: 'What do you want to do?',
    choices: [
      { name: '🏭  Run job pipeline (fetch + filter for all companies)', value: 'pipeline' },
      { name: '🔍  Quick job search (single search with filters)', value: 'jobs' },
      { name: '📨  Send outreach messages (LinkedIn automation)', value: 'outreach' },
      { name: '📊  View saved jobs & profiles', value: 'view' },
      { name: '🚪  Exit', value: 'exit' }
    ]
  }]);

  if (action === 'exit') {
    console.log(chalk.gray('Bye!\n'));
    process.exit(0);
  }

  if (action === 'pipeline') await pipelineCommand();
  if (action === 'jobs') await jobsCommand();
  if (action === 'outreach') await outreachPrompt();
  if (action === 'view') await viewSavedCommand();
}

async function outreachPrompt() {
  const { company, limit } = await inquirer.prompt([
    { type: 'input', name: 'company', message: 'Target company:', default: 'Atlassian' },
    { type: 'input', name: 'limit', message: 'Max profiles to process:', default: '5' }
  ]);
  await outreachCommand({ company, limit });
}

program
  .name('job-copilot')
  .description('LinkedIn job search + outreach copilot')
  .version('1.0.0')
  .action(mainMenu);

program
  .command('pipeline')
  .description('Run job fetch + filter pipeline for configured companies')
  .option('--companies <names>', 'Comma-separated company names (default: all in config)', '')
  .option('--limit <n>', 'Max jobs per company', '10')
  .action(pipelineCommand);

program
  .command('outreach')
  .description('Send outreach messages to people at a company')
  .requiredOption('--company <name>', 'Target company')
  .option('--limit <n>', 'Max profiles', '5')
  .action(outreachCommand);

program
  .command('jobs')
  .description('Find and filter recent jobs')
  .action(jobsCommand);

program.parse();
