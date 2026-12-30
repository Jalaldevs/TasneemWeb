import test from 'node:test'
import assert from 'node:assert/strict'
import { onRequest } from '../functions/api/[[path]].js'

test('proxies API requests to Render while preserving request and response data', async t => {
  let forwarded
  const responseHeaders = { 'Set-Cookie':'__Host-tasneem=session; Path=/; HttpOnly; Secure' }
  t.mock.method(globalThis,'fetch',async request => {
    forwarded = request
    return new Response('ok',{status:200,headers:responseHeaders})
  })

  const request = new Request('https://tasneem.store/api/checkout/cancel?source=web',{
    method:'POST',
    headers:{
      Origin:'https://tasneem.store',
      Cookie:'__Host-tasneem=session',
      'Content-Type':'application/json',
      'X-Tasneem-Account':'123'
    },
    body:JSON.stringify({plan:'monthly'})
  })
  const response = await onRequest({
    request,
    env:{RENDER_API_ORIGIN:'https://tasneemweb.onrender.com'}
  })

  assert.equal(forwarded.url,
    'https://tasneemweb.onrender.com/api/checkout/cancel?source=web')
  assert.equal(forwarded.method,'POST')
  assert.equal(forwarded.headers.get('origin'),'https://tasneem.store')
  assert.equal(forwarded.headers.get('cookie'),'__Host-tasneem=session')
  assert.equal(forwarded.headers.get('x-tasneem-account'),'123')
  assert.equal(await forwarded.text(),JSON.stringify({plan:'monthly'}))
  assert.equal(response.status,200)
  assert.equal(response.headers.get('set-cookie'),responseHeaders['Set-Cookie'])
  assert.equal(await response.text(),'ok')
})

test('rejects a non-HTTPS Render API origin',async () => {
  const request = new Request('https://tasneem.store/api/config')
  await assert.rejects(
    onRequest({request,env:{RENDER_API_ORIGIN:'http://tasneemweb.onrender.com'}}),
    /RENDER_API_ORIGIN must be an HTTPS origin/
  )
})
