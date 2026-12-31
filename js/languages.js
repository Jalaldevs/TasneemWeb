// Names correspond to the 32 TasneemApp dictionaries. Kurdish is Latin-script Kurmanji.
export const languages = [
  ["en","english","English"],
  ["ar","arabic","العربية"],
  ["zh","chinese","中文"],
  ["hi","hindi","हिंदी"],
  ["es","spanish","Español"],
  ["fr","french","Français"],
  ["bn","bengali","বাংলা"],
  ["pt","portuguese","Português"],
  ["ru","russian","Русский"],
  ["ur","urdu","اردو"],
  ["de","german","Deutsch"],
  ["ja","japanese","日本語"],
  ["it","italian","Italiano"],
  ["ko","korean","한국어"],
  ["ku","kurdish","Kurdî"],
  ["mk","macedonian","Македонски"],
  ["ms","malay","Malay"],
  ["mt","maltese","Malti"],
  ["ne","nepali","नेपाली"],
  ["no","norwegian","Norsk"],
  ["fa","persian","فارسی"],
  ["pl","polish","Polski"],
  ["fil","filipino","Filipino"],
  ["ro","romanian","Română"],
  ["nl","dutch","Nederlands"],
  ["sk","slovak","Slovenčina"],
  ["so","somali","Soomaali"],
  ["sv","swedish","Svenska"],
  ["tr","turkish","Türkçe"],
  ["uz","uzbek","Oʻzbekcha"],
  ["fi","finnish","Suomi"],
  ["ta","tamil","தமிழ்"]
]

export function languageFor(preferences) {
  const available = new Set(languages.map(([code]) => code))
  for (const tag of preferences) {
    const base = tag?.toLowerCase().split(/[-_]/)[0]
    const code = ({ nb: 'no', nn: 'no', tl: 'fil', kmr: 'ku' })[base] || base
    if (available.has(code)) return code
  }
  return 'en'
}
