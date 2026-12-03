import { useState } from 'react'
import { login, register, resetPassword } from '../services/auth'

export default function AuthDialog({ onClose }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'reset') await resetPassword(email)
      else if (mode === 'register') await register(email, password)
      else await login(email, password)
      onClose()
    } catch (e) {
      setError(e.message || 'Could not complete that request.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="auth-dialog">
        <button className="icon-button modal-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <span className="eyebrow">YOUR CREATIVE SPACE</span>
        <h2>
          {mode === 'register'
            ? 'Create your account'
            : mode === 'reset'
              ? 'Reset password'
              : 'Welcome back'}
        </h2>
        <p>Sign in to keep your cube studies close.</p>
        <form onSubmit={submit}>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          {mode !== 'reset' && (
            <label>
              Password
              <input
                type="password"
                minLength="6"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </label>
          )}
          {error && <div className="form-error">{error}</div>}
          <button className="primary-button full-button" disabled={busy}>
            {busy
              ? 'One moment…'
              : mode === 'register'
                ? 'Create account'
                : mode === 'reset'
                  ? 'Send reset link'
                  : 'Sign in'}
          </button>
        </form>
        <div className="auth-switch">
          {mode === 'login' && (
            <>
              <button onClick={() => setMode('reset')}>Forgot password?</button>
              <span>·</span>
              <button onClick={() => setMode('register')}>Create account</button>
            </>
          )}
          {mode !== 'login' && <button onClick={() => setMode('login')}>Back to sign in</button>}
        </div>
      </section>
    </div>
  )
}
