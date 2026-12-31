import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { planFrom } from '../js/offers.js'
import { languages, languageFor } from '../js/languages.js'

const port = '43921'
const origin = 'http://localhost:' + port
process.env.PORT = port
process.env.SITE_ORIGIN = origin
process.env.TASNEEM_API_BASE_URL = 'https://backend.test/api/v1'
process.env.RC_WEB_PUBLIC_KEY = 'rcb_sb_public_test'
process.env.RC_OFFERING_ID = 'tasneem_web'
process.env.RC_MONTHLY_PRODUCT_ID = 'monthly_test'
process.env.RC_ANNUAL_PRODUCT_ID = 'annual_test'
const state = { '1':false, '2':false }
let source = 'webhook'
const realFetch = globalThis.fetch
globalThis.fetch = async (input, options) => {
  const url = String(input)
  if (!url.startsWith('https://backend.test/')) return realFetch(input,options)
  if (url.endsWith('/auth/oauth')) {
    const body = JSON.parse(options.body)
    if (!['google','apple'].includes(body.provider)) return Response.json({}, {status:400})
    const id = body.token.includes('user2') ? '2' : '1'
    return Response.json({accessToken:'access-token-for-user-' + id + '-valid',refreshToken:'refresh-' + id})
  }
  if (url.endsWith('/auth/me')) {
    const id = options.headers.Authorization.includes('user-2') ? 2 : 1
    return Response.json({id,email:'person' + id + '@example.test'})
  }
  if (url.endsWith('/subscriptions/status')) {
    const id = options.headers.Authorization.includes('user-2') ? '2' : '1'
    return Response.json({isPremium:state[id],entitlementId:'premium',source})
  }
  return Response.json({}, {status:404})
}
const { server } = await import('../server/index.mjs')
const localChrome = join(homedir(),'AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe')
const executablePath = existsSync(localChrome) ? localChrome : undefined
const headers = {Origin:origin,'Content-Type':'application/json'}
const request = (path,options={}) => realFetch(origin + path,options)

const stores = [
  'https://apps.apple.com/us/app/tasneem/id6768175192',
  'https://play.google.com/store/apps/details?id=com.jalaldevs.tasneem'
]

test('plans lead the Lovable page and store links fit desktop, tablet and phone layouts', async () => {
  const browser = await chromium.launch({executablePath})
  try {
    for (const width of [1440,1024,690,601,390,320]) {
      const page = await browser.newPage({locale:'en-US',viewport:{width,height:900},reducedMotion:'reduce'})
      const errors = []
      const requests = []
      page.on('pageerror',error => errors.push(error.message))
      page.on('request',req => requests.push(new URL(req.url()).pathname))
      page.on('response',resp => { if (!resp.ok()) errors.push(resp.url()) })
      await page.goto(origin)
      await page.evaluate(() => document.fonts.ready)
      assert.equal(await page.locator('main > :first-child').getAttribute('id'),'plans')
      assert.equal(await page.locator('#monthly-price').innerText(),'$2.99')
      assert.equal(await page.locator('#yearly-price').innerText(),'$21.99')
      assert.equal(await page.locator('.plan-card').count(),2)
      assert.equal(await page.getByText('Family Pack').count(),0)
      const logo = page.locator('header .brand img')
      assert.ok(await logo.evaluate(img => img.complete && img.naturalWidth === 1024))
      assert.equal(await logo.getAttribute('src'),await page.locator('link[rel="icon"]').getAttribute('href'))
      assert.deepEqual(await page.locator('.site-nav a').allTextContents(),['Athan','Quran','Sunnah'])
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      assert.equal(await page.locator('.courtyard-panel').count(),0)
      assert.equal(requests.some(url => url.includes('tasneem-courtyard')),false)
      for (const feature of ['athan','quran','sunnah']) {
        assert.equal(await page.locator('.site-nav a[href="#' + feature + '"]').count(),1)
        assert.ok(await page.locator('#' + feature + ' .detail-copy').isVisible())
      }
      const screens = page.locator('.detail-visual img')
      assert.equal(await screens.count(),5)
      const loaded = await screens.evaluateAll(images => Promise.all(images.map(async img => {
        img.loading = 'eager'
        await img.decode()
        return img.naturalWidth === 740 && img.naturalHeight === 1600 && img.clientWidth > 0
      })))
      assert.ok(loaded.every(Boolean))
      assert.equal(await page.locator('.site-nav').isVisible(),width > 600)
      const month = await page.locator('#monthly-price').boundingBox()
      const year = await page.locator('#yearly-price').boundingBox()
      if (width > 600) assert.equal(month.y,year.y)
      else assert.ok(month.y < year.y && year.y < 900)
      assert.deepEqual(await page.locator('#download a[target="_blank"]').evaluateAll(
        links => links.map(link => link.href)),stores)
      assert.match(await page.locator('#checkout-note').innerText(),/Subscribe directly in the app/)
      await page.getByRole('button',{name:'Get yearly in the app'}).click()
      const dialog = page.getByRole('dialog',{name:'Yearly plan'})
      assert.ok(await dialog.isVisible())
      assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth))
      assert.equal(await dialog.locator('#dialog-price').innerText(),'$21.99 USD / year · Cancel anytime')
      await page.keyboard.press('Escape')
      assert.equal(await dialog.isVisible(),false)
      assert.equal(requests.some(url => url.startsWith('/api/')),false)
      assert.deepEqual(errors,[])
      await page.close()
    }
  } finally { await browser.close() }
})

test('all five app screenshots open in place and return focus to the correct feature', async () => {
  const browser = await chromium.launch({executablePath})
  try {
    for (const viewport of [{width:1366,height:800},{width:320,height:640},{width:844,height:390}]) {
      const page = await browser.newPage({locale:'en-US',viewport,reducedMotion:'reduce'})
      await page.goto(origin)
      for (const [feature,labels] of Object.entries({
        athan:['Prayer times'], quran:['Translation','Mushaf'], sunnah:['Hadith','Search']
      })) {
        const buttons = page.locator('#' + feature + ' .app-screen')
        assert.equal(await buttons.count(),labels.length)
        for (const [index,label] of labels.entries()) {
          const button = buttons.nth(index)
          await button.click()
          const preview = page.getByRole('dialog',{name:label})
          assert.ok(await preview.isVisible())
          assert.equal(await preview.locator('img').evaluate(img => img.src),await button.locator('img').evaluate(img => img.src))
          const thumbnail = await button.locator('img').boundingBox()
          assert.ok(await preview.locator('img').evaluate(async (img,thumbnailWidth) => {
            await img.decode()
            const rect = img.getBoundingClientRect()
            return rect.width > thumbnailWidth && rect.left >= 0 && rect.top >= 0 &&
              rect.right <= innerWidth && (innerHeight < 636 || rect.bottom <= innerHeight)
          },thumbnail.width))
          if (viewport.height < 636) {
            await preview.evaluate(el => { el.scrollTop = el.scrollHeight })
            assert.ok(await preview.locator('img').evaluate(img => img.getBoundingClientRect().bottom <= innerHeight))
            assert.ok(await preview.getByRole('button').evaluate(btn => btn.getBoundingClientRect().top >= 0))
          }
          if (index) await page.keyboard.press('Escape')
          else await preview.getByRole('button',{name:'Close screenshot'}).click()
          assert.equal(await preview.isVisible(),false)
          assert.ok(await button.evaluate(el => el === document.activeElement))
        }
      }
      await page.close()
    }
  } finally { await browser.close() }
})

test('all calls to action open the correct app download dialog without starting a web purchase', async () => {
  const browser = await chromium.launch({executablePath})
  try {
    const page = await browser.newPage({locale:'en-US',reducedMotion:'reduce'})
    const external = []
    page.on('request',req => {
      if (!req.url().startsWith(origin + '/') || req.url().startsWith(origin + '/api/')) external.push(req.url())
    })
    await page.goto(origin)
    const cases = [
      ['Monthly plan','$2.99 USD / month · Cancel anytime'],
      ['Yearly plan','$21.99 USD / year · Cancel anytime'],
      ['Download Tasneem'],['Discover Athan'],['Discover Quran'],['Discover Sunnah']
    ]
    for (const [title,price] of cases) {
      const trigger = page.locator('[data-download="' + title + '"]')
      await trigger.click()
      const dialog = page.getByRole('dialog',{name:title})
      assert.ok(await dialog.isVisible())
      const priceLabel = dialog.locator('#dialog-price')
      assert.equal(await priceLabel.isVisible(),Boolean(price))
      if (price) assert.equal(await priceLabel.innerText(),price)
      assert.deepEqual(await dialog.locator('a').evaluateAll(links => links.map(link => link.href)),stores)
      await dialog.getByRole('button',{name:'Close'}).click()
      assert.equal(await dialog.isVisible(),false)
      assert.ok(await trigger.evaluate(el => el === document.activeElement))
    }
    await page.locator('.site-nav a[href="#quran"]').click()
    await page.waitForURL(origin + '/#quran')
    await page.locator('.back-plans').click()
    await page.waitForURL(origin + '/#plans')
    await page.locator('header .brand').click()
    await page.waitForURL(origin + '/#top')
    assert.deepEqual(external,[])
    assert.deepEqual(await page.locator('footer nav a').allTextContents(),['Terms of Service','Privacy Policy'])
    assert.equal(await page.locator('footer a[href^="mailto:"]').count(),0)
    for (const legal of ['privacy','terms']) {
      const response = await page.goto(origin + '/' + legal + '/')
      assert.equal(response.status(),200)
      assert.match(await page.locator('h1').innerText(),/Tasneem/)
      assert.equal(await page.locator('header .brand img').evaluate(img=>img.naturalWidth === 1024),true)
      assert.doesNotMatch(await page.locator('main').innerText(),/Family Pack/i)
      assert.deepEqual(await page.locator('footer nav a').allTextContents(),['Terms of Service','Privacy Policy'])
      assert.equal(await page.locator('main a[href="mailto:tasneem.support@gmail.com"]').count(),1)
    }
  } finally { await browser.close() }
})

test('live offering validates product, cadence, and customer trial', () => {
  const config = {offering:'tasneem_web',monthly:'monthly_test',annual:'annual_test'}
  const make = (name,unit,trial=false) => ({product:{
    identifier:name,productType:'subscription',presentedOfferingIdentifier:'tasneem_web',
    defaultSubscriptionOption:{
      priceId:'price-' + name,
      base:{period:{number:1,unit},cycleCount:0,price:{amountMicros:2990000,
        formattedPrice:'$2.99',currency:'USD'}},
      trial:trial ? {period:{number:7,unit:'day'},price:null,cycleCount:1} : null,
      introPrice:null
    }
  }})
  const offering = {monthly:make('monthly_test','month',true),annual:make('annual_test','year')}
  assert.equal(planFrom(offering,'monthly',config).trial,'7 days')
  assert.equal(planFrom(offering,'annual',config).trial,'')
  assert.equal(planFrom(offering,'annual',config).interval,'year')
  offering.monthly.product.defaultSubscriptionOption.trial.period = {number:1,unit:'week'}
  assert.equal(planFrom(offering,'monthly',config).trial,'7 days')
  offering.monthly.product.defaultSubscriptionOption.trial.period = {number:14,unit:'day'}
  assert.equal(planFrom(offering,'monthly',config),null)
  offering.monthly.product.defaultSubscriptionOption.trial = null
  assert.equal(planFrom(offering,'monthly',config).trial,'')
  assert.equal(planFrom({monthly:make('wrong','month')},'monthly',config),null)
  assert.equal(planFrom({monthly:make('monthly_test','week')},'monthly',config),null)
  assert.equal(planFrom({},'annual',config),null)
})

test('same account owns checkout, redirect alone grants nothing, errors fail closed', async () => {
  async function login(token) {
    const response = await request('/api/login',{method:'POST',headers,
      body:JSON.stringify({provider:'google',idToken:token})})
    assert.equal(response.status,200)
    return response.headers.get('set-cookie').split(';')[0]
  }
  const bad = await request('/api/login',{method:'POST',
    headers:{...headers,Origin:'https://other.example'},body:JSON.stringify({provider:'google',idToken:'long-token'})})
  assert.equal(bad.status,403)
  const one = await login('valid-token-for-user1')
  const two = await login('valid-token-for-user2')
  const of = (cookie,id) => ({headers:{Cookie:cookie,'X-Tasneem-Account':id}})
  assert.equal((await (await request('/api/session',{headers:{Cookie:one}})).json()).user.id,'1')
  const userOne = await request('/api/account',of(one,'1'))
  const userOneData = await userOne.json()
  assert.equal(userOneData.isPremium,false)
  assert.equal(userOneData.user.label,'person1@example.test')
  assert.equal(userOneData.user.provider,'google')
  assert.equal((await request('/api/account',of(one,'2'))).status,409)
  const started = await request('/api/checkout',{method:'POST',...of(one,'1'),
    headers:{...headers,...of(one,'1').headers},body:JSON.stringify({plan:'monthly'})})
  assert.equal(started.status,200)
  assert.equal((await (await request('/api/account',of(one,'1'))).json()).isPremium,false)
  assert.equal((await (await request('/api/account',of(one,'1'))).json()).pending,true)
  assert.equal((await (await request('/api/account',of(two,'2'))).json()).pending,false)
  assert.equal((await request('/api/checkout',{method:'POST',
    headers:{...headers,...of(one,'1').headers},body:JSON.stringify({plan:'monthly'})})).status,409)
  state['1'] = true
  const verified = await (await request('/api/account',of(one,'1'))).json()
  assert.equal(verified.isPremium,true)
  assert.equal(verified.pending,false)
  source = 'stub'
  assert.equal((await request('/api/account',of(two,'2'))).status,503)
  assert.equal((await request('/api/checkout',{method:'POST',
    headers:{...headers,...of(two,'2').headers},body:JSON.stringify({plan:'annual'})})).status,503)
  source = 'webhook'
  state['1'] = false
})

test('sitemap is served as XML with absolute public page URLs', async () => {
  const response = await request('/sitemap.xml')
  assert.equal(response.status,200)
  assert.match(response.headers.get('content-type'),/^application\/xml;\s*charset=utf-8/i)

  const sitemap = await response.text()
  assert.match(sitemap,/^<\?xml version="1\.0" encoding="UTF-8"\?>/)
  assert.match(sitemap,/<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/)
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([,value]) => value)
  assert.ok(urls.includes('https://tasneem.store/'))
  assert.ok(urls.includes('https://tasneem.store/terms/'))
  assert.ok(urls.includes('https://tasneem.store/privacy/'))
  assert.ok(urls.includes('https://tasneem.store/lang/es/'))
  assert.equal(new Set(urls).size,urls.length)
  assert.ok(urls.every(value => {
    const url = new URL(value)
    return url.origin === 'https://tasneem.store' &&
      !url.pathname.split('/').some(segment => ['login','cart','admin','api'].includes(segment))
  }))
  assert.match(sitemap,/<\/urlset>\n$/)
})

test('all 32 languages have working pricing, privacy and terms pages on a narrow phone', async () => {
  assert.equal(new Set(languages.map(([code]) => code)).size,32)
  const browser = await chromium.launch({executablePath})
  try {
    const page = await browser.newPage({locale:'en-US',viewport:{width:320,height:780},reducedMotion:'reduce'})
    const errors = []
    page.on('pageerror',error => errors.push(error.message))
    for (const [lang,name] of languages) {
      const base = lang === 'en' ? '/' : '/lang/' + lang + '/'
      const copy = JSON.parse(readFileSync(new URL('../scripts/site/' + name + '.json',import.meta.url)))
      for (const [path,key] of [['','plans.tasks'],['privacy/','privacy.webBody'],['terms/','terms.billingBody']]) {
        const response = await page.goto(origin + base + path,{waitUntil:'domcontentloaded'})
        assert.equal(response.status(),200,base + path)
        const result = await page.evaluate(async () => {
          await document.fonts.ready
          const root = document.documentElement
          const picker = document.querySelector('#language')
          return {
            lang:root.lang, dir:root.dir, selected:picker.value, options:picker.options.length,
            fits:root.scrollWidth <= innerWidth,
            links:Array.from(document.querySelectorAll('footer nav a'), a => a.pathname),
            body:document.querySelector('main').textContent
          }
        })
        const {body,...layout} = result
        assert.deepEqual(layout,{
          lang, dir:['ar','fa','ur'].includes(lang) ? 'rtl' : 'ltr', selected:lang, options:32,
          fits:true, links:[base + 'terms/',base + 'privacy/']
        },base + path)
        assert.doesNotMatch(body,/\{\{|\}\}|Premium Daily Reminders/)
        assert.ok(body.includes(copy[key]),base + path + ' ' + key)
        if (path === 'privacy/') {
          assert.ok(body.includes('https://www.googleapis.com/auth/calendar.calendarlist.readonly'),base)
          assert.ok(body.includes('https://www.googleapis.com/auth/calendar.events'),base)
          assert.doesNotMatch(body,/auth\/calendar\.readonly/,base)
        }
        if (!path) {
          const price = await page.evaluate(() => {
            document.querySelector('.plan-button').click()
            const dialog = document.querySelector('#download-dialog')
            const text = dialog.querySelector('#dialog-price').textContent
            const fits = dialog.open && dialog.scrollWidth <= dialog.clientWidth
            dialog.close()
            return {text,fits}
          })
          assert.ok(price.fits,lang + ' download dialog')
          assert.match(price.text,/^\$2\.99 USD/)
        }
      }
    }
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
})

test('browser language, shared links and explicit choices keep their priority across pages', async () => {
  assert.equal(languageFor(['xx','pt-BR']),'pt')
  assert.equal(languageFor(['tl-PH']),'fil')
  assert.equal(languageFor(['nb-NO']),'no')
  assert.equal(languageFor(['xx']),'en')
  const browser = await chromium.launch({executablePath})
  try {
    const page = await browser.newPage({locale:'es-ES',reducedMotion:'reduce'})
    page.setDefaultTimeout(7500)
    await page.goto(origin + '/?from=app#quran',{waitUntil:'commit'})
    await page.waitForURL(origin + '/lang/es/?from=app#quran')
    await page.selectOption('#language','ar')
    await page.waitForURL(origin + '/lang/ar/?from=app#quran')
    await page.locator('footer nav a[href$="/privacy/"]').click()
    await page.waitForURL(origin + '/lang/ar/privacy/')
    await page.goto(origin + '/terms/',{waitUntil:'commit'})
    await page.waitForURL(origin + '/lang/ar/terms/')
    await page.goto(origin + '/lang/fil/terms/')
    assert.equal(await page.locator('#language').inputValue(),'fil')
    await page.selectOption('#language','en')
    await page.waitForURL(origin + '/terms/?lang=en')
    await page.locator('header .brand').click()
    await page.waitForURL(origin + '/')
    assert.equal(await page.locator('#language').inputValue(),'en')
  } finally { await browser.close() }
})

test.after(async () => {
  await new Promise(resolve => server.close(resolve))
  globalThis.fetch = realFetch
})
