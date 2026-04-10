import { randomDelay } from './utils.js';
import chalk from 'chalk';
import inquirer from 'inquirer';

export async function openProfileAndPrefill(page, profile, message) {
  // Hard reset — kills any leftover chat windows from previous profile
  await page.goto('about:blank');
  await randomDelay(500, 800);

  console.log(chalk.blue(`\n🌐 Opening: ${profile.url}`));
  await page.goto(profile.url, { waitUntil: 'domcontentloaded' });
  await randomDelay(2000, 3000);

  // Wait for buttons to appear
  await page.waitForSelector('button, a', { timeout: 10000 }).catch(() => {});
  await randomDelay(1000, 1500);

  // EXACT working logic: query button, a + match 'message' or 'message '
  const clicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button, a'));
    const msgBtn = buttons.find(el => {
      const text = el.innerText?.trim().toLowerCase();
      return text === 'message' || text === 'message ';
    });
    if (msgBtn) { msgBtn.click(); return true; }
    return false;
  });

  if (!clicked) {
    console.log(chalk.yellow('⚠️  Message button not found. Trying Connect + Add a note...'));

    const connectClicked = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const connectBtn = buttons.find(el => el.innerText?.trim().toLowerCase() === 'connect');
      if (connectBtn) { connectBtn.click(); return true; }
      return false;
    });

    if (connectClicked) {
      await randomDelay(1500, 2000);
      const addNoteClicked = await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button'))
          .find(el => el.innerText?.trim().toLowerCase().includes('add a note'));
        if (btn) { btn.click(); return true; }
        return false;
      });
      if (addNoteClicked) {
        await randomDelay(1000, 1500);
        const textarea = await page.$('textarea#custom-message, textarea[name="message"]');
        if (textarea) {
          await textarea.fill(message);
          console.log(chalk.green('✅ Connection note prefilled. Review and click Send manually.'));
        }
      }
    } else {
      console.log(chalk.red('❌ No Message or Connect button found.'));
    }

  } else {
    // Wait for the message compose textbox to be present
    await page.waitForSelector('div.msg-form__contenteditable', { timeout: 10000 }).catch(() => {});
    await randomDelay(800, 1200);

    // Click the textbox first to focus it (LinkedIn needs a real click to enable typing)
    const textbox = await page.$('div.msg-form__contenteditable[contenteditable="true"]');
    if (textbox) {
      await textbox.click();
      await randomDelay(300, 500);

      // Use Playwright's keyboard.type instead of execCommand — more reliable
      await page.keyboard.type(message, { delay: 15 });
      console.log(chalk.green('✅ Message prefilled. Review and click Send manually.'));
    } else {
      // Fallback to execCommand approach
      const filled = await page.evaluate((msg) => {
        const box = document.querySelector(
          'div.msg-form__contenteditable, div[role="textbox"], div[contenteditable="true"]'
        );
        if (box) {
          box.focus();
          document.execCommand('selectAll', false, null);
          document.execCommand('insertText', false, msg);
          return true;
        }
        return false;
      }, message);

      if (filled) {
        console.log(chalk.green('✅ Message prefilled. Review and click Send manually.'));
      } else {
        console.log(chalk.yellow('⚠️  Could not find message text box.'));
        console.log(chalk.gray(`   Copy this message manually:\n   ${message}`));
      }
    }
  }

  await inquirer.prompt([{
    type: 'confirm',
    name: 'next',
    message: 'Ready to move to next profile?',
    default: true
  }]);
}
