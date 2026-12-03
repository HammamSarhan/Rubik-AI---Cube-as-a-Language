import { geminiReply } from '../src/server/gemini.js'
const IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell'

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || ''
  const allowed = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  if (!origin || !allowed.includes(origin)) return null
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  })
}

async function bodyOf(request) {
  const raw = await request.text()
  if (raw.length > 1_700_000) throw new Error('Request is too large.')
  return JSON.parse(raw)
}

async function authenticatedUser(request, env) {
  const token = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!token || !env.FIREBASE_API_KEY) return null
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
    },
  )
  const data = await response.json().catch(() => ({}))
  return response.ok ? data.users?.[0]?.localId || null : null
}

async function handleChat(request, env, headers) {
  if (!env.GEMINI_API_KEY)
    return json({ error: 'Gemini API secret is missing from the Worker.' }, 503, headers)
  const body = await bodyOf(request)
  return json(
    await geminiReply(body, env.GEMINI_API_KEY, env.GEMINI_MODEL || 'gemini-3.5-flash-lite'),
    200,
    headers,
  )
}

async function handleImage(request, env, headers) {
  const body = await bodyOf(request)
  const prompt = String(body.prompt || '').trim()
  if (!prompt || prompt.length > 2048)
    return json({ error: 'Image prompt must contain 1–2048 characters.' }, 400, headers)
  try {
    const result = await env.AI.run(IMAGE_MODEL, { prompt, steps: 4 })
    if (!result?.image) return json({ error: 'Cloudflare did not return an image.' }, 502, headers)
    return json({ image: `data:image/jpeg;base64,${result.image}` }, 200, headers)
  } catch (error) {
    return json({ error: error.message || 'Cloudflare image generation failed.' }, 502, headers)
  }
}

export default {
  async fetch(request, env) {
    const headers = corsHeaders(request, env)
    if (!headers) return json({ error: 'Origin is not allowed.' }, 403)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (request.method !== 'POST') return json({ error: 'Use POST for AI requests.' }, 405, headers)
    try {
      if (!(await authenticatedUser(request, env)))
        return json(
          { error: 'Sign in with Firebase before using Gemini or image generation.' },
          401,
          headers,
        )
      const path = new URL(request.url).pathname
      if (path.endsWith('/chat')) return await handleChat(request, env, headers)
      if (path.endsWith('/image')) return await handleImage(request, env, headers)
      return json({ error: 'Unknown AI endpoint.' }, 404, headers)
    } catch (error) {
      return json({ error: error.message || 'AI request failed.' }, error.status || 400, headers)
    }
  },
}
