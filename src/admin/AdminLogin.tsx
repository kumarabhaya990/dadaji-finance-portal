import { useState } from 'react'
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  KeyRound
} from 'lucide-react'

import { supabase } from '../services/supabase'

type AdminLoginProps = {
  onLogin: () => void
  onBack: () => void
}

function AdminLogin({ onLogin, onBack }: AdminLoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        })

      if (loginError || !data.user) {
        setError(`Login failed: ${loginError?.message || 'User not found'}`)
        return
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, role')
        .eq('id', data.user.id)
        .maybeSingle()

      if (profileError) {
        setError(`Profile error: ${profileError.message}`)
        await supabase.auth.signOut()
        return
      }

      if (!profile) {
        setError(`Profile not found for User ID: ${data.user.id}`)
        await supabase.auth.signOut()
        return
      }

      if (profile.role !== 'admin') {
        setError(`Access denied. Database role received: ${profile.role}`)
        await supabase.auth.signOut()
        return
      }

      onLogin()

    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">

        <button className="login-back-button" onClick={onBack}>
          ← Back to Portal Selection
        </button>

        <div className="admin-login-logo">
          <ShieldCheck size={32} />
        </div>

        <div className="admin-login-heading">
          <h1>Admin Portal</h1>
          <p>Secure administrator access</p>
        </div>

        <div className="admin-security-badge">
          <KeyRound size={15} />
          <span>PROTECTED ADMIN ACCESS</span>
        </div>

        <form onSubmit={handleSubmit}>
          <label>Admin Email</label>

          <div className="admin-login-input">
            <Mail size={19} />
            <input
              type="email"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <label>Password</label>

          <div className="admin-login-input">
            <Lock size={19} />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <div className="admin-login-options">
            <span>Authorized administrators only</span>
            <button
              type="button"
              onClick={() => setError('Contact your system administrator for password recovery.')}
            >
              Forgot Password?
            </button>
          </div>

          {error && (
            <div className="admin-login-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="admin-login-submit"
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Secure Login'}
            {!loading && <ArrowRight size={19} />}
          </button>
        </form>

        <div className="admin-login-footer">
          <ShieldCheck size={16} />
          <span>Your administrator access is protected.</span>
        </div>
      </div>

      <p className="admin-login-copyright">
        © 2026 Dadaji Finance Portal. All Rights Reserved.
      </p>
    </div>
  )
}

export default AdminLogin