import fs from 'node:fs';
import path from 'node:path';

const spanish = JSON.parse(fs.readFileSync('scripts/web/spanish.json', 'utf8'));
const expected = Object.keys(spanish);
const dir = 'scripts/web';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
const problems = [];

function checkCalendarScopes(file, data) {
  const notice = data['privacy.calendarBody1'] || '';
  for (const scope of ['calendar.calendarlist.readonly', 'calendar.events']) {
    if (!notice.includes('https://www.googleapis.com/auth/' + scope)) {
      problems.push(`${file}: missing ${scope} scope`);
    }
  }
}

checkCalendarScopes('english', JSON.parse(fs.readFileSync('locales/english.json', 'utf8')));
checkCalendarScopes('arabic', JSON.parse(fs.readFileSync('scripts/web-strings.json', 'utf8')).arabic);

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
  checkCalendarScopes(file, data);
}

console.log(`web files: ${files.length}`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('All web translation files match the Spanish key set.');
