import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  Wallet,
  CheckCircle,
  XCircle,
  Clock,
  Building2,
  User,
  IndianRupee,
  FileText,
  Phone,
  CalendarDays,
  AlertCircle
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './WithdrawalManagement.css'

type Withdrawal = {
  id: string
  member_id: string
  amount: number
  account_holder: string
  bank_name: string
  account_number: string
  ifsc_code: string
  branch_name: string | null
  status: string
  admin_note: string | null
  created_at: string
  member?: {
    user_id: string
    full_name: string
    phone: string | null
  }
}

const formatINR = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2
  }).format(amount)

const formatDate = (date: string) =>
  new Date(date).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short'
  })

export default function PendingWithdrawal() {
  const [requests, setRequests] = useState<Withdrawal[]>([])
  const [search, setSearch] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<string | null>(null)
  const [error, setError] = useState('')

  const fetchRequests = async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('withdrawal_requests')
        .select(`
          id,
          member_id,
          amount,
          account_holder,
          bank_name,
          account_number,
          ifsc_code,
          branch_name,
          status,
          admin_note,
          created_at
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })

      if (error) throw error

      const memberIds = [
        ...new Set((data || []).map(item => item.member_id))
      ]

      const profileMap: Record<string, Withdrawal['member']> = {}

      if (memberIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from('profiles')
          .select('id,user_id,full_name,phone')
          .in('id', memberIds)

        if (profileError) throw profileError

        profiles?.forEach(profile => {
          profileMap[profile.id] = {
            user_id: profile.user_id,
            full_name: profile.full_name,
            phone: profile.phone
          }
        })
      }

      setRequests(
        (data || []).map(item => ({
          ...item,
          amount: Number(item.amount),
          member: profileMap[item.member_id]
        }))
      )
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load withdrawal requests.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchRequests()
  }, [])

  const reviewRequest = async (
    requestId: string,
    status: 'approved' | 'rejected'
  ) => {
    const note = (notes[requestId] || '').trim()

    if (status === 'rejected' && !note) {
      alert('Please enter a rejection reason.')
      return
    }

    const message =
      status === 'approved'
        ? 'Are you sure you want to approve this withdrawal? The member wallet will be debited.'
        : 'Are you sure you want to reject this withdrawal request?'

    if (!window.confirm(message)) return

    setProcessing(requestId)

    try {
      const { error } = await supabase.rpc('admin_review_withdrawal', {
        p_request_id: requestId,
        p_status: status,
        p_admin_note: note || null
      })

      if (error) throw error

      alert(
        status === 'approved'
          ? 'Withdrawal approved and wallet debited successfully!'
          : 'Withdrawal rejected successfully!'
      )

      setNotes(prev => {
        const updated = { ...prev }
        delete updated[requestId]
        return updated
      })

      await fetchRequests()
    } catch (err: unknown) {
      alert(
        err instanceof Error
          ? err.message
          : 'Unable to process withdrawal.'
      )
    } finally {
      setProcessing(null)
    }
  }

  const filteredRequests = useMemo(() => {
    const query = search.toLowerCase().trim()

    if (!query) return requests

    return requests.filter(request =>
      (request.member?.user_id || '').toLowerCase().includes(query) ||
      (request.member?.full_name || '').toLowerCase().includes(query) ||
      (request.member?.phone || '').toLowerCase().includes(query) ||
      request.account_holder.toLowerCase().includes(query) ||
      request.bank_name.toLowerCase().includes(query) ||
      request.account_number.toLowerCase().includes(query) ||
      request.ifsc_code.toLowerCase().includes(query)
    )
  }, [requests, search])

  const totalAmount = useMemo(
    () => requests.reduce((total, request) => total + request.amount, 0),
    [requests]
  )

  return (
    <div className="withdrawal-page">

      {/* Header */}
      <div className="withdrawal-header">
        <div className="withdrawal-header-left">
          <div className="withdrawal-header-icon">
            <Wallet size={26} />
          </div>

          <div className="withdrawal-header-text">
            <h2>Pending Withdrawals</h2>
            <p>Review and manage member bank withdrawal requests.</p>
          </div>
        </div>

        <button
          className="withdrawal-refresh"
          onClick={fetchRequests}
          disabled={loading || processing !== null}
        >
          <RefreshCw
            size={16}
            className={loading ? 'withdrawal-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="withdrawal-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="withdrawal-stats">

        <div className="withdrawal-stat">
          <div className="withdrawal-stat-icon pending">
            <Clock size={23} />
          </div>

          <div>
            <span>Pending Requests</span>
            <h3>{requests.length}</h3>
          </div>
        </div>

        <div className="withdrawal-stat">
          <div className="withdrawal-stat-icon amount">
            <IndianRupee size={23} />
          </div>

          <div>
            <span>Total Requested Amount</span>
            <h3>{formatINR(totalAmount)}</h3>
          </div>
        </div>

      </div>

      {/* Search */}
      <div className="withdrawal-search">
        <Search size={19} />

        <input
          type="text"
          placeholder="Search UID, name, phone, bank or account number..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        {search && (
          <button onClick={() => setSearch('')}>
            Clear
          </button>
        )}
      </div>

      {/* List Header */}
      <div className="withdrawal-list-header">
        <div>
          <h3>Withdrawal Requests</h3>
          <p>Review pending requests before processing.</p>
        </div>

        <span>{filteredRequests.length} Requests</span>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="withdrawal-empty">
          <RefreshCw className="withdrawal-spin" size={30} />
          <p>Loading withdrawal requests...</p>
        </div>
      ) : filteredRequests.length === 0 ? (

        /* Empty State */
        <div className="withdrawal-empty">
          <FileText size={42} />
          <h3>
            {search ? 'No Matching Requests' : 'No Pending Requests'}
          </h3>
          <p>
            {search
              ? 'Try searching with another keyword.'
              : 'There are currently no withdrawal requests to review.'}
          </p>
        </div>

      ) : (

        /* Withdrawal Cards */
        <div className="withdrawal-list">

          {filteredRequests.map(request => (

            <div className="withdrawal-card" key={request.id}>

              {/* Member Header */}
              <div className="withdrawal-card-top">

                <div className="withdrawal-member">
                  <div className="withdrawal-avatar">
                    <User size={22} />
                  </div>

                  <div>
                    <h3>
                      {request.member?.full_name || 'Unknown Member'}
                    </h3>

                    <span>
                      UID: {request.member?.user_id || 'N/A'}
                    </span>
                  </div>
                </div>

                <span className="withdrawal-pending-badge">
                  <Clock size={13} />
                  PENDING
                </span>

              </div>

              {/* Amount */}
              <div className="withdrawal-amount">
                <div>
                  <span>Requested Amount</span>
                  <strong>{formatINR(request.amount)}</strong>
                </div>

                <div className="withdrawal-amount-icon">
                  <IndianRupee size={25} />
                </div>
              </div>

              {/* Bank Details */}
              <div className="withdrawal-bank-details">

                <div className="withdrawal-bank-heading">
                  <Building2 size={19} />
                  <h4>Bank Details</h4>
                </div>

                <div className="withdrawal-details-grid">

                  <div>
                    <span>Account Holder</span>
                    <strong>{request.account_holder}</strong>
                  </div>

                  <div>
                    <span>Bank Name</span>
                    <strong>{request.bank_name}</strong>
                  </div>

                  <div>
                    <span>Account Number</span>
                    <strong>{request.account_number}</strong>
                  </div>

                  <div>
                    <span>IFSC Code</span>
                    <strong>{request.ifsc_code}</strong>
                  </div>

                  <div>
                    <span>Branch</span>
                    <strong>{request.branch_name || 'N/A'}</strong>
                  </div>

                  <div>
                    <span>Member Phone</span>
                    <strong>
                      <Phone size={13} />
                      {request.member?.phone || 'N/A'}
                    </strong>
                  </div>

                </div>
              </div>

              {/* Date */}
              <div className="withdrawal-request-date">
                <CalendarDays size={15} />
                Requested: {formatDate(request.created_at)}
              </div>

              {/* Admin Note */}
              <div className="withdrawal-note">
                <label>Admin Note / Rejection Reason</label>

                <textarea
                  placeholder="Enter approval note or rejection reason..."
                  value={notes[request.id] || ''}
                  onChange={e =>
                    setNotes(prev => ({
                      ...prev,
                      [request.id]: e.target.value
                    }))
                  }
                  disabled={processing !== null}
                />
              </div>

              {/* Actions */}
              <div className="withdrawal-actions">

                <button
                  className="withdrawal-reject"
                  onClick={() => reviewRequest(request.id, 'rejected')}
                  disabled={processing !== null}
                >
                  <XCircle size={17} />
                  Reject
                </button>

                <button
                  className="withdrawal-approve"
                  onClick={() => reviewRequest(request.id, 'approved')}
                  disabled={processing !== null}
                >
                  {processing === request.id ? (
                    <>
                      <RefreshCw size={17} className="withdrawal-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={17} />
                      Approve & Debit
                    </>
                  )}
                </button>

              </div>

            </div>

          ))}

        </div>
      )}

    </div>
  )
}