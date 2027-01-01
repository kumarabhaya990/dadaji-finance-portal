import { useState } from 'react'
import {
  Search,
  UserRound,
  CheckCircle,
  XCircle,
  RefreshCw
} from 'lucide-react'
import { supabase } from '../services/supabase'

type Member = {
  id: string
  user_id: string
  full_name: string | null
  phone: string | null
  kyc_status: string | null
  kyc_rejection_reason: string | null
}

function ApproveKYC() {
  const [searchId, setSearchId] = useState('')
  const [member, setMember] = useState<Member | null>(null)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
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
      .select('id, user_id, full_name, phone, kyc_status, kyc_rejection_reason')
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
    setReason(data.kyc_rejection_reason || '')
  }

  const updateKYC = async (status: 'approved' | 'rejected') => {
    if (!member) return

    if (status === 'rejected' && !reason.trim()) {
      setError('Please enter rejection reason.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        kyc_status: status,
        kyc_rejection_reason:
          status === 'rejected' ? reason.trim() : null
      })
      .eq('id', member.id)

    setSaving(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setMember({
      ...member,
      kyc_status: status,
      kyc_rejection_reason:
        status === 'rejected' ? reason.trim() : null
    })

    setMessage(
      status === 'approved'
        ? 'KYC approved successfully!'
        : 'KYC rejected successfully!'
    )
  }

  const resetForm = () => {
    setSearchId('')
    setMember(null)
    setReason('')
    setError('')
    setMessage('')
  }

  return (
    <div className="dashboard-body update-record-page">
      <div className="page-heading">
        <div>
          <h2>Approve KYC</h2>
          <p>Manage member KYC verification status.</p>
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
              <h3>Member KYC Information</h3>
              <p>Member ID: {member.user_id}</p>
            </div>
          </div>

          <div className="update-form-grid">
            <div className="update-field">
              <label>Member ID</label>
              <input value={member.user_id} disabled />
            </div>

            <div className="update-field">
              <label>Full Name</label>
              <input value={member.full_name || ''} disabled />
            </div>

            <div className="update-field">
              <label>Phone Number</label>
              <input value={member.phone || ''} disabled />
            </div>

            <div className="update-field">
              <label>Current KYC Status</label>
              <input
                value={(member.kyc_status || 'pending').toUpperCase()}
                disabled
              />
            </div>
          </div>

          <div className="update-field" style={{ marginTop: 22 }}>
            <label>Rejection Reason</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason if rejecting KYC"
              rows={3}
              style={{
                width: '100%',
                padding: 14,
                borderRadius: 9,
                border: '1px solid #30415f',
                background: '#0d1930',
                color: '#fff',
                resize: 'vertical'
              }}
            />
          </div>

          <div className="update-form-actions">
            <button
              className="update-save-button"
              onClick={() => updateKYC('approved')}
              disabled={saving}
            >
              <CheckCircle size={17} />
              Approve KYC
            </button>

            <button
              className="refresh-button"
              onClick={() => updateKYC('rejected')}
              disabled={saving}
              style={{ background: '#a83232', color: '#fff' }}
            >
              <XCircle size={17} />
              Reject KYC
            </button>
          </div>

          {saving && <p style={{ color: '#ffca56' }}>Updating KYC...</p>}
        </div>
      )}
    </div>
  )
}

export default ApproveKYC