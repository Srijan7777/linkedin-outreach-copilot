import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import { launchBrowser, closeBrowser } from '../browser/browser.js';
import { scrapeCompanyPeople } from '../browser/scraper.js';
import { openProfileAndPrefill } from '../browser/messenger.js';
import { generateMessage } from '../ai/generator.js';
import { saveProfile, updateStatus, getAllProfiles } from '../data/db.js';
import { randomDelay } from '../browser/utils.js';

export async function outreachCommand(options) {
  const { company, limit, role } = options;
  console.log(chalk.cyan(`\n🚀 LinkedIn Outreach Copilot`));
  console.log(chalk.gray(`Company: ${company} | Limit: ${limit}${role ? ` | Role: ${role}` : ''}\n`));

  // Confirm before starting
  const { confirmed } = await inquirer.prompt([{
    type: 'confirm',
    name: 'confirmed',
    message: `Start outreach for "${company}"? Browser will open.`,
    default: true
  }]);
  if (!confirmed) return console.log(chalk.yellow('Aborted.'));

  const spinner = ora('Launching browser...').start();
  const { context, page } = await launchBrowser();
  spinner.succeed('Browser ready');

  try {
    // Scrape profiles
    spinner.start(`Fetching people at ${company}...`);
    const profiles = await scrapeCompanyPeople(page, company, parseInt(limit), role);
    spinner.succeed(`Found ${profiles.length} profiles`);

    // Save to DB
    for (const p of profiles) await saveProfile(p);

    // Process each sequentially
    for (let i = 0; i < profiles.length; i++) {
      const profile = profiles[i];
      console.log(chalk.bold(`\n[${i + 1}/${profiles.length}] ${profile.name} — ${profile.title}`));

      // Generate AI message
      spinner.start('Generating personalized message...');
      const message = await generateMessage(profile);
      spinner.stop();

      console.log(chalk.green('\n📝 Generated message:'));
      console.log(chalk.white(message));

      // Human confirmation
      const { action } = await inquirer.prompt([{
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          { name: '✅  Open profile & prefill message (YOU send manually)', value: 'send' },
          { name: '✏️   Edit message first', value: 'edit' },
          { name: '⏭️   Skip this profile', value: 'skip' },
          { name: '🛑  Stop outreach', value: 'stop' }
        ]
      }]);

      if (action === 'stop') break;

      if (action === 'skip') {
        await updateStatus(profile.url, 'skipped');
        continue;
      }

      let finalMessage = message;
      if (action === 'edit') {
        const { edited } = await inquirer.prompt([{
          type: 'editor',
          name: 'edited',
          message: 'Edit your message:',
          default: message
        }]);
        finalMessage = edited.trim();
      }

      // Open profile and prefill — user sends manually
      await openProfileAndPrefill(page, profile, finalMessage);
      await updateStatus(profile.url, 'sent');

      if (i < profiles.length - 1) {
        const delay = Math.floor(Math.random() * 7000) + 3000;
        console.log(chalk.gray(`\nWaiting ${(delay / 1000).toFixed(1)}s before next profile...`));
        await randomDelay(delay);
      }
    }

    console.log(chalk.cyan('\n✅ Outreach session complete.'));
  } finally {
    await closeBrowser(context);
  }
}
