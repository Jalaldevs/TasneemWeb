import fs from 'node:fs';
import path from 'node:path';

const spanish = JSON.parse(fs.readFileSync('scripts/web/spanish.json', 'utf8'));
const expected = Object.keys(spanish);
const dir = 'scripts/web';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
const problems = [];

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  const keys = Object.keys(data);
  const missing = expected.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !expected.includes(k));
  const empty = keys.filter((k) => typeof data[k] !== 'string' || !data[k].trim());
  const englishy = keys.filter((k) => data[k] === spanish[k] && file !== 'spanish.json' && !k.includes('calendarBody1'));
  if (missing.length || extra.length || empty.length) {
    problems.push(`${file}: missing=${missing.length} extra=${extra.length} empty=${empty.length}`);
  }
  if (data['privacy.calendarBody1'] && !data['privacy.calendarBody1'].includes('calendar.readonly')) {
    problems.push(`${file}: missing calendar.readonly scope`);
  }
}

console.log(`web files: ${files.length}`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('All web translation files match the Spanish key set.');
