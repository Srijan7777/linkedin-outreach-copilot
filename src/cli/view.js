import chalk from 'chalk';
import { getAllProfiles, getAllJobs } from '../data/db.js';

export async function viewSavedCommand() {
  console.log(chalk.cyan('\n📊 Saved Data\n'));

  const profiles = await getAllProfiles();
  const jobs = await getAllJobs();

  // --- Profiles ---
  console.log(chalk.bold(`📨 Outreach Profiles (${profiles.length} total)`));
  if (profiles.length === 0) {
    console.log(chalk.gray('   None yet. Run the outreach workflow.\n'));
  } else {
    const byStatus = { sent: [], skipped: [], pending: [] };
    for (const p of profiles) (byStatus[p.status] || byStatus.pending).push(p);

    console.log(chalk.green(`   ✅ Sent:    ${byStatus.sent.length}`));
    console.log(chalk.yellow(`   ⏭️  Skipped: ${byStatus.skipped.length}`));
    console.log(chalk.gray(`   ⏳ Pending: ${byStatus.pending.length}\n`));

    byStatus.sent.forEach(p => console.log(chalk.gray(`   • ${p.name} @ ${p.company}`)));
    if (byStatus.sent.length) console.log();
  }

  // --- Jobs ---
  console.log(chalk.bold(`💼 Saved Jobs (${jobs.length} total)`));
  if (jobs.length === 0) {
    console.log(chalk.gray('   None yet. Run the jobs workflow.\n'));
  } else {
    jobs.forEach((job, i) => {
      const status = job.status === 'applied' ? chalk.green('✅ Applied') : chalk.gray('⏳ Saved');
      console.log(`   ${i + 1}. ${chalk.white(job.title)} @ ${chalk.yellow(job.company)} ${status}`);
    });
    console.log();
  }
}
