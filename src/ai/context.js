import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../../');

export function loadResume() {
  const path = join(root, 'config/resume.txt');
  if (!existsSync(path)) return '[No resume found — add your summary to config/resume.txt]';
  return readFileSync(path, 'utf-8').trim();
}

export function loadJobDescription() {
  const path = join(root, 'config/job_description.txt');
  if (!existsSync(path)) return '[No job description — add it to config/job_description.txt]';
  return readFileSync(path, 'utf-8').trim();
}
