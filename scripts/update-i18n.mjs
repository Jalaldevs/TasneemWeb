import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCALES_DIR = path.join(ROOT, 'locales');
const ENGLISH_PATH = path.join(LOCALES_DIR, 'english.json');
const APP_STRINGS_PATH = path.join(ROOT, 'scripts', 'app-premium-strings.json');
const WEB_STRINGS_PATH = path.join(ROOT, 'scripts', 'web-strings.json');
const WEB_DIR = path.join(ROOT, 'scripts', 'web');
const CHECK_ONLY = process.argv.includes('--check');

export const LANGUAGE_CODES = [
  'english', 'arabic', 'chinese', 'hindi', 'spanish', 'french', 'bengali',
  'portuguese', 'russian', 'urdu', 'german', 'japanese', 'italian', 'korean',
  'kurdish', 'macedonian', 'malay', 'maltese', 'nepali', 'norwegian', 'persian',
  'polish', 'filipino', 'romanian', 'dutch', 'slovak', 'somali', 'swedish',
  'turkish', 'uzbek', 'finnish', 'tamil',
];

const PREMIUM_MAP = {
  monthly: 'plans.monthly',
  yearly: 'plans.yearly',
  bestValue: 'plans.bestValue',
  perMonth: 'plans.perMonth',
  perYear: 'plans.perYear',
  cancelAnytime: 'plans.cancelAnytime',
  privacyLink: 'footer.privacy',
  termsLink: 'footer.terms',
  deviceReminders: 'features.deviceReminders',
  googleCalendar: 'features.googleCalendar',
  featCloud: 'features.featCloud',
  deviceRemindersDesc: 'features.deviceRemindersDesc',
  googleCalendarDesc: 'features.googleCalendarDesc',
  featCloudDesc: 'features.featCloudDesc',
};

const YEARLY_FALLBACK = {
  arabic: { yearly: 'سنوي', bestValue: 'أفضل قيمة', perYear: 'في السنة' },
  chinese: { yearly: '每年', bestValue: '最超值', perYear: '每年' },
  hindi: { yearly: 'वार्षिक', bestValue: 'सबसे अच्छा मूल्य', perYear: 'प्रति वर्ष' },
  spanish: { yearly: 'Anual', bestValue: 'Mejor valor', perYear: 'por año' },
  french: { yearly: 'Annuel', bestValue: 'Meilleure offre', perYear: 'par an' },
  bengali: { yearly: 'বার্ষিক', bestValue: 'সেরা মূল্য', perYear: 'প্রতি বছর' },
  portuguese: { yearly: 'Anual', bestValue: 'Melhor valor', perYear: 'por ano' },
  russian: { yearly: 'Ежегодно', bestValue: 'Выгоднее всего', perYear: 'в год' },
  urdu: { yearly: 'سالانہ', bestValue: 'بہترین قیمت', perYear: 'فی سال' },
  german: { yearly: 'Jährlich', bestValue: 'Bestes Angebot', perYear: 'pro Jahr' },
  japanese: { yearly: '年額', bestValue: 'お得', perYear: '/年' },
  italian: { yearly: 'Annuale', bestValue: 'Miglior valore', perYear: 'all’anno' },
  korean: { yearly: '연간', bestValue: '최고 혜택', perYear: '/년' },
  kurdish: { yearly: 'Salane', bestValue: 'Baştirîn nirx', perYear: 'her salê' },
  macedonian: { yearly: 'Годишно', bestValue: 'Најдобра вредност', perYear: 'годишно' },
  malay: { yearly: 'Tahunan', bestValue: 'Nilai terbaik', perYear: 'setahun' },
  maltese: { yearly: 'Annwali', bestValue: 'L-aħjar valur', perYear: 'fis-sena' },
  nepali: { yearly: 'वार्षिक', bestValue: 'उत्तम मूल्य', perYear: 'प्रति वर्ष' },
  norwegian: { yearly: 'Årlig', bestValue: 'Best verdi', perYear: 'per år' },
  persian: { yearly: 'سالانه', bestValue: 'بهترین ارزش', perYear: 'در سال' },
  polish: { yearly: 'Roczny', bestValue: 'Najlepsza wartość', perYear: 'na rok' },
  filipino: { yearly: 'Taunan', bestValue: 'Pinakamahusay na halaga', perYear: 'bawat taon' },
  romanian: { yearly: 'Anual', bestValue: 'Cea mai bună valoare', perYear: 'pe an' },
  dutch: { yearly: 'Jaarlijks', bestValue: 'Beste waarde', perYear: 'per jaar' },
  slovak: { yearly: 'Ročne', bestValue: 'Najlepšia hodnota', perYear: 'za rok' },
  somali: { yearly: 'Sannadle', bestValue: 'Qiimaha ugu fiican', perYear: 'sannadkii' },
  swedish: { yearly: 'Årligen', bestValue: 'Bästa värdet', perYear: 'per år' },
  turkish: { yearly: 'Yıllık', bestValue: 'En iyi değer', perYear: 'yıllık' },
  uzbek: { yearly: 'Yillik', bestValue: 'Eng yaxshi qiymat', perYear: 'yiliga' },
  finnish: { yearly: 'Vuosittain', bestValue: 'Paras arvo', perYear: 'vuodessa' },
  tamil: { yearly: 'ஆண்டுதோறும்', bestValue: 'சிறந்த மதிப்பு', perYear: 'ஆண்டுக்கு' },
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const isEnglishLeftover = (value, englishValue) =>
  !value || value === englishValue || value === 'Yearly' || value === 'Best value' || value === 'per year';

const buildLocale = (code, english, appStrings, webStrings) => {
  const next = { ...english };
  const app = appStrings[code] || {};
  const yearly = YEARLY_FALLBACK[code] || {};

  for (const [appKey, webKey] of Object.entries(PREMIUM_MAP)) {
    const appValue = app[appKey];
    if (appKey === 'yearly' && isEnglishLeftover(appValue, english['plans.yearly']) && yearly.yearly) {
      next[webKey] = yearly.yearly;
    } else if (appKey === 'bestValue' && isEnglishLeftover(appValue, english['plans.bestValue']) && yearly.bestValue) {
      next[webKey] = yearly.bestValue;
    } else if (appKey === 'perYear' && isEnglishLeftover(appValue, english['plans.perYear']) && yearly.perYear) {
      next[webKey] = yearly.perYear;
    } else if (appValue) {
      next[webKey] = appValue;
    }
  }

  if (app.privacyLink) next['nav.privacy'] = app.privacyLink;
  if (app.termsLink) next['nav.terms'] = app.termsLink;
  const web = webStrings[code] || {};
  const revised = ['terms.serviceBody','terms.premiumBody','terms.billingBody','privacy.paymentsBody',
    'privacy.paymentsPolicies','privacy.deleteBody','privacy.childrenBody','terms.updated','privacy.updated'];
  for (const [key, value] of Object.entries(web)) {
    if (key in english && !revised.includes(key)) next[key] = value;
  }
  const sentences = next['hero.lede'].match(/[^.。।۔]+[.。।۔]/gu);
  if (sentences?.length >= 3) next['hero.lede'] = sentences.slice(0, -1).join('');
  return next;
};

const english = readJson(ENGLISH_PATH);
const appStrings = fs.existsSync(APP_STRINGS_PATH) ? readJson(APP_STRINGS_PATH) : {};
const webStrings = fs.existsSync(WEB_STRINGS_PATH) ? readJson(WEB_STRINGS_PATH) : {};
if (fs.existsSync(WEB_DIR)) {
  for (const file of fs.readdirSync(WEB_DIR).filter((name) => name.endsWith('.json'))) {
    webStrings[file.replace(/\.json$/, '')] = readJson(path.join(WEB_DIR, file));
  }
}
const englishKeys = Object.keys(english);

if (LANGUAGE_CODES.length !== 32) {
  throw new Error(`Expected 32 language codes, found ${LANGUAGE_CODES.length}`);
}

const problems = [];

for (const code of LANGUAGE_CODES) {
  const locale = code === 'english' ? english : buildLocale(code, english, appStrings, webStrings);
  const missing = englishKeys.filter((key) => typeof locale[key] !== 'string' || !locale[key].trim());
  const extra = Object.keys(locale).filter((key) => !englishKeys.includes(key));
  if (missing.length) problems.push(`${code}: missing ${missing.join(', ')}`);
  if (extra.length) problems.push(`${code}: extra ${extra.join(', ')}`);

  if (!CHECK_ONLY) {
    fs.writeFileSync(
      path.join(LOCALES_DIR, `${code}.json`),
      `${JSON.stringify(locale, null, 2)}\n`,
    );
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

console.log(
  CHECK_ONLY
    ? `All ${LANGUAGE_CODES.length} locales contain ${englishKeys.length} keys.`
    : `Wrote ${LANGUAGE_CODES.length} locale files with ${englishKeys.length} keys.`,
);
