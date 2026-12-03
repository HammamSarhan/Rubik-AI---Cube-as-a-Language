import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai'
import { app, auth } from '../firebase/client'
import { buildChatRequest } from './chatRequest'
import { describeFirebaseAiError } from './firebaseErrors'

export async function firebaseGeminiReply(body) {
  if (!app || !auth) throw new Error('Firebase is not configured for this app.')
  await auth.authStateReady()
  if (!auth.currentUser) throw new Error('Sign in to use Gemini chat.')
  const modelName = import.meta.env.VITE_GEMINI_MODEL || 'gemini-3.5-flash-lite'
  const { systemInstruction, generationConfig, ...request } = buildChatRequest(body)
  const ai = getAI(app, { backend: new GoogleAIBackend() })
  const model = getGenerativeModel(ai, { model: modelName, systemInstruction, generationConfig })
  try {
    const result = await model.generateContent(request)
    const text = result.response.text()
    if (!text?.trim()) throw new Error('Gemini returned no text. Try a different question.')
    return { text, model: modelName }
  } catch (error) {
    throw new Error(describeFirebaseAiError(error), { cause: error })
  }
}
