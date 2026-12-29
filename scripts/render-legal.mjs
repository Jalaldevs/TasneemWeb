import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
const t = JSON.parse(readFileSync(new URL('../locales/english.json', import.meta.url), 'utf8'))
const esc = value => String(value || '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char])
const overrides = {
  'privacy.paymentsBody': 'Tasneem uses RevenueCat to manage subscriptions across mobile and web. When web checkout is available, RevenueCat Web Billing uses Stripe to process the payment. Apple or Google processes purchases made through their stores. Tasneem stores your subscription status, not your card details.',
  'privacy.webTitle': 'This website',
  'privacy.webBody': 'This website uses a secure, HTTP-only session cookie when you sign in. Tasneem keeps your session credentials on the website server for up to eight hours or until you sign out. A temporary checkout marker helps prevent repeated purchases for up to 15 minutes. The website shares your stable Tasneem user ID with RevenueCat when web billing is available.',
  'terms.premiumBody': 'Monthly and yearly Premium plans may be purchased in the Tasneem mobile app and, when available, through this website. The prices shown before sign-in are USD reference prices. The exact live price, eligible trial and renewal terms are shown before web checkout. App Store and Google Play show their final local price before an in-app purchase.',
  'terms.billingBody': 'Manage a web subscription through the RevenueCat customer portal linked from your account or billing email. App Store purchases are managed through Apple and Google Play purchases through Google. Cancel auto-renewal with the original billing provider before the next renewal date to avoid another charge. Deleting your Tasneem account does not cancel a subscription.',
}
const copy = key => esc(overrides[key] || t[key])
const pages = {
  privacy: ['account','web','cloud','calendar','location','notifications','payments','third','delete','security','children','changes','contact'],
  terms: ['service','accounts','premium','billing','refunds','use','disclaimer','changes','contact'],
}
for (const [page, sections] of Object.entries(pages)) {
  const sectionHtml = sections.map(section => {
    const text = section === 'calendar' ?
      [1,2,3,4,5,6].map(n => '<p>' + copy(page + '.calendarBody' + n) + '</p>').join('') :
      '<p>' + copy(page + '.' + section + 'Body') +
      (section === 'contact' ? ' <a href="mailto:tasneem.support@gmail.com">tasneem.support@gmail.com</a>' : '') + '</p>'
    const links = section === 'payments' ? '<p>' + copy('privacy.paymentsPolicies') +
      '</p><ul><li><a href="https://www.apple.com/legal/privacy/">Apple Privacy Policy</a></li>' +
      '<li><a href="https://policies.google.com/privacy">Google Privacy Policy</a></li>' +
      '<li><a href="https://www.revenuecat.com/privacy">RevenueCat Privacy Policy</a></li></ul>' : ''
    return '<section><h2>' + copy(page + '.' + section + 'Title') + '</h2>' + text + links + '</section>'
  }).join('\n')
  const html = `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#061632"><link rel="icon" type="image/png" href="/assets/favicon.png">
<link rel="stylesheet" href="/css/styles.css"><title>${copy(page + '.title')}</title></head>
<body><header class="site-header" style="position:static;background:#061632"><div class="shell header-inner">
<a class="brand" href="/"><img src="/assets/icon.png" width="40" height="40" alt=""><span>Tasneem</span></a>
<a class="header-link" href="/#plans">View plans</a></div></header>
<main class="shell legal"><h1>${copy(page + '.title')}</h1><p>${copy(page + '.updated')}</p>
<p>${copy(page + '.intro')}</p>${sectionHtml}</main>
<footer><div class="shell footer-inner"><p>Tasneem by JalalDevs</p><nav aria-label="Legal">
<a href="/terms/">Terms of Service</a><a href="/privacy/">Privacy Policy</a>
<a href="mailto:tasneem.support@gmail.com">Support</a></nav></div></footer></body></html>`
  mkdirSync(new URL('../' + page + '/', import.meta.url), { recursive: true })
  writeFileSync(new URL('../' + page + '/index.html', import.meta.url), html)
}
