import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import chalk from 'chalk';
import inquirer from 'inquirer';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SESSION_DIR = join(__dirname, '../../data/browser-session');

export async function launchBrowser() {
  mkdirSync(SESSION_DIR, { recursive: true });

  // Persistent context = cookies/session survive between runs
  const context = await chromium.launchPersistentContext(SESSION_DIR, {
    headless: false,
    slowMo: 50,
    args: [
      '--start-maximized',
      '--no-first-run',
      '--disable-restore-session-state',
      '--no-default-browser-check'
    ],
    viewport: null,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
  });

  const page = await context.newPage();

  // Check if already logged in
  await page.goto('https://www.linkedin.com/feed/', { waitUntil: 'domcontentloaded' });
  const isLoggedIn = await page.$('div.feed-identity-module, .global-nav__me-photo').catch(() => null);

  if (!isLoggedIn) {
    console.log(chalk.yellow('\n🔐 LinkedIn session not found. Opening login page...'));
    await page.goto('https://www.linkedin.com/login', { waitUntil: 'domcontentloaded' });

    console.log(chalk.cyan('👉 Please log in to LinkedIn in the browser window.'));
    console.log(chalk.gray('   (Your session will be saved — you won\'t need to log in again)\n'));

    // Wait until user reaches the feed (i.e., login complete)
    await page.waitForURL('**/feed/**', { timeout: 120000 }).catch(() => {});

    // Extra check in case URL didn't change to /feed
    const { ready } = await inquirer.prompt([{
      type: 'confirm',
      name: 'ready',
      message: 'Are you logged in and on the LinkedIn feed?',
      default: true
    }]);

    if (!ready) {
      await context.close();
      throw new Error('Login cancelled by user.');
    }

    console.log(chalk.green('✅ Session saved. You won\'t need to log in again.\n'));
  } else {
    console.log(chalk.green('✅ LinkedIn session restored — already logged in.\n'));
  }

  return { context, page };
}

export async function closeBrowser(context) {
  await context.close();
}
