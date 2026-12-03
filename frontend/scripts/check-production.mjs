import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
const root = fileURLToPath(new URL('../', import.meta.url))
const env = { ...loadEnv('production', root, ''), ...process.env }
if (
  env.VITE_GEMINI_TRANSPORT !== 'gateway' &&
  (!env.VITE_AI_GATEWAY_URL || env.VITE_GEMINI_TRANSPORT === 'firebase')
) {
  if (
    !(env.apiKey || env.VITE_FIREBASE_API_KEY) ||
    !(env.projectId || env.VITE_FIREBASE_PROJECT_ID)
  ) {
    console.error('Firebase settings are missing for Firebase AI Logic.')
    process.exit(1)
  }
  console.log('Gemini uses Firebase AI Logic. Enable AI Logic and App Check in Firebase Console.')
  if (!env.VITE_AI_GATEWAY_URL)
    console.log('Cloudflare image generation still needs a deployed Worker URL.')
  process.exit(0)
}
try {
  const url = new URL(env.VITE_AI_GATEWAY_URL || '')
  if (url.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(url.hostname))
    throw new Error()
  console.log('Production AI gateway URL is configured.')
} catch {
  console.error(
    'Production AI gateway missing. Run npm run deploy:gateway first, or set VITE_AI_GATEWAY_URL in .env.production.local to your deployed Worker URL.',
  )
  process.exitCode = 1
}
