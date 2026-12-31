import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { languages } from '../js/languages.js'

const checkOnly = process.argv.includes('--check')
const root = new URL('../', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8')
const home = read('scripts/home.html')
const source = name => JSON.parse(read('scripts/site/' + name + '.json'))
const english = source('english')
const esc = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char])

const pages = {
  privacy: ['account','web','cloud','calendar','location','notifications','payments','third','delete','security','children','changes','contact'],
  terms: ['service','accounts','premium','billing','refunds','use','disclaimer','changes','contact'],
}

function picker(lang, label) {
  const options = languages.map(([code,,name]) =>
    `<option value="${code}" lang="${code}" dir="auto"${code === lang ? ' selected' : ''}>${esc(name)}</option>`).join('')
  return `<label class="locale-picker">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" width="17" height="17"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/></svg>
            <span aria-hidden="true" dir="ltr">${lang.toUpperCase()}</span>
            <svg aria-hidden="true" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" width="11" height="11"><path d="m2 4 4 4 4-4"/></svg>
            <select id="language" aria-label="${label}" title="${label}">${options}</select>
          </label>`
}

function write(path, html) {
  if (checkOnly) return
  mkdirSync(new URL(path, root), {recursive:true})
  writeFileSync(new URL(path + 'index.html', root), html.trimEnd() + '\n')
}

function render([lang, name]) {
  const isEnglish = lang === 'en'
  const dir = ['ar','fa','ur'].includes(lang) ? 'rtl' : 'ltr'
  const folder = isEnglish ? './' : 'lang/' + lang + '/'
  const base = isEnglish ? '/' : '/' + folder
  const site = source(name)
  const messages = { ...JSON.parse(read('locales/' + name + '.json')), ...site }
  const overrides = ['privacy.updated','terms.updated','privacy.paymentsPolicies','privacy.deleteBody','privacy.childrenBody','terms.serviceBody']
  const required = isEnglish ? Object.keys(english) : [...Object.keys(english), ...overrides]
  for (const key of required) {
    if (!site[key]?.trim()) throw Error(name + ' missing ' + key)
  }
  const t = key => {
    if (!messages[key]?.trim()) throw Error(name + ' missing ' + key)
    return esc(messages[key])
  }
  const select = picker(lang, t('nav.language'))
  const slots = {
    lang, dir, base, picker:select,
    title: isEnglish ? 'Tasneem Premium — A little closer, every day' : t('plans.title') + ' — ' + t('home.lead') + ' ' + t('home.emphasis'),
    description: isEnglish ? 'Make room for what matters with Tasneem. Explore monthly and yearly Premium plans, prayer times, Quran and Sunnah for iOS and Android.' : [t('home.sub'), t('download.availability'), t('plans.app')].join(' '),
    skip: isEnglish ? 'Skip to plans' : t('hero.cta'),
    closeScreen: isEnglish ? 'Close screenshot' : t('nav.close'),
    homeLabel: isEnglish ? 'Tasneem home' : 'Tasneem',
    badge: t('plans.title').toLocaleUpperCase(lang),
    monthInterval: isEnglish ? 'USD / month' : '<bdi>USD</bdi> ' + t('plans.perMonth'),
    yearInterval: isEnglish ? 'USD / year' : '<bdi>USD</bdi> ' + t('plans.perYear'),
    bestValue: isEnglish ? 'THE BETTER VALUE' : t('plans.bestValue'),
    cloud: isEnglish ? 'Tasneem Cloud Sync' : t('features.featCloud') + ' · Tasneem',
    monthDialog: isEnglish ? 'Monthly plan' : t('plans.monthly'),
    yearDialog: isEnglish ? 'Yearly plan' : t('plans.yearly'),
    appleBadge: isEnglish ? '<small>Download on the</small>App Store' : t('store.appStore'),
    playBadge: isEnglish ? '<small>GET IT ON</small>Google Play' : t('store.googlePlay'),
    'alt.athan': t('screen.athan') + ' · Tasneem',
    'alt.quran': t('screen.quran') + ' · Al-Baqarah',
    'alt.mushaf': t('screen.mushaf') + ' · Al-Baqarah 3/604',
    'alt.sunnah': t('screen.sunnah') + ' · Sahih al-Bukhari 1',
    'alt.search': t('screen.search') + ' · ' + t('nav.sunnah'),
  }
  for (const section of ['athan','quran','sunnah']) {
    slots[section + 'Dialog'] = (isEnglish ? 'Discover ' : 'Tasneem · ') + t('nav.' + section)
    slots[section + '.heading'] = t(section + '.heading').replace('~','<br>')
  }
  write(folder, home.replace(/\{\{([\w.]+)\}\}/g, (_, key) => slots[key] ?? t(key)))

  for (const [page, sections] of Object.entries(pages)) {
    const copy = key => t(page + '.' + key)
    const sectionHtml = sections.map(section => {
      const paragraphs = section === 'calendar'
        ? [1,2,3,4,5,6].map(i => '<p>' + copy('calendarBody' + i) + '</p>').join('')
        : '<p>' + copy(section + 'Body') +
          (section === 'contact' ? ' <a dir="ltr" href="mailto:tasneem.support@gmail.com">tasneem.support@gmail.com</a>' : '') + '</p>'
      const links = section === 'payments' ? '<p>' + copy('paymentsPolicies') +
        '</p><ul><li><a href="https://www.apple.com/legal/privacy/">' + copy('applePolicy') + '</a></li>' +
        '<li><a href="https://policies.google.com/privacy">' + copy('googlePolicy') + '</a></li>' +
        '<li><a href="https://www.revenuecat.com/privacy">' + copy('revenuecatPolicy') + '</a></li></ul>' : ''
      return '<section><h2>' + copy(section + 'Title') + '</h2>' + paragraphs + links + '</section>'
    }).join('\n')
    write(folder + page + '/', `<!doctype html>
<html lang="${lang}" dir="${dir}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#f8faff"><link rel="icon" type="image/png" href="/assets/icon.png">
<meta name="description" content="${t('meta.' + page + 'Description')}">
<link rel="stylesheet" href="/css/styles.css"><title>${copy('title')}</title></head>
<body><header class="site-header"><div class="shell header-inner">
<a class="brand" href="${base}"><img src="/assets/icon.png" width="36" height="36" alt="">Tasneem<span class="brand-dot">.</span></a>
<div class="header-actions">${select}<a class="header-download" href="${base}#plans">${isEnglish?'View plans':t('nav.plans')}</a></div></div></header>
<main class="shell legal"><h1>${copy('title')}</h1><p>${copy('updated')}</p>
<p>${copy('intro')}</p>${sectionHtml}</main>
<footer class="shell"><p>${t('footer.tagline')}</p><nav aria-label="${t('nav.legal')}">
<a href="${base}terms/">${t('footer.terms')}</a><a href="${base}privacy/">${t('footer.privacy')}</a>
</nav></footer><script type="module" src="/js/language-picker.js"></script></body></html>`)
  }
}

for (const language of languages) render(language)
