import { useState } from 'react'
import {
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  Loader2,
  KeyRound
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './ChangePassword.css'

export default function ChangePassword() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const validatePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return 'Please fill in all password fields.'
    }

    if (newPassword.length < 8) {
      return 'New password must contain at least 8 characters.'
    }

    if (!/[A-Z]/.test(newPassword)) {
      return 'Password must contain at least one uppercase letter.'
    }

    if (!/[a-z]/.test(newPassword)) {
      return 'Password must contain at least one lowercase letter.'
    }

    if (!/[0-9]/.test(newPassword)) {
      return 'Password must contain at least one number.'
    }

    if (newPassword === currentPassword) {
      return 'New password must be different from current password.'
    }

    if (newPassword !== confirmPassword) {
      return 'New password and confirm password do not match.'
    }

    return ''
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    const validationError = validatePassword()

    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)

    try {
      // Get currently logged-in admin
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError

      if (!user || !user.email) {
        throw new Error('Admin session not found. Please login again.')
      }

      // Verify current password
      const { error: verifyError } =
        await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword
        })

      if (verifyError) {
        throw new Error('Current password is incorrect.')
      }

      // Update password in Supabase Auth
      const { error: updateError } =
        await supabase.auth.updateUser({
          password: newPassword
        })

      if (updateError) throw updateError

      setSuccess('Your password has been changed successfully!')

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to change password. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const passwordStrength = () => {
    let score = 0

    if (newPassword.length >= 8) score++
    if (/[A-Z]/.test(newPassword)) score++
    if (/[a-z]/.test(newPassword)) score++
    if (/[0-9]/.test(newPassword)) score++
    if (/[^A-Za-z0-9]/.test(newPassword)) score++

    return score
  }

  const strength = passwordStrength()

  const getStrengthLabel = () => {
    if (!newPassword) return ''
    if (strength <= 2) return 'Weak'
    if (strength <= 4) return 'Medium'
    return 'Strong'
  }

  return (
    <div className="change-password-page">

      {/* Header */}
      <div className="change-password-header">
        <div className="change-password-header-icon">
          <LockKeyhole size={27} />
        </div>

        <div>
          <h2>Change Password</h2>
          <p>Update your administrator account password securely.</p>
        </div>
      </div>

      <div className="change-password-layout">

        {/* Form */}
        <div className="change-password-card">

          <div className="change-password-card-heading">
            <div className="change-password-heading-icon">
              <KeyRound size={21} />
            </div>

            <div>
              <h3>Update Your Password</h3>
              <p>Enter your current password and choose a new one.</p>
            </div>
          </div>

          {error && (
            <div className="change-password-alert error">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="change-password-alert success">
              <CheckCircle size={18} />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword}>

            {/* Current Password */}
            <div className="change-password-field">
              <label>Current Password</label>

              <div className="change-password-input">
                <LockKeyhole size={17} />

                <input
                  type={showCurrent ? 'text' : 'password'}
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  aria-label="Toggle current password visibility"
                >
                  {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="change-password-field">
              <label>New Password</label>

              <div className="change-password-input">
                <KeyRound size={17} />

                <input
                  type={showNew ? 'text' : 'password'}
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  aria-label="Toggle new password visibility"
                >
                  {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {newPassword && (
                <div className="password-strength">
                  <div className="password-strength-bars">
                    {[1, 2, 3, 4, 5].map(item => (
                      <span
                        key={item}
                        className={item <= strength ? `active level-${strength}` : ''}
                      />
                    ))}
                  </div>

                  <small>
                    Password strength: <strong>{getStrengthLabel()}</strong>
                  </small>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="change-password-field">
              <label>Confirm New Password</label>

              <div className="change-password-input">
                <ShieldCheck size={17} />

                <input
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="change-password-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="change-password-spin" size={18} />
                  Updating Password...
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  Update Password
                </>
              )}
            </button>

          </form>
        </div>

        {/* Security Information */}
        <div className="change-password-security">

          <div className="security-icon">
            <ShieldCheck size={30} />
          </div>

          <h3>Password Security</h3>

          <p>
            Keep your administrator account secure by using a strong,
            unique password.
          </p>

          <div className="security-divider" />

          <h4>Password Requirements</h4>

          <ul>
            <li>At least 8 characters</li>
            <li>One uppercase letter (A-Z)</li>
            <li>One lowercase letter (a-z)</li>
            <li>At least one number (0-9)</li>
            <li>Use a unique password</li>
          </ul>

          <div className="security-warning">
            <LockKeyhole size={17} />
            <span>
              Never share your administrator password with anyone.
            </span>
          </div>

        </div>

      </div>
    </div>
  )
}