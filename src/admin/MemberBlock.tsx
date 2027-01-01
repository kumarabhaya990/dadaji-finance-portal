import { useState } from 'react'
import {
  Search,
  ShieldCheck,
  ShieldBan,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Lock,
  Unlock
} from 'lucide-react'
import { supabase } from '../services/supabase'

type Member = {
  id: string
  user_id: string
  full_name: string
  phone: string | null
  role: string
  is_blocked: boolean
  blocked_reason: string | null
}

function MemberBlock() {
  const [searchId, setSearchId] = useState('')
  const [member, setMember] = useState<Member | null>(null)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [updating, setUpdating] = useState(false)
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

    const { data, error: searchError } = await supabase
      .from('profiles')
      .select('id, user_id, full_name, phone, role, is_blocked, blocked_reason')
      .eq('user_id', searchId.trim().toUpperCase())
      .maybeSingle()

    setLoading(false)

    if (searchError || !data) {
      setError(searchError?.message || 'Member not found.')
      return
    }

    if (data.role !== 'member') {
      setError('This account is not a member account.')
      return
    }

    setMember(data)
    setReason(data.blocked_reason || '')
  }

  const updateBlockStatus = async () => {
    if (!member) return

    if (!member.is_blocked && !reason.trim()) {
      setError('Please enter a reason for blocking this member.')
      return
    }

    const action = member.is_blocked ? 'unblock' : 'block'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${member.full_name}?`
    )

    if (!confirmed) return

    setUpdating(true)
    setError('')
    setMessage('')

    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({
        is_blocked: !member.is_blocked,
        blocked_reason: member.is_blocked ? null : reason.trim()
      })
      .eq('id', member.id)
      .select('id')

    setUpdating(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    if (!data || data.length === 0) {
      setError('Status could not be updated. Check admin permissions.')
      return
    }

    setMember({
      ...member,
      is_blocked: !member.is_blocked,
      blocked_reason: member.is_blocked ? null : reason.trim()
    })

    setMessage(
      member.is_blocked
        ? 'Member unblocked successfully!'
        : 'Member blocked successfully!'
    )

    if (member.is_blocked) {
      setReason('')
    }
  }

  return (
    <div className="dashboard-body update-record-page">

      <div className="page-heading">
        <div>
          <h2>Member Block / Unblock</h2>
          <p>Manage member account access and status.</p>
        </div>

        <button
          className="refresh-button"
          onClick={searchMember}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="content-card update-search-card">
        <h3 className="news-form-heading">
          <Search size={20} />
          Search Member
        </h3>

        <div className="update-search-row">
          <input
            type="text"
            placeholder="Enter Member ID (e.g. DFP100004)"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
          />

          <button
            className="update-search-button"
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
          <AlertCircle size={18} />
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

          <div className="block-member-header">
            <div className="block-member-icon">
              <ShieldCheck size={27} />
            </div>

            <div>
              <h3>{member.full_name}</h3>
              <p>Member ID: {member.user_id}</p>
              <p>Phone: {member.phone || 'Not available'}</p>
            </div>

            <span className={
              member.is_blocked
                ? 'member-blocked-badge'
                : 'member-active-badge'
            }>
              {member.is_blocked ? 'BLOCKED' : 'ACTIVE'}
            </span>
          </div>

          <div className="block-status-box">
            {member.is_blocked ? (
              <>
                <ShieldBan size={23} />
                <div>
                  <strong>Account Blocked</strong>
                  <p>{member.blocked_reason || 'No reason provided.'}</p>
                </div>
              </>
            ) : (
              <>
                <ShieldCheck size={23} />
                <div>
                  <strong>Account Active</strong>
                  <p>This member account is currently active.</p>
                </div>
              </>
            )}
          </div>

          {!member.is_blocked && (
            <div className="update-field block-reason-field">
              <label>Block Reason *</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter reason for blocking this member..."
                rows={4}
              />
            </div>
          )}

          <button
            className={
              member.is_blocked
                ? 'member-unblock-button'
                : 'member-block-button'
            }
            onClick={updateBlockStatus}
            disabled={updating}
          >
            {member.is_blocked ? (
              <Unlock size={18} />
            ) : (
              <Lock size={18} />
            )}

            {updating
              ? 'Please wait...'
              : member.is_blocked
                ? 'Unblock Member'
                : 'Block Member'}
          </button>

        </div>
      )}

    </div>
  )
}

export default MemberBlock