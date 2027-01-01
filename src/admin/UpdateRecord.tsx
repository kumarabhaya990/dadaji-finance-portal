import { useState } from 'react'
import { Search, UserRound, Save, RefreshCw, CheckCircle } from 'lucide-react'
import { supabase } from '../services/supabase'

type Member = {
  id: string
  user_id: string
  full_name: string | null
  phone: string | null
  role: string
}

function UpdateRecord() {
  const [searchId, setSearchId] = useState('')
  const [member, setMember] = useState<Member | null>(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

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
    setFullName(data.full_name || '')
    setPhone(data.phone || '')
  }

  const updateMember = async () => {
    if (!member) return

    if (!fullName.trim()) {
      setError('Member name is required.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        phone: phone.trim() || null
      })
      .eq('id', member.id)

    setSaving(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setMember({
      ...member,
      full_name: fullName.trim(),
      phone: phone.trim() || null
    })

    setMessage('Member record updated successfully!')
  }

  const resetForm = () => {
    setSearchId('')
    setMember(null)
    setFullName('')
    setPhone('')
    setMessage('')
    setError('')
  }

  return (
    <div className="dashboard-body update-record-page">
      <div className="page-heading">
        <div>
          <h2>Update Member Record</h2>
          <p>Search and update registered member information.</p>
        </div>

        <button className="refresh-button" onClick={resetForm}>
          <RefreshCw size={17} />
          Reset
        </button>
      </div>

      <div className="content-card update-search-card">
        <h3>
          <Search size={19} />
          Search Member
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
          <CheckCircle size={18} />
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
              <h3>Member Information</h3>
              <p>Member ID: {member.user_id}</p>
            </div>
          </div>

          <div className="update-form-grid">
            <div className="update-field">
              <label>Member ID</label>
              <input type="text" value={member.user_id} disabled />
            </div>

            <div className="update-field">
              <label>Account Role</label>
              <input type="text" value={member.role} disabled />
            </div>

            <div className="update-field">
              <label>Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter full name"
              />
            </div>

            <div className="update-field">
              <label>Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
              />
            </div>
          </div>

          <div className="update-form-actions">
            <button
              className="update-save-button"
              onClick={updateMember}
              disabled={saving}
            >
              <Save size={17} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default UpdateRecord