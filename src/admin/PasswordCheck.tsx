import { useState } from 'react'
import { Search, UserRound, ShieldCheck, RefreshCw } from 'lucide-react'
import { supabase } from '../services/supabase'

type Member = {
  id: string
  user_id: string
  full_name: string | null
  phone: string | null
  role: string
}

function PasswordCheck() {
  const [searchId, setSearchId] = useState('')
  const [member, setMember] = useState<Member | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const searchMember = async () => {
    if (!searchId.trim()) {
      setError('Please enter Member ID.')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')
    setMember(null)

    const { data, error: fetchError } = await supabase
      .from('profiles')
      .select('id, user_id, full_name, phone, role')
      .eq('user_id', searchId.trim().toUpperCase())
      .maybeSingle()

    setLoading(false)

    if (fetchError) {
      setError(fetchError.message)
      return
    }

    if (!data) {
      setError('Member not found.')
      return
    }

    setMember(data as Member)
  }

  const resetForm = () => {
    setSearchId('')
    setMember(null)
    setError('')
    setMessage('')
  }

  return (
    <div className="dashboard-body update-record-page">
      <div className="page-heading">
        <div>
          <h2>Password Check</h2>
          <p>Search member account information securely.</p>
        </div>

        <button className="refresh-button" onClick={resetForm}>
          <RefreshCw size={17} />
          Reset
        </button>
      </div>

      <div className="content-card update-search-card">
        <h3>
          <Search size={19} />
          Search Member Account
        </h3>

        <div className="update-search-row">
          <input
            type="text"
            placeholder="Enter Member ID (e.g. DFP100004)"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') searchMember()
            }}
          />

          <button
            className="refresh-button"
            onClick={searchMember}
            disabled={loading}
          >
            <Search size={17} />
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {error && (
        <div className="update-message error-message">
          {error}
        </div>
      )}

      {message && (
        <div className="update-message success-message">
          {message}
        </div>
      )}

      {member && (
        <div className="content-card update-form-card">
          <div className="update-section-heading">
            <div className="update-member-icon">
              <UserRound size={23} />
            </div>

            <div>
              <h3>Account Information</h3>
              <p>Member ID: {member.user_id}</p>
            </div>
          </div>

          <div className="update-form-grid">
            <div className="update-field">
              <label>Member ID</label>
              <input value={member.user_id} disabled />
            </div>

            <div className="update-field">
              <label>Account Role</label>
              <input value={member.role} disabled />
            </div>

            <div className="update-field">
              <label>Full Name</label>
              <input value={member.full_name || ''} disabled />
            </div>

            <div className="update-field">
              <label>Phone Number</label>
              <input value={member.phone || ''} disabled />
            </div>
          </div>

          <div className="update-message success-message" style={{ marginTop: 22 }}>
            <ShieldCheck size={19} />
            Password is securely encrypted and cannot be viewed.
          </div>
        </div>
      )}
    </div>
  )
}

export default PasswordCheck