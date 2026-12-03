import { geminiReply } from './gemini.js'
const CLOUDFLARE_ENDPOINT = 'https://api.cloudflare.com/client/v4/accounts'
const IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell'

function json(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 1_700_000) throw new Error('Request is too large.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export function devAiGateway(env) {
  return {
    name: 'rubik-dev-ai-gateway',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = new URL(req.url || '/', 'http://vite.local').pathname
        if (!path.startsWith('/api/')) return next()
        if (req.method !== 'POST') return json(res, 405, { error: 'Use POST for AI requests.' })
        try {
          const body = await readJson(req)
          if (path === '/api/chat') {
            const apiKey = env['api-gemini'] || env.GEMINI_API_KEY
            if (!apiKey)
              return json(res, 503, {
                error: 'Add api-gemini to frontend/.env to enable Gemini chat.',
              })
            const result = await geminiReply(
              body,
              apiKey,
              env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
            )
            return json(res, 200, result)
          }
          if (path === '/api/image') {
            const token = env.cloudflare || env.CLOUDFLARE_API_TOKEN
            const accountId = env.accountId || env.CLOUDFLARE_ACCOUNT_ID
            const prompt = String(body.prompt || '').trim()
            if (!token || !accountId)
              return json(res, 503, {
                error: 'Add cloudflare and accountId to frontend/.env to enable image generation.',
              })
            if (!prompt || prompt.length > 2048)
              return json(res, 400, { error: 'Image prompt must contain 1–2048 characters.' })
            const response = await fetch(
              `${CLOUDFLARE_ENDPOINT}/${encodeURIComponent(accountId)}/ai/run/${IMAGE_MODEL}`,
              {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, steps: 4 }),
              },
            )
            const result = await response.json().catch(() => ({}))
            if (!response.ok || !result.result?.image)
              return json(res, response.ok ? 502 : response.status, {
                error: result.errors?.[0]?.message || 'Cloudflare did not return an image.',
              })
            return json(res, 200, { image: `data:image/jpeg;base64,${result.result.image}` })
          }
          return json(res, 404, { error: 'Unknown AI endpoint.' })
        } catch (error) {
          return json(res, error.status || 400, {
            error: error.message || 'Could not read the request.',
          })
        }
      })
    },
  }
}
