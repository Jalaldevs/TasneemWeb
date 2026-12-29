import { planFrom } from './offers.js'
const $ = selector => document.querySelector(selector)
const platform = navigator.userAgentData?.platform || navigator.platform
const userAgent = navigator.userAgent
const isAppleDevice = /^(macOS|Mac|iPhone|iPad|iPod)/i.test(platform) ||
  /iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(userAgent)
$('#header-download').href = isAppleDevice
  ? 'https://apps.apple.com/us/app/tasneem/id6768175192'
  : 'https://play.google.com/store/apps/details?id=com.jalaldevs.tasneem'
const status = $('#account-status')
const terms = $('#checkout-terms')
const login = $('#sign-in')
const buttons = [...document.querySelectorAll('.purchase')]
const names = {monthly:'Monthly',annual:'Yearly'}
let config
let account
let client
const plans = new Map()
let busy = false
let selected
let providersLoaded = false

function message(value) { status.textContent = value }

async function confirmedAccount(plan, user) {
  $('#review-title').textContent = names[selected] + ' checkout'
  $('#review-account').textContent = 'Premium will unlock for ' + user.label +
    ' (' + user.provider + ' sign-in). Use this account in the app.'
  const rate = plan.price + ' ' + plan.currency + ' per ' + plan.interval
  $('#review-price').textContent = plan.trial ?
    '7 days free. Then ' + rate + ' until canceled. Cancel before the trial ends to avoid the first charge.' :
    'Pay ' + rate + ' starting today. Renews automatically until canceled.'
  terms.returnValue = 'cancel'
  const result = new Promise(resolve => {
    terms.addEventListener('close',() => resolve(terms.returnValue),{once:true})
  })
  terms.showModal()
  const action = await result
  if (action === 'switch') {
    await api('logout',{method:'POST'})
    location.reload()
  }
  return action === 'pay'
}
function management(info) {
  const url = info?.managementURL
  let allowed = false
  try {
    const link = new URL(url)
    allowed = link.protocol === 'https:' && !link.username && !link.password && !link.port &&
      ['billing.revenuecat.com','api.revenuecat.com','billing.stripe.com',
        'apps.apple.com','play.google.com'].includes(link.hostname)
  } catch { /* No management URL for this customer. */ }
  if (allowed) {
    const link = document.createElement('a')
    link.href = url
    link.textContent = 'Manage subscription'
    link.rel = 'noreferrer'
    status.append(' ',link)
  } else {
    status.append(' For web billing, use the portal link in your billing email.')
  }
}
function buttonState() {
  $('#refresh-button').disabled = busy
  $('#logout-button').disabled = busy
  for (const button of buttons) {
    const cadence = button.dataset.plan
    const plan = plans.get(cadence)
    button.hidden = !config?.billing || !!account && (account.isPremium || account.pending || !plan)
    button.disabled = busy || button.hidden
    button.firstChild.textContent = busy && selected === cadence ? 'Opening checkout… ' :
      plan?.trial ? 'Start 7-day free trial ' : 'Choose ' + names[cadence].toLowerCase() + ' '
  }
}
async function api(path, options = {}) {
  const result = await fetch('/api/' + path,{
    cache:'no-store',...options,headers:{
      ...(account ? {'X-Tasneem-Account':account.user.id} : {}),
      ...(options.body ? {'Content-Type':'application/json'} : {}), ...options.headers
    }
  })
  if (!result.ok) throw Error(result.status === 401 ? 'Please sign in again.' :
    result.status === 409 ? 'A subscription is already active or being confirmed.' :
    'Tasneem could not verify your account. Please try again.')
  return result.json()
}
async function loadScript(src) {
  if (document.querySelector('script[src="' + src + '"]')) return
  await new Promise((resolve,reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = resolve
    script.onerror = reject
    document.head.append(script)
  })
}
async function signIn(provider, idToken) {
  if (busy || !login.open) return
  busy = true
  $('#login-status').textContent = 'Signing in to Tasneem…'
  login.querySelector('.providers').inert = true
  login.querySelector('.dismiss').disabled = true
  buttonState()
  try {
    await api('login',{method:'POST',body:JSON.stringify({provider,idToken})})
    await loadAccount()
    login.close()
  } catch {
    $('#login-status').textContent = 'Sign-in failed. Please try again.'
    return
  } finally {
    busy = false
    login.querySelector('.providers').inert = false
    login.querySelector('.dismiss').disabled = false
    buttonState()
  }
  if (plans.has(selected)) await buy(selected)
}
function showPlan(cadence, plan) {
  const card = $('.purchase[data-plan="' + cadence + '"]').closest('.card')
  const price = card.querySelector('.price')
  const interval = card.querySelector('.interval')
  const detail = card.querySelector('.plan-detail')
  if (!plan) {
    card.classList.add('unavailable')
    price.textContent = 'Unavailable'
    interval.textContent = ''
    detail.textContent = 'This plan is not offered for this account right now.'
    return
  }
  card.classList.remove('unavailable')
  price.textContent = plan.price
  interval.textContent = plan.currency + ' / ' + plan.interval
  detail.textContent = plan.trial ?
    '7 days free for this account, then ' + plan.price + ' ' + plan.currency +
      ' per ' + plan.interval + ' until canceled.' :
    'Renews at ' + plan.price + ' ' + plan.currency + ' per ' + plan.interval + ' until canceled.'
}
async function refresh() {
  if (!account) return
  message('Checking your subscription…')
  try {
    account = await api('account')
    if (account.isPremium) {
      message('Premium is active. Sign in to the Tasneem mobile app with this same account.')
      $('#refresh-button').hidden = false
      $('#logout-button').hidden = false
      const info = await client?.getCustomerInfo().catch(() => null)
      if (info) management(info)
    } else if (account.pending) {
      message('Waiting for Tasneem to verify your purchase. Please refresh in a moment. Do not buy again.')
      $('#refresh-button').hidden = false
    } else {
      message('Signed in as ' + account.user.label + '.')
    }
    buttonState()
  } catch {
    message('We couldn’t verify your subscription. Refresh to try again.')
    plans.clear()
    buttonState()
  }
}
async function offerings() {
  if (!account || !config.billing) return
  if (!account.isPremium && !account.pending) message('Loading live prices for your account…')
  try {
    const { Purchases } = await import('@revenuecat/purchases-js')
    Purchases.setLogHandler(() => {})
    client ??= Purchases.configure({apiKey:config.billing.key,appUserId:account.user.id})
    if (client.getAppUserId() !== account.user.id) throw Error()
    const info = await client.getCustomerInfo()
    if (account.isPremium) {
      message('Premium is active. Sign in to the Tasneem mobile app with this same account.')
      const entitlement = info.entitlements.all.premium
      const sub = entitlement && info.subscriptionsByProductIdentifier[entitlement.productIdentifier]
      if (sub?.unsubscribeDetectedAt && sub?.expiresDate) {
        message('Renewal is canceled. Premium stays active until ' +
          sub.expiresDate.toLocaleDateString() + '.')
      } else if (sub?.billingIssuesDetectedAt) {
        message('Payment issue. Your account still has Premium while the verified status is active.')
      }
      management(info)
      return
    }
    if (account.pending) return
    if (info.entitlements.active.premium) {
      message('RevenueCat shows Premium for this account. Waiting for Tasneem to verify it. Please refresh.')
      return
    }
    const offers = await client.getOfferings({offeringIdentifier:config.billing.offering})
    const offering = offers.all[config.billing.offering]
    for (const cadence of ['monthly','annual']) {
      const plan = planFrom(offering,cadence,config.billing)
      if (plan) plans.set(cadence,plan)
      showPlan(cadence,plan)
    }
    $('#price-note').textContent = 'Prices for your account. Taxes may apply at checkout.'
    message(plans.size ? 'Signed in as ' + account.user.label + '.' :
      'No web plans are available for this account right now.')
    buttonState()
  } catch {
    message(account.isPremium ?
      'Premium is active. For web billing, use the portal link in your billing email. For mobile billing, manage the subscription in its app store.' :
      'Live prices are unavailable. Try refreshing the page. Checkout is paused.')
    buttonState()
  }
}
async function buy(cadence) {
  if (busy || !config.billing) return
  selected = cadence
  if (!account) {
    $('#login-title').textContent = names[cadence] + ' checkout'
    login.showModal()
    if (!providersLoaded) {
      providersLoaded = true
      await loadProviders()
    }
    return
  }
  if (!client || !plans.has(cadence) || account.isPremium || account.pending) return
  busy = true
  buttonState()
  message('Checking your account and the latest offer…')
  let reserved = false
  try {
    const fresh = await api('account')
    if (fresh.user.id !== account.user.id || fresh.isPremium || fresh.pending) throw Error()
    client.invalidateOfferingsCache()
    const latest = await client.getOfferings({offeringIdentifier:config.billing.offering})
    const next = planFrom(latest.all[config.billing.offering],cadence,config.billing)
    const old = plans.get(cadence)
    if (!next || next.price !== old.price || next.currency !== old.currency || next.trial !== old.trial ||
      next.pkg.product.defaultSubscriptionOption.priceId !== old.pkg.product.defaultSubscriptionOption.priceId) {
      showPlan(cadence,next)
      if (next) plans.set(cadence,next)
      else plans.delete(cadence)
      throw Error('Offer changed. Please review the updated terms.')
    }
    const info = await client.getCustomerInfo()
    if (info.entitlements.active.premium) throw Error('This account already has Premium in RevenueCat.')
    if (!await confirmedAccount(next,account.user)) {
      message('Signed in as ' + account.user.label + '.')
      return
    }
    await api('checkout',{method:'POST',body:JSON.stringify({plan:cadence})})
    reserved = true
    await client.purchase({rcPackage:next.pkg,
      purchaseOption:next.pkg.product.defaultSubscriptionOption,
      skipSuccessPage:true})
    message('Purchase submitted. Waiting for verified Premium status…')
    account.pending = true
    buttonState()
    for (let count = 0; count < 7; count++) {
      await new Promise(resolve => setTimeout(resolve,3000 + count * 1000))
      await refresh()
      if (account?.isPremium) break
    }
  } catch (error) {
    if (reserved && error?.errorCode === 1) {
      await api('checkout/cancel',{method:'POST'}).catch(() => {})
      account.pending = false
      message('Checkout closed. You can try again when ready.')
    } else {
      message(error?.message === 'Offer changed. Please review the updated terms.' ? error.message :
        'Checkout could not be confirmed. Refresh your subscription status before trying again.')
      if (reserved) account.pending = true
    }
  } finally { busy = false; buttonState() }
}
async function loadAccount() {
  const session = await api('session')
  account = {user:session.user}
  $('#account').hidden = false
  $('#logout-button').hidden = false
  $('#refresh-button').hidden = false
  await refresh()
  if (typeof account.isPremium === 'boolean') await offerings()
}

async function main() {
  try { config = await api('config') }
  catch { return } // Static previews can still show prices and store links.
  if (!config.billing) return
  $('#checkout-note').hidden = true
  $('#price-note').textContent = 'Prices shown in USD. Choose a plan to check your local price and 7-day free trial eligibility.'
  for (const button of buttons) button.addEventListener('click',() => buy(button.dataset.plan))
  login.addEventListener('cancel',event => { if (busy) event.preventDefault() })
  $('#refresh-button').addEventListener('click',() => location.reload())
  $('#logout-button').addEventListener('click',async () => {
    try { await api('logout',{method:'POST'}) } finally { location.reload() }
  })
  try { await loadAccount() }
  catch { account = null }
  buttonState()
}

async function loadProviders() {
  try {
    await loadScript('https://accounts.google.com/gsi/client')
    window.google.accounts.id.initialize({
      client_id:config.google,
      callback:response => { if (response.credential) void signIn('google',response.credential) }
    })
    window.google.accounts.id.renderButton($('#google-button'),{theme:'outline',size:'large',text:'continue_with'})
  } catch {
    $('#login-status').textContent = 'Google sign-in could not load. Check your connection and try again.'
    const retry = document.createElement('button')
    retry.textContent = 'Retry sign-in'
    retry.addEventListener('click',() => location.reload())
    $('#google-button').append(retry)
  }
  if (config.apple && config.appleRedirect) {
    const button = document.createElement('button')
    button.textContent = 'Continue with Apple'
    $('#google-button').after(button)
    button.addEventListener('click',async () => {
      try {
        await loadScript('https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js')
        window.AppleID.auth.init({clientId:config.apple,scope:'name email',redirectURI:config.appleRedirect,
          state:crypto.randomUUID(),nonce:crypto.randomUUID(),usePopup:true})
        const result = await window.AppleID.auth.signIn()
        if (result.authorization?.id_token) await signIn('apple',result.authorization.id_token)
      } catch { $('#login-status').textContent = 'Apple sign-in did not finish. Please try again.' }
    })
  }
}
void main()
