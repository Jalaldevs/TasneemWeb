import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { planFrom } from '../js/offers.js'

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

test('one-page prices lead, logo loads, and mobile has no horizontal overflow', async () => {
  const source = readFileSync(new URL('../index.html',import.meta.url),'utf8')
  assert.match(source, /<img src="\/assets\/icon\.png"/)
  assert.ok(existsSync(new URL('../assets/icon.png',import.meta.url)))
  const browser = await chromium.launch({executablePath})
  try {
    for (const width of [1440,690,390,320]) {
      const page = await browser.newPage({viewport:{width,height:900}})
      const errors = []
      page.on('pageerror',error => errors.push(error.message))
      await page.route('https://accounts.google.com/gsi/client',route =>
        route.fulfill({contentType:'text/javascript',
          body:'window.google={accounts:{id:{initialize(){},renderButton(el){el.innerHTML="<button>Continue with Google</button>"}}}}'}))
      await page.goto(origin)
      await page.getByRole('button',{name:'Choose monthly'}).waitFor()
      await page.evaluate(() => document.fonts.ready)
      assert.equal(await page.locator('#monthly-price').innerText(),'$2.99')
      assert.equal(await page.locator('#yearly-price').innerText(),'$21.99')
      assert.equal(await page.locator('.card').count(),2)
      assert.equal(await page.getByText('Family Pack').count(),0)
      assert.equal(await page.locator('.brand img').evaluate(img => img.complete && img.naturalWidth > 0),true)
      assert.equal(await page.locator('main > section').count(),1)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true)
      assert.equal(await page.locator('.purchase:disabled').count(),0)
      const month = await page.locator('#monthly-price').boundingBox()
      const year = await page.locator('#yearly-price').boundingBox()
      if (width >= 690) assert.equal(month.y,year.y)
      else assert.ok(month.y < year.y && year.y < 650)
      await page.screenshot({path:'.qa/pricing-final-' + width + '.png',fullPage:true})
      await page.locator('.purchase[data-plan="monthly"]').click()
      const login = page.getByRole('dialog',{name:'Monthly checkout'})
      await login.getByRole('button',{name:'Continue with Google'}).waitFor()
      await page.keyboard.press('Escape')
      assert.equal(await login.isVisible(),false)
      assert.equal(await page.getByRole('link',{name:/App Store/}).getAttribute('href'),
        'https://apps.apple.com/us/app/tasneem/id6768175192')
      assert.deepEqual(errors,[])
      await page.close()
    }
    const page = await browser.newPage()
    await page.route('**/api/config',route => route.fulfill({status:404}))
    await page.goto(origin)
    assert.equal(await page.locator('.purchase:visible').count(),0)
    assert.match(await page.locator('#checkout-note').innerText(),/Subscribe in the app/)
    assert.equal(await page.locator('.store-links a:visible').count(),2)
    for (const legal of ['privacy','terms']) {
      const response = await page.goto(origin + '/' + legal + '/')
      assert.equal(response.status(),200)
      assert.match(await page.locator('h1').innerText(),/Tasneem/)
      assert.equal(await page.locator('.brand img').evaluate(img=>img.naturalWidth>0),true)
      assert.doesNotMatch(await page.locator('main').innerText(),/Family Pack/i)
    }
    await page.close()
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

test('checkout requires a visible confirmation of the Tasneem account', async () => {
  const browser = await chromium.launch({executablePath})
  try {
    const page = await browser.newPage()
    await page.route('https://accounts.google.com/gsi/client',route =>
      route.fulfill({contentType:'text/javascript',
        body:'window.google={accounts:{id:{initialize(o){window.__signIn=o.callback},renderButton(el){const b=document.createElement("button");b.textContent="Continue with Google";b.onclick=()=>window.__signIn({credential:"valid-token-for-user1"});el.append(b)}}}}'}))
    await page.route('**/assets/Purchases.es-*.js',route =>
      route.fulfill({contentType:'text/javascript',body:`
        const make = (name,unit,amount) => ({product:{
          identifier:name,productType:'subscription',presentedOfferingIdentifier:'tasneem_web',
          defaultSubscriptionOption:{priceId:'price-'+name,
            base:{period:{number:1,unit},cycleCount:0,
              price:{amountMicros:amount,formattedPrice:amount===2990000?'$2.99':'$21.99',currency:'USD'}},
            trial:name==='monthly_test' ?
              {period:{number:7,unit:'day'},price:null,cycleCount:1} : null,
            introPrice:null,discount:null}
        }});
        export const Purchases={
          setLogHandler(){},
          configure({appUserId}){return {
            getAppUserId(){return appUserId},
            getCustomerInfo:async()=>({entitlements:{active:{},all:{}},subscriptionsByProductIdentifier:{}}),
            invalidateOfferingsCache(){},
            getOfferings:async()=>({all:{tasneem_web:{
              monthly:make('monthly_test','month',2990000),
              annual:make('annual_test','year',21990000)}}}),
            purchase({rcPackage}){
              window.purchaseAttempt = {appUserId,product:rcPackage.product.identifier}
              throw Object.assign(Error('customer canceled'),{errorCode:1})
            }
          }}
        };
      `}))
    await page.goto(origin)
    await page.getByRole('button',{name:'Choose monthly'}).click()
    await page.getByRole('button',{name:'Continue with Google'}).click()
    const confirmation = page.locator('#checkout-terms')
    await confirmation.waitFor({state:'visible',timeout:10000})
    assert.match(await confirmation.innerText(),/Monthly checkout/)
    await page.screenshot({path:'.qa/account-confirm.png',fullPage:true})
    assert.match(await confirmation.innerText(),/person1@example.test \(google sign-in\)/)
    assert.match(await confirmation.innerText(),/email you enter during payment is for billing/)
    assert.match(await confirmation.innerText(),/7 days free\. Then \$2\.99 USD per month/)
    assert.match(await confirmation.innerText(),/Cancel before the trial ends to avoid the first charge/)
    assert.equal(await page.evaluate(()=>window.purchaseAttempt),undefined)
    await confirmation.getByRole('button',{name:'Cancel'}).click()
    assert.equal(await confirmation.isHidden(),true)
    await page.getByRole('button',{name:'Start 7-day free trial'}).waitFor()
    assert.match(await page.locator('.card').first().locator('.plan-detail').innerText(),/7 days free for this account, then \$2\.99 USD per month/)
    const pending = await page.evaluate(async () => {
      const response = await fetch('/api/account',{headers:{'X-Tasneem-Account':'1'}})
      return (await response.json()).pending
    })
    assert.equal(pending,false)
    await page.getByRole('button',{name:'Choose yearly'}).click()
    await confirmation.waitFor({state:'visible'})
    assert.match(await confirmation.innerText(),/Pay \$21\.99 USD per year starting today/)
    assert.doesNotMatch(await confirmation.innerText(),/7 days free/)
    await confirmation.getByRole('button',{name:'Confirm account and continue'}).click()
    await page.getByText(/Checkout closed/).waitFor()
    assert.deepEqual(await page.evaluate(()=>window.purchaseAttempt),{appUserId:'1',product:'annual_test'})
    await page.reload()
    await page.getByRole('button',{name:'Start 7-day free trial'}).waitFor()
    await page.locator('.purchase[data-plan="monthly"]').click()
    const loggedOut = page.waitForResponse(response=>response.url()===origin+'/api/logout')
    await confirmation.getByRole('button',{name:'Switch account'}).click()
    await loggedOut
    await page.getByRole('button',{name:'Choose monthly'}).waitFor()
    assert.equal(await page.evaluate(async () => (await fetch('/api/session')).status),401)
    await page.close()
  } finally { await browser.close() }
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

test.after(async () => {
  await new Promise(resolve => server.close(resolve))
  globalThis.fetch = realFetch
})
