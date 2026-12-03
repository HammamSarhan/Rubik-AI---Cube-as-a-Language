import { auth } from '../firebase/client'

const configuredBase = import.meta.env.VITE_AI_GATEWAY_URL?.trim()
const base = (configuredBase || '/api').replace(/\/$/, '')

async function request(path, body) {
  if (import.meta.env.PROD && !configuredBase) {
    throw new Error(
      'Cloudflare image generation is not configured. Set VITE_AI_GATEWAY_URL to your deployed Worker URL and redeploy. Gemini chat can run separately through Firebase AI Logic.',
    )
  }
  await auth?.authStateReady()
  const token = await auth?.currentUser?.getIdToken()
  if (!token) throw new Error('Sign in to use Gemini chat and generate images.')
  const response = await fetch(`${base}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error(
      'The AI endpoint returned a web page instead of JSON. Check VITE_AI_GATEWAY_URL: Firebase Hosting cannot run the local /api proxy.',
    )
  }
  const data = await response.json().catch(() => {
    throw new Error('The AI gateway returned invalid JSON. Please retry.')
  })
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('The AI gateway returned an invalid response.')
  if (!response.ok)
    throw new Error(
      typeof data.error === 'string' ? data.error : `AI request failed (${response.status}).`,
    )
  return data
}

export async function sendCubeChat(
  message,
  { history = [], images = [], cubeContext = null, task = 'chat' } = {},
) {
  const body = { message, history, images, cubeContext, task }
  // Firebase AI Logic provides its own managed proxy; it never needs the private Gemini key.
  const useFirebase =
    import.meta.env.VITE_GEMINI_TRANSPORT === 'firebase' ||
    (import.meta.env.PROD && !configuredBase && import.meta.env.VITE_GEMINI_TRANSPORT !== 'gateway')
  const result = useFirebase
    ? await (await import('./firebaseGemini')).firebaseGeminiReply(body)
    : await request('chat', body)
  if (typeof result.text !== 'string' || !result.text.trim())
    throw new Error(
      'The AI gateway returned no text. Check that its /chat endpoint is deployed correctly.',
    )
  return result
}

export async function interpretCube(analysis, parameters) {
  const result = await sendCubeChat(
    'Interpret the current cube arrangement as an artistic direction. Return JSON only with title, description, and imagePrompt.',
    { cubeContext: { analysis, visualParameters: parameters }, task: 'interpret' },
  )
  const text = result.text.replace(/^```(?:json)?\s*|\s*```$/g, '')
  try {
    const data = JSON.parse(text)
    if (
      !data ||
      ['title', 'description', 'imagePrompt'].some(
        (key) => typeof data[key] !== 'string' || !data[key].trim(),
      )
    )
      throw new Error('Missing fields')
    return data
  } catch {
    throw new Error('Gemini returned an unreadable interpretation. Try again.')
  }
}

export async function generateCubeArtwork(prompt) {
  const result = await request('image', { prompt })
  if (typeof result.image !== 'string' || !result.image.startsWith('data:image/'))
    throw new Error('Cloudflare returned no image.')
  return result.image
}
