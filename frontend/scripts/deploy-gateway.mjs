import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { rolldown } from 'rolldown'

const root = fileURLToPath(new URL('../', import.meta.url))
const env = { ...loadEnv('production', root, ''), ...process.env }
const token = env.CLOUDFLARE_API_TOKEN || env.cloudflare
const account = env.CLOUDFLARE_ACCOUNT_ID || env.accountId
const gemini = env.GEMINI_API_KEY || env['api-gemini']
const firebaseKey = env.VITE_FIREBASE_API_KEY || env.apiKey
const project = env.VITE_FIREBASE_PROJECT_ID || env.projectId
const name = 'rubik-ai-gateway'
const api = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account || '')}`

async function cf(path, options = {}) {
  const response = await fetch(api + path, { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || !data.success) throw new Error(`Cloudflare ${response.status} at ${path}. ${response.status === 403 ? 'Check that the token has Workers Scripts Edit access to this account.' : 'Check Workers configuration in the Cloudflare dashboard.'}`)
  return data.result
}

try {
  if (![token, account, gemini, firebaseKey, project].every(Boolean)) throw new Error('Missing Cloudflare, Gemini, or Firebase settings in frontend/.env.')
  // Some restricted tokens can publish scripts but cannot read the account subdomain.
  // The public workers.dev label may also be supplied explicitly; secrets stay in memory.
  let subdomain = env.CLOUDFLARE_WORKERS_SUBDOMAIN
  if (!subdomain) {
    try { subdomain = (await cf('/workers/subdomain')).subdomain } catch { /* Publish the Worker first, then report the missing public URL. */ }
  }
  if (subdomain && !/^[a-z0-9-]+$/i.test(subdomain)) throw new Error('CLOUDFLARE_WORKERS_SUBDOMAIN must be the label before .workers.dev, without a URL.')
  const origins = [...new Set([`https://${project}.web.app`, `https://${project}.firebaseapp.com`, ...(env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean)])]
  const bundle = await rolldown({ input: fileURLToPath(new URL('../worker/index.js', import.meta.url)) })
  const generated = await bundle.generate({ format: 'es', codeSplitting: false })
  await bundle.close()
  const code = generated.output.find(x => x.type === 'chunk')?.code
  if (!code) throw new Error('Worker bundling failed.')
  const metadata = {
    main_module: 'worker.js', compatibility_date: '2026-11-26',
    bindings: [
      { type: 'ai', name: 'AI' },
      { type: 'secret_text', name: 'GEMINI_API_KEY', text: gemini },
      { type: 'plain_text', name: 'GEMINI_MODEL', text: env.GEMINI_MODEL || 'gemini-2.5-flash-lite' },
      { type: 'plain_text', name: 'FIREBASE_API_KEY', text: firebaseKey },
      { type: 'plain_text', name: 'ALLOWED_ORIGINS', text: origins.join(',') },
    ],
  }
  const form = new FormData()
  form.set('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }))
  form.set('worker.js', new Blob([code], { type: 'application/javascript+module' }), 'worker.js')
  await cf(`/workers/scripts/${name}`, { method: 'PUT', body: form })
  console.log('Worker code, AI binding, Firebase settings and Gemini secret uploaded.')
  await cf(`/workers/scripts/${name}/subdomain`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: true, previews_enabled: false }) })
  if (!subdomain) throw new Error('Worker published, but Cloudflare denied reading the public subdomain. Set CLOUDFLARE_WORKERS_SUBDOMAIN in frontend/.env to the label shown under Workers & Pages > Settings > workers.dev, then rerun this command.')
  const url = `https://${name}.${subdomain}.workers.dev`
  const check = await fetch(`${url}/chat`, { method: 'OPTIONS', headers: { Origin: origins[0], 'Access-Control-Request-Method': 'POST' } })
  if (check.status !== 204 || check.headers.get('Access-Control-Allow-Origin') !== origins[0]) throw new Error(`Worker published at ${url}, but CORS verification did not pass. Retry this command after propagation.`)
  const target = new URL('../.env.production.local', import.meta.url)
  const existing = await fs.readFile(target, 'utf8').catch(() => '')
  const line = `VITE_AI_GATEWAY_URL=${url}`
  await fs.writeFile(target, /^VITE_AI_GATEWAY_URL=.*$/m.test(existing) ? existing.replace(/^VITE_AI_GATEWAY_URL=.*$/m, line) : `${existing.trimEnd()}\n${line}\n`)
  console.log(`Gateway deployed and verified: ${url}`)
  console.log('Production URL saved to .env.production.local. Next: npm run deploy:hosting')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
