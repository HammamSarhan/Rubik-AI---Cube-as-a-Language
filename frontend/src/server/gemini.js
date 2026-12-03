import { buildChatRequest } from '../ai/chatRequest.js'
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'

export async function geminiReply(body, apiKey, model = 'gemini-3.5-flash-lite') {
  const payload = buildChatRequest(body)
  const response = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(payload),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(
      response.status === 429
        ? 'Gemini quota reached. Wait and retry, or check the free quota for this project in AI Studio.'
        : data.error?.message || 'Gemini request failed.',
    )
    error.status = response.status
    throw error
  }
  const text = data.candidates?.[0]?.content?.parts
    ?.filter((p) => p.text && !p.thought)
    .map((p) => p.text)
    .join('\n')
  if (!text) throw new Error('Gemini returned no text. Try a different question.')
  return { text, model }
}
