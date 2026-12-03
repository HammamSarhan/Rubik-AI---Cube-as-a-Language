import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { devAiGateway } from './src/server/devAiGateway.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [tailwindcss(), react(), devAiGateway(env)],
    define: {
      'import.meta.env.VITE_FIREBASE_API_KEY': JSON.stringify(
        env.apiKey || env.VITE_FIREBASE_API_KEY || '',
      ),
      'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': JSON.stringify(
        env.authDomain || env.VITE_FIREBASE_AUTH_DOMAIN || '',
      ),
      'import.meta.env.VITE_FIREBASE_PROJECT_ID': JSON.stringify(
        env.projectId || env.VITE_FIREBASE_PROJECT_ID || '',
      ),
      'import.meta.env.VITE_FIREBASE_STORAGE_BUCKET': JSON.stringify(
        env.storageBucket || env.VITE_FIREBASE_STORAGE_BUCKET || '',
      ),
      'import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID': JSON.stringify(
        env.messagingSenderId || env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
      ),
      'import.meta.env.VITE_FIREBASE_APP_ID': JSON.stringify(
        env.appId || env.VITE_FIREBASE_APP_ID || '',
      ),
      'import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY': JSON.stringify(
        env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY || '',
      ),
      'import.meta.env.VITE_AI_GATEWAY_URL': JSON.stringify(env.VITE_AI_GATEWAY_URL || ''),
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'firebase-ai', test: /node_modules[\\/]@firebase[\\/]ai[\\/]/ },
              { name: 'firebase-auth', test: /node_modules[\\/]@firebase[\\/]auth[\\/]/ },
              { name: 'firebase-firestore', test: /node_modules[\\/]@firebase[\\/]firestore[\\/]/ },
              { name: 'firebase', test: /node_modules[\\/](@?firebase|firebase)[\\/]/ },
              { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            ],
          },
        },
      },
    },
  }
})
