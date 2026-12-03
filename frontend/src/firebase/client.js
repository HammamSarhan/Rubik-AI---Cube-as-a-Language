import { initializeApp, getApps } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}
export const firebaseReady = Boolean(config.apiKey && config.projectId && config.appId)
export const app = firebaseReady ? (getApps()[0] || initializeApp(config)) : null
const appCheckSiteKey = env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY
const appCheckProvider = appCheckSiteKey
  ? new ReCaptchaEnterpriseProvider(appCheckSiteKey)
  : import.meta.env.DEV && globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN
    ? new ReCaptchaEnterpriseProvider('localhost-debug')
    : null
if (app && appCheckProvider && !globalThis.__rubikAppCheckInitialized) {
  initializeAppCheck(app, { provider: appCheckProvider, isTokenAutoRefreshEnabled: true })
  globalThis.__rubikAppCheckInitialized = true
}
export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null
