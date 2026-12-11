import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) return <Navigate to={user.role === 'admin' ? '/dashboard' : '/my-dashboard'} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const loggedInUser = await login(email, password)
      navigate(loggedInUser.role === 'admin' ? '/dashboard' : '/my-dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <section className="login-brand-panel">
        <div className="brand brand-on-dark"><span className="brand-mark">H</span><span>harmony<span className="brand-light">HR</span></span></div>
        <div className="login-message"><div className="eyebrow light-eyebrow"><span /> PEOPLE OPERATIONS, SIMPLIFIED</div><h1>Great teams<br />start with <em>great care.</em></h1><p>Everything your people need to do their best work, in one thoughtful place.</p></div>
        <div className="login-panel-foot"><span>Designed for people. Built for work.</span><span>01 — 03</span></div>
        <div className="decorative-orbit orbit-one" /><div className="decorative-orbit orbit-two" />
      </section>
      <section className="login-form-panel">
        <div className="login-form-wrap">
          <div className="eyebrow"><span /> YOUR WORKSPACE</div><h2>Welcome back</h2><p className="login-subtitle">Sign in to continue to your HR workspace.</p>
          <form onSubmit={handleSubmit} className="login-form">
            <label htmlFor="email">Work email</label><input id="email" type="email" autoComplete="username" placeholder="you@company.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <div className="password-label"><label htmlFor="password">Password</label></div><input id="password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="primary-button login-button" type="submit" disabled={loading}>{loading ? <><span className="spinner" /> Signing you in...</> : <>Sign in <span>→</span></>}</button>
          </form>
          <p className="login-help">Having trouble signing in? <a href="mailto:hr@company.com">Contact your administrator</a></p>
        </div>
        <div className="login-copyright">© 2026 Harmony HR <span>Privacy&nbsp;&nbsp; · &nbsp;&nbsp;Help</span></div>
      </section>
    </div>
  )
}
