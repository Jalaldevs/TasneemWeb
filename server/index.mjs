import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { extname, resolve, sep } from 'node:path'

const port = Number(process.env.PORT || 4173)
const origin = process.env.SITE_ORIGIN || 'http://localhost:' + port
const site = new URL(origin)
if (site.href !== site.origin + '/' || (process.env.NODE_ENV === 'production' && site.protocol !== 'https:')) {
  throw Error('SITE_ORIGIN must be the website origin and HTTPS in production')
}
const backend = process.env.TASNEEM_API_BASE_URL || 'https://tasneemspring.onrender.com/api/v1'
const backendUrl = new URL(backend)
if (backendUrl.protocol !== 'https:' || !/^\/api\/v1\/?$/.test(backendUrl.pathname)) {
  throw Error('TASNEEM_API_BASE_URL must be an HTTPS /api/v1 URL')
}
const api = backendUrl.origin + '/api/v1'
const google = process.env.GOOGLE_WEB_CLIENT_ID ||
  '362864894391-r8qekgdfh0h88hide75bn70qq85vcv9h.apps.googleusercontent.com'
const apple = process.env.APPLE_SERVICE_ID || ''
const appleRedirect = process.env.APPLE_REDIRECT_URI || ''
if (appleRedirect && (new URL(appleRedirect).origin !== site.origin ||
    (process.env.NODE_ENV === 'production' && new URL(appleRedirect).protocol !== 'https:'))) {
  throw Error('APPLE_REDIRECT_URI must be on the website origin')
}
const key = process.env.RC_WEB_PUBLIC_KEY || ''
const sandbox = key.startsWith('rcb_sb_')
const billing = /^rcb_[\w.-]+$/.test(key) && (sandbox ||
  process.env.ENABLE_LIVE_BILLING === 'true' && site.protocol === 'https:') &&
  process.env.RC_OFFERING_ID && process.env.RC_MONTHLY_PRODUCT_ID &&
  process.env.RC_ANNUAL_PRODUCT_ID && process.env.RC_MONTHLY_PRODUCT_ID !== process.env.RC_ANNUAL_PRODUCT_ID
  ? { key, sandbox, offering: process.env.RC_OFFERING_ID,
      monthly: process.env.RC_MONTHLY_PRODUCT_ID, annual: process.env.RC_ANNUAL_PRODUCT_ID } : null
const sessions = new Map()
const pending = new Map()
const cookieName = site.protocol === 'https:' ? '__Host-tasneem' : 'tasneem'
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.webp':'image/webp',
  '.jpeg':'image/jpeg', '.jpg':'image/jpeg',
  '.woff2':'font/woff2', '.svg':'image/svg+xml', '.txt':'text/plain' }
const root = resolve('dist')

function respond(res, status, data) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' })
  res.end(JSON.stringify(data))
}
function setCookie(res, value, age) {
  res.setHeader('Set-Cookie', cookieName + '=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
    age + (site.protocol === 'https:' ? '; Secure' : ''))
}
async function json(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw Error()
  let body = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    body += chunk
    if (body.length > 10000) throw Error()
  }
  return JSON.parse(body)
}
async function spring(path, options) {
  const response = await fetch(api + path, { ...options, redirect:'error', signal:AbortSignal.timeout(20000) })
  if (!response.ok) throw Object.assign(Error('backend unavailable'), { status:response.status })
  return response.json()
}
function access(value) {
  if (typeof value !== 'string' || value.length < 20) throw Error()
  return value
}
function stableId(id) {
  const value = typeof id === 'number' && Number.isSafeInteger(id) ? String(id) : id
  if (typeof value !== 'string' || !/^[1-9]\d{0,18}$/.test(value) ||
      BigInt(value) > 9223372036854775807n) throw Error()
  return value
}
async function status(session) {
  async function get(token) {
    return spring('/subscriptions/status', { headers:{ Authorization:'Bearer ' + token } })
  }
  let body
  try { body = await get(session.access) }
  catch (error) {
    if (error.status !== 401 || !session.refresh) throw error
    if (!session.refreshing) session.refreshing = (async () => {
      const token = await spring('/auth/refresh', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify({refreshToken:session.refresh})
      })
      const fresh = access(token.accessToken)
      const me = await spring('/auth/me', {headers:{Authorization:'Bearer ' + fresh}})
      if (stableId(me.id) !== session.user.id) throw Error()
      session.access = fresh
      if (typeof token.refreshToken === 'string') session.refresh = token.refreshToken
    })().finally(() => { session.refreshing = null })
    await session.refreshing
    body = await get(session.access)
  }
  if (typeof body.isPremium !== 'boolean' || body.entitlementId !== 'premium' ||
      !['webhook','revenuecat'].includes(String(body.source).toLowerCase())) throw Error()
  return { isPremium: body.isPremium }
}
setInterval(() => {
  for (const [id, session] of sessions) if (session.expires <= Date.now()) sessions.delete(id)
  for (const [id, time] of pending) if (time <= Date.now()) pending.delete(id)
}, 60000).unref()

export const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Frame-Options','DENY')
  if (site.protocol === 'https:') res.setHeader('Strict-Transport-Security','max-age=31536000')
  try {
    if (process.env.NODE_ENV === 'production' && req.headers['x-forwarded-proto'] !== 'https') {
      return respond(res,403,{error:'HTTPS required'})
    }
    if (!req.url?.startsWith('/') || req.url.startsWith('//')) return respond(res,404,{error:'Not found'})
    const url = new URL(req.url,origin)
    if (url.pathname.startsWith('/api/')) {
      const post = req.method === 'POST'
      if (post && req.headers.origin !== origin) return respond(res,403,{error:'Origin rejected'})
      if (url.pathname === '/api/config' && req.method === 'GET') {
        return respond(res,200,{ google, apple:apple && appleRedirect ? apple : '',
          appleRedirect:apple && appleRedirect ? appleRedirect : '', billing })
      }
      const raw = (req.headers.cookie || '').split(';').map(x => x.trim())
        .find(x => x.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
      const session = sessions.get(raw)
      if (url.pathname === '/api/login' && post) {
        const input = await json(req)
        if (!['google','apple'].includes(input.provider) || input.provider === 'apple' && (!apple || !appleRedirect)) {
          return respond(res,400,{error:'Provider unavailable'})
        }
        const tokens = await spring('/auth/oauth',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({provider:input.provider,token:access(input.idToken)})
        })
        const accessToken = access(tokens.accessToken)
        const me = await spring('/auth/me',{headers:{Authorization:'Bearer ' + accessToken}})
        const id = stableId(me.id)
        const sid = randomBytes(32).toString('base64url')
        sessions.delete(raw)
        sessions.set(sid,{user:{id,label:String(me.email || me.displayName || 'Tasneem account').slice(0,200),
          provider:input.provider},
          access:accessToken,refresh:tokens.refreshToken,expires:Date.now()+8*3600000})
        setCookie(res,sid,8*3600)
        return respond(res,200,{ok:true})
      }
      if (url.pathname === '/api/logout' && post) {
        sessions.delete(raw)
        setCookie(res,'',0)
        return respond(res,200,{ok:true})
      }
      if (!session || session.expires <= Date.now()) return respond(res,401,{error:'Sign in required'})
      if (url.pathname === '/api/session' && req.method === 'GET') {
        return respond(res,200,{user:session.user})
      }
      if (req.headers['x-tasneem-account'] !== session.user.id) return respond(res,409,{error:'Account changed'})
      if (url.pathname === '/api/account' && req.method === 'GET') {
        try {
          const current = await status(session)
          if (current.isPremium) pending.delete(session.user.id)
          return respond(res,200,{user:session.user,...current,pending:pending.has(session.user.id)})
        } catch { return respond(res,503,{error:'Subscription status unavailable'}) }
      }
      if (url.pathname === '/api/checkout' && post) {
        if (!billing) return respond(res,503,{error:'Web billing unavailable'})
        const input = await json(req)
        if (!['monthly','annual'].includes(input.plan)) return respond(res,400,{error:'Invalid plan'})
        try {
          const current = await status(session)
          if (current.isPremium || pending.has(session.user.id)) {
            return respond(res,409,{error:'Subscription active or confirmation pending'})
          }
          pending.set(session.user.id,Date.now()+15*60000)
          return respond(res,200,{ok:true})
        } catch { return respond(res,503,{error:'Subscription status unavailable'}) }
      }
      if (url.pathname === '/api/checkout/cancel' && post) {
        pending.delete(session.user.id)
        return respond(res,200,{ok:true})
      }
      return respond(res,404,{error:'Not found'})
    }
    if (!['GET','HEAD'].includes(req.method)) return respond(res,405,{error:'Method not allowed'})
    let path = url.pathname
    if (path === '/') path = '/index.html'
    if (path === '/privacy' || path === '/privacy/') path = '/privacy/index.html'
    if (path === '/terms' || path === '/terms/') path = '/terms/index.html'
    const file = resolve(root,'.' + decodeURIComponent(path))
    if ((!file.startsWith(root + sep) && file !== root) || !mime[extname(file)]) {
      return respond(res,404,{error:'Not found'})
    }
    const body = await readFile(file)
    res.writeHead(200,{ 'Content-Type':mime[extname(file)], 'Cache-Control':'no-cache' })
    res.end(req.method === 'HEAD' ? undefined : body)
  } catch {
    return respond(res,503,{error:'Service unavailable'})
  }
}).listen(port,'0.0.0.0',()=>console.log('Tasneem store on port '+port))
