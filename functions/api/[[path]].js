export async function onRequest({ request, env }) {
  if (!env.RENDER_API_ORIGIN) {
    throw new Error('RENDER_API_ORIGIN is required')
  }

  const origin = new URL(env.RENDER_API_ORIGIN)
  if (origin.protocol !== 'https:' || origin.pathname !== '/' ||
      origin.search || origin.hash || origin.username || origin.password) {
    throw new Error('RENDER_API_ORIGIN must be an HTTPS origin')
  }

  const incoming = new URL(request.url)
  const upstream = new URL(incoming.pathname + incoming.search, origin)
  return fetch(new Request(upstream, request))
}
