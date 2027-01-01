import { useState } from 'react'
import { supabase } from './services/supabase'
import { User, UserPlus, LogIn, ArrowRight } from 'lucide-react'

type Props = {
  onAuthSuccess: () => void
}

export default function MemberAuth({ onAuthSuccess }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [generatedId, setGeneratedId] = useState('')

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [userId, setUserId] = useState('')
  const [sponsorUserId, setSponsorUserId] = useState('')
  const [placementPosition, setPlacementPosition] = useState<'left' | 'right'>('left')

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '14px',
    borderRadius: '10px',
    border: '1px solid #34415d',
    background: '#172541',
    color: '#ffffff',
    outline: 'none',
    boxSizing: 'border-box',
    fontSize: '14px'
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: '7px',
    color: '#cbd5e1',
    fontSize: '13px',
    fontWeight: 600
  }

  // MEMBER REGISTRATION
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setGeneratedId('')
    setLoading(true)

    try {
      if (!fullName.trim()) {
        throw new Error('Please enter your full name.')
      }

      if (!/^\d{10}$/.test(phone)) {
        throw new Error('Please enter a valid 10-digit phone number.')
      }

      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.')
      }

      const cleanSponsorId = sponsorUserId.trim().toUpperCase()

      // VERIFY SPONSOR ID BEFORE REGISTRATION
      if (cleanSponsorId) {
        const { data: sponsor, error: sponsorError } =
          await supabase.rpc('verify_sponsor_id', {
            p_sponsor_user_id: cleanSponsorId
          })

        if (sponsorError) throw sponsorError

        if (!sponsor) {
          throw new Error('Invalid Sponsor ID.')
        }

        if (!['left', 'right'].includes(placementPosition)) {
          throw new Error('Please select Left or Right placement.')
        }
      }

      const { data, error: signupError } =
        await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
              sponsor_user_id: cleanSponsorId || null,
              placement_position: cleanSponsorId
                ? placementPosition
                : null
            }
          }
        })

      if (signupError) throw signupError

      if (!data.user || !data.session) {
        throw new Error(
          'Account created, but login session was not generated. Please check Supabase email confirmation settings.'
        )
      }

      const { data: profile, error: profileError } =
        await supabase
          .from('profiles')
          .select('user_id, placement_status')
          .eq('id', data.user.id)
          .single()

      if (profileError) throw profileError

      if (!profile?.user_id) {
        throw new Error(
          'User ID could not be generated. Please contact admin.'
        )
      }

      setGeneratedId(profile.user_id)
      setSuccess('Your account has been created successfully!')

    } catch (err: any) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  // MEMBER USER ID LOGIN
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { data, error: loginError } =
        await supabase.functions.invoke('member-login', {
          body: {
            user_id: userId.trim().toUpperCase(),
            password
          }
        })

      if (loginError) {
        let message = 'Invalid User ID or password.'
        const response = (loginError as any).context

        if (response && typeof response.clone === 'function') {
          const body = await response.clone().json().catch(() => null)

          if (body?.error) {
            message = body.error
          }
        }

        throw new Error(message)
      }

      if (!data?.access_token || !data?.refresh_token) {
        throw new Error(data?.error || 'Invalid User ID or password.')
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token
      })

      if (sessionError) throw sessionError

      onAuthSuccess()

    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#101c38',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '20px',
      boxSizing: 'border-box'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '430px',
        background: '#192846',
        padding: '32px',
        borderRadius: '20px',
        border: '1px solid #34415d',
        boxShadow: '0 20px 60px #00000040',
        boxSizing: 'border-box'
      }}>

        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '65px',
            height: '65px',
            borderRadius: '18px',
            background: '#ffca56',
            color: '#101c38',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            margin: '0 auto 15px'
          }}>
            <User size={32} />
          </div>

          <h1 style={{ color: '#ffffff', margin: 0, fontSize: '25px' }}>
            DADAJI FINANCE
          </h1>

          <p style={{ color: '#aab6ca', fontSize: '13px' }}>
            MEMBER PORTAL
          </p>
        </div>

        {generatedId ? (
          <div style={{ textAlign: 'center' }}>

            <h2 style={{ color: '#ffca56' }}>
              Registration Successful!
            </h2>

            <p style={{ color: '#cbd5e1' }}>
              Your Member User ID is:
            </p>

            <div style={{
              background: '#101c38',
              border: '1px dashed #ffca56',
              borderRadius: '12px',
              padding: '18px',
              color: '#ffca56',
              fontSize: '25px',
              fontWeight: 800,
              letterSpacing: '2px',
              margin: '20px 0'
            }}>
              {generatedId}
            </div>

            <p style={{ color: '#aab6ca', fontSize: '13px' }}>
              Please save this User ID. You will need it to log in.
            </p>

            <button
              onClick={onAuthSuccess}
              style={{
                width: '100%',
                padding: '14px',
                background: '#ffca56',
                border: 'none',
                borderRadius: '10px',
                color: '#101c38',
                fontWeight: 800,
                cursor: 'pointer',
                marginTop: '15px'
              }}
            >
              Continue to Dashboard <ArrowRight size={17} />
            </button>

          </div>
        ) : (
          <>
            <div style={{
              display: 'flex',
              background: '#101c38',
              borderRadius: '10px',
              padding: '5px',
              marginBottom: '25px'
            }}>

              <button
                onClick={() => {
                  setMode('login')
                  setError('')
                  setSuccess('')
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: 'none',
                  borderRadius: '8px',
                  background: mode === 'login' ? '#ffca56' : 'transparent',
                  color: mode === 'login' ? '#101c38' : '#aab6ca',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Login
              </button>

              <button
                onClick={() => {
                  setMode('register')
                  setError('')
                  setSuccess('')
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: 'none',
                  borderRadius: '8px',
                  background: mode === 'register' ? '#ffca56' : 'transparent',
                  color: mode === 'register' ? '#101c38' : '#aab6ca',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Register
              </button>

            </div>

            <h2 style={{ color: '#ffffff', fontSize: '21px' }}>
              {mode === 'login' ? 'Member Login' : 'Create Member Account'}
            </h2>

            <p style={{
              color: '#aab6ca',
              fontSize: '13px',
              marginBottom: '22px'
            }}>
              {mode === 'login'
                ? 'Login using your Member User ID and password.'
                : 'Register to get your unique Member User ID.'}
            </p>

            <form onSubmit={mode === 'login' ? handleLogin : handleRegister}>

              {mode === 'register' && (
                <>

                  <div style={{ marginBottom: '16px' }}>
                    <label style={labelStyle}>Full Name</label>
                    <input
                      style={inputStyle}
                      placeholder="Enter full name"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <label style={labelStyle}>Phone Number</label>
                    <input
                      style={inputStyle}
                      type="tel"
                      maxLength={10}
                      placeholder="10-digit mobile number"
                      value={phone}
                      onChange={e =>
                        setPhone(e.target.value.replace(/\D/g, ''))
                      }
                      required
                    />
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <label style={labelStyle}>Email Address</label>
                    <input
                      style={inputStyle}
                      type="email"
                      placeholder="Enter email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  {/* SPONSOR ID */}
                  <div style={{ marginBottom: '16px' }}>
                    <label style={labelStyle}>
                      Sponsor Member ID (Optional)
                    </label>

                    <input
                      style={{
                        ...inputStyle,
                        textTransform: 'uppercase'
                      }}
                      placeholder="Example: DFP100001"
                      value={sponsorUserId}
                      onChange={e =>
                        setSponsorUserId(e.target.value.toUpperCase())
                      }
                    />

                    <small style={{
                      display: 'block',
                      color: '#91a3bd',
                      fontSize: '11px',
                      marginTop: '7px'
                    }}>
                      Enter the Member ID of the person who referred you.
                    </small>
                  </div>

                  {/* LEFT / RIGHT PLACEMENT */}
                  {sponsorUserId.trim() && (
                    <div style={{ marginBottom: '20px' }}>

                      <label style={labelStyle}>
                        Select Your Team Position
                      </label>

                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '12px'
                      }}>

                        <button
                          type="button"
                          onClick={() => setPlacementPosition('left')}
                          style={{
                            padding: '16px 10px',
                            borderRadius: '10px',
                            border: placementPosition === 'left'
                              ? '2px solid #ffca56'
                              : '1px solid #34415d',
                            background: placementPosition === 'left'
                              ? '#ffca5620'
                              : '#172541',
                            color: placementPosition === 'left'
                              ? '#ffca56'
                              : '#cbd5e1',
                            fontWeight: 800,
                            cursor: 'pointer',
                            fontSize: '15px'
                          }}
                        >
                          LEFT
                          <small style={{
                            display: 'block',
                            fontSize: '11px',
                            marginTop: '5px',
                            fontWeight: 400
                          }}>
                            Left Team
                          </small>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPlacementPosition('right')}
                          style={{
                            padding: '16px 10px',
                            borderRadius: '10px',
                            border: placementPosition === 'right'
                              ? '2px solid #ffca56'
                              : '1px solid #34415d',
                            background: placementPosition === 'right'
                              ? '#ffca5620'
                              : '#172541',
                            color: placementPosition === 'right'
                              ? '#ffca56'
                              : '#cbd5e1',
                            fontWeight: 800,
                            cursor: 'pointer',
                            fontSize: '15px'
                          }}
                        >
                          RIGHT
                          <small style={{
                            display: 'block',
                            fontSize: '11px',
                            marginTop: '5px',
                            fontWeight: 400
                          }}>
                            Right Team
                          </small>
                        </button>

                      </div>

                      <small style={{
                        display: 'block',
                        color: '#91a3bd',
                        fontSize: '11px',
                        marginTop: '8px'
                      }}>
                        Your selected team position will be finalized automatically.
                      </small>

                    </div>
                  )}

                </>
              )}

              {mode === 'login' && (
                <div style={{ marginBottom: '16px' }}>
                  <label style={labelStyle}>Member User ID</label>

                  <input
                    style={inputStyle}
                    placeholder="Example: DFP100001"
                    value={userId}
                    onChange={e => setUserId(e.target.value.toUpperCase())}
                    required
                  />
                </div>
              )}

              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>Password</label>

                <input
                  style={inputStyle}
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
              </div>

              {error && (
                <div style={{
                  background: '#7f1d1d33',
                  border: '1px solid #ef4444',
                  color: '#fca5a5',
                  padding: '12px',
                  borderRadius: '9px',
                  fontSize: '13px',
                  marginBottom: '16px'
                }}>
                  {error}
                </div>
              )}

              {success && (
                <p style={{ color: '#86efac' }}>{success}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '15px',
                  border: 'none',
                  borderRadius: '10px',
                  background: '#ffca56',
                  color: '#101c38',
                  fontWeight: 800,
                  fontSize: '15px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '9px'
                }}
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? <><LogIn size={18} /> Login to Account</>
                    : <><UserPlus size={18} /> Create Account</>}
              </button>

            </form>
          </>
        )}

      </div>
    </div>
  )
}