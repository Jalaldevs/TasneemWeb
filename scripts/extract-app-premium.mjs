import fs from 'node:fs';
import path from 'node:path';

const dir = 'C:/Users/Jalal/Desktop/Projects/TasneemApp/app/constants/i18n';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));
const out = {};

const grab = (src, key) => {
  const re = new RegExp(`${key}:\\s*"([^"]+)"`);
  const m = src.match(re);
  return m ? m[1] : null;
};

const grabBlock = (src, block, key) => {
  const blockRe = new RegExp(`${block}:\\s*\\{([\\s\\S]*?)\\n\\s*\\},`);
  const blockMatch = src.match(blockRe);
  if (!blockMatch) return grab(src, key);
  return grab(blockMatch[1], key);
};

for (const file of files) {
  const code = file.replace(/\.js$/, '');
  const src = fs.readFileSync(path.join(dir, file), 'utf8');
  out[code] = {
    monthly: grab(src, 'monthly'),
    yearly: grab(src, 'yearly'),
    bestValue: grab(src, 'bestValue'),
    perMonth: grab(src, 'perMonth'),
    perYear: grab(src, 'perYear'),
    freeTrial: grab(src, 'freeTrial'),
    cancelAnytime: grab(src, 'planMonthlySub'),
    privacyLink: grab(src, 'privacyLink'),
    termsLink: grab(src, 'termsLink'),
    deviceReminders: grabBlock(src, 'paywallFeatures', 'deviceReminders'),
    aiPlanifyer: grabBlock(src, 'paywallFeatures', 'aiPlanifyer'),
    googleCalendar: grabBlock(src, 'paywallFeatures', 'googleCalendar'),
    featCloud: grabBlock(src, 'paywallFeatures', 'featCloud'),
    deviceRemindersDesc: grabBlock(src, 'benefitDescriptions', 'deviceReminders'),
    aiPlanifyerDesc: grabBlock(src, 'benefitDescriptions', 'aiPlanifyer'),
    googleCalendarDesc: grabBlock(src, 'benefitDescriptions', 'googleCalendar'),
    featCloudDesc: grabBlock(src, 'benefitDescriptions', 'featCloud'),
  };
}

const dest = path.join('C:/Users/Jalal/Desktop/Projects/TasneemWeb/scripts/app-premium-strings.json');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out, null, 2));
console.log(`Wrote ${Object.keys(out).length} locales to ${dest}`);
