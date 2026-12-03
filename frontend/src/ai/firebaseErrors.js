export function describeFirebaseAiError(error) {
  const detail = String(error?.message || '')
  const status = detail.match(/\[(\d{3})\s/)?.[1] || ''
  const code = String(error?.code || 'unknown')
  // Keep the backend reason visible without displaying request URLs or key material.
  const reason = detail
    .replace(/^AI: Error fetching from .*?: \[\d{3}[^\]]*\]\s*/, '')
    .replace(/https?:\/\/\S+/g, '[service]')
    .replace(/AIza[\w-]+/g, '[redacted]')
    .slice(0, 600)
  if (/app.?check|attestation/i.test(detail)) return `App Check verification failed. ${reason}`
  if (/API_KEY_SERVICE_BLOCKED|requests to this API.*blocked/i.test(detail))
    return 'Firebase API key restrictions are blocking firebasevertexai.googleapis.com. Add Firebase AI Logic API to the key allowlist.'
  if (/genai config not found/i.test(detail))
    return 'Gemini Developer API provider configuration is missing in Firebase AI Logic.'
  if (/429|quota|resource.exhausted/i.test(detail)) return `Gemini quota limit reached. ${reason}`
  if (status === '404') return `Gemini model unavailable for this Firebase project. ${reason}`
  return `Firebase AI ${status || code}: ${reason || 'The service rejected this request.'}`
}
