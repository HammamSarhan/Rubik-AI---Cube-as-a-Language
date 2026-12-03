export function buildChatRequest(body) {
  const message = String(body.message || '').trim()
  if (!message || message.length > 4000) throw new Error('Message must contain 1–4000 characters.')
  const history = Array.isArray(body.history)
    ? body.history
        .slice(-16)
        .filter((x) => ['user', 'assistant'].includes(x.role) && typeof x.text === 'string')
        .map((x) => ({
          role: x.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: x.text.slice(0, 5000) }],
        }))
    : []
  const context = body.cubeContext ? JSON.stringify(body.cubeContext).slice(0, 5000) : ''
  const languageInstruction =
    'Always respond in English. Use English for every explanation, greeting, question, and JSON string value, regardless of the interface language, the language of the user message, or earlier conversation turns. Do not switch to Spanish or any other language. '
  const images = (Array.isArray(body.images) ? body.images : []).slice(0, 6).map((image) => {
    const match =
      typeof image === 'string' &&
      image.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/)
    if (!match || match[2].length > 250_000) throw new Error('Invalid or oversized cube photo.')
    return { inlineData: { mimeType: `image/${match[1]}`, data: match[2] } }
  })
  return {
    systemInstruction: {
      role: 'system',
      parts: [
        {
          text:
            languageInstruction +
            (body.task === 'interpret'
              ? 'Return JSON only with string fields title, description, imagePrompt. Interpret the supplied cube measurements as an art direction.'
              : 'You are RUBIK AI. Help with Rubik cube notation, patterns and creativity. Never invent a solution to a specific scrambled cube; the app has a deterministic solver. Cube measurements: ' +
                context),
        },
      ],
    },
    contents: [
      ...history,
      {
        role: 'user',
        parts: [{ text: message + (body.task === 'interpret' ? '\n' + context : '') }, ...images],
      },
    ],
    generationConfig: {
      maxOutputTokens: 2048,
      ...(body.task === 'interpret' ? { responseMimeType: 'application/json' } : {}),
    },
  }
}
