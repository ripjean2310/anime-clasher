import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const jsFiles = readdirSync('.').filter(name => name.endsWith('.js'));
let failed = false;
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--input-type=module', '--check'], {
    input: readFileSync(file, 'utf8'), encoding: 'utf8'
  });
  if (result.status !== 0) {
    failed = true;
    process.stderr.write(`Syntax error in ${file}:\n${result.stderr}\n`);
  } else {
    process.stdout.write(`✓ ${file}\n`);
  }
}

const html = readFileSync('index.html', 'utf8');
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
const main = readFileSync('main.js', 'utf8');
const selectors = [...main.matchAll(/querySelector\(['"]#([\w-]+)['"]\)/g)].map(match => match[1]);
for (const id of new Set(selectors)) {
  if (!ids.has(id)) {
    failed = true;
    process.stderr.write(`Missing HTML element referenced by main.js: #${id}\n`);
  }
}
if (!failed) process.stdout.write(`\nValidation passed: ${jsFiles.length} JavaScript modules and ${new Set(selectors).size} DOM selectors.\n`);
process.exitCode = failed ? 1 : 0;
