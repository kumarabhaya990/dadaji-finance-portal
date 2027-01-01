import { useEffect, useState } from 'react'
import './NewRequest.css'
import {
  RefreshCw,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  Wallet,
  Image,
  CalendarDays,
  User,
  IndianRupee,
  AlertCircle,
  Eye,
  X
} from 'lucide-react'

import { supabase } from '../services/supabase'

import './NewRequest.css'

type FundRequest = {
  id: string
  member_id: string
  amount: number
  payment_method: string
  transaction_id: string
  screenshot_url: string | null
  status: 'pending' | 'approved' | 'rejected'
  admin_note: string | null
  created_at: string
  reviewed_at: string | null
  member_name?: string
  member_uid?: string
  member_phone?: string
}

function NewRequest() {
  const [requests, setRequests] = useState<FundRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [screenshotLoading, setScreenshotLoading] = useState<string | null>(null)

  const [screenshotPreview, setScreenshotPreview] = useState<{
    url: string
    memberName: string
  } | null>(null)

  // FETCH FUND REQUESTS

  const fetchRequests = async () => {
    setLoading(true)
    setError('')

    const { data, error: requestError } = await supabase
      .from('fund_requests')
      .select('*')
      .order('created_at', { ascending: false })

    if (requestError) {
      setError(requestError.message)
      setLoading(false)
      return
    }

    const memberIds = [
      ...new Set((data || []).map((item) => item.member_id))
    ]

    let profiles: {
      id: string
      user_id: string
      full_name: string
      phone: string | null
    }[] = []

    if (memberIds.length > 0) {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, user_id, full_name, phone')
        .in('id', memberIds)

      if (profileError) {
        setError(profileError.message)
        setLoading(false)
        return
      }

      profiles = profileData || []
    }

    const formattedRequests = (data || []).map((request) => {
      const profile = profiles.find(
        (item) => item.id === request.member_id
      )

      return {
        ...request,
        member_name: profile?.full_name || 'Unknown Member',
        member_uid: profile?.user_id || 'Not Available',
        member_phone: profile?.phone || 'Not Available'
      }
    })

    setRequests(formattedRequests)
    setLoading(false)
  }

  useEffect(() => {
    fetchRequests()
  }, [])

  // VIEW PRIVATE PAYMENT SCREENSHOT

  const viewScreenshot = async (request: FundRequest) => {
    if (!request.screenshot_url) {
      setError('No payment screenshot available.')
      return
    }

    setScreenshotLoading(request.id)
    setError('')
    setMessage('')

    try {
      const { data, error: storageError } = await supabase.storage
        .from('fund-payment-screenshots')
        .createSignedUrl(request.screenshot_url, 300)

      if (storageError) {
        throw storageError
      }

      if (!data?.signedUrl) {
        throw new Error('Unable to generate screenshot URL.')
      }

      setScreenshotPreview({
        url: data.signedUrl,
        memberName: request.member_name || 'Member'
      })

    } catch (err: unknown) {
      console.error('Screenshot viewing error:', err)

      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Unable to open payment screenshot.'

      setError(errorMessage)

    } finally {
      setScreenshotLoading(null)
    }
  }

  // CLOSE SCREENSHOT MODAL

  const closeScreenshot = () => {
    setScreenshotPreview(null)
  }

  // REVIEW FUND REQUEST

  const reviewRequest = async (
    request: FundRequest,
    status: 'approved' | 'rejected'
  ) => {
    const adminNote = window.prompt(
      status === 'approved'
        ? 'Enter approval note (optional):'
        : 'Enter rejection reason:'
    )

    if (adminNote === null) return

    if (status === 'rejected' && !adminNote.trim()) {
      setError('Please enter a rejection reason.')
      return
    }

    const confirmed = window.confirm(
      status === 'approved'
        ? `Approve ₹${Number(request.amount).toLocaleString('en-IN')} for ${request.member_name}? This amount will be credited to their wallet.`
        : 'Are you sure you want to reject this fund request?'
    )

    if (!confirmed) return

    setProcessing(request.id)
    setError('')
    setMessage('')

    const { error: reviewError } = await supabase.rpc(
      'admin_review_fund_request',
      {
        p_request_id: request.id,
        p_status: status,
        p_admin_note: adminNote.trim() || null
      }
    )

    if (reviewError) {
      setError(reviewError.message)
      setProcessing(null)
      return
    }

    setMessage(
      status === 'approved'
        ? 'Fund request approved and wallet credited successfully!'
        : 'Fund request rejected successfully!'
    )

    await fetchRequests()

    setProcessing(null)
  }

  // SEARCH AND FILTER

  const filteredRequests = requests.filter((request) => {
    const searchText = search.toLowerCase()

    const matchesSearch =
      (request.member_uid || '').toLowerCase().includes(searchText) ||
      (request.member_name || '').toLowerCase().includes(searchText) ||
      request.transaction_id.toLowerCase().includes(searchText)

    const matchesStatus =
      statusFilter === 'all' || request.status === statusFilter

    return matchesSearch && matchesStatus
  })

  // STATISTICS

  const totalRequests = requests.length

  const pendingRequests = requests.filter(
    (item) => item.status === 'pending'
  ).length

  const approvedRequests = requests.filter(
    (item) => item.status === 'approved'
  ).length

  const rejectedRequests = requests.filter(
    (item) => item.status === 'rejected'
  ).length

  return (
    <div className="dashboard-body">

      {/* PAGE HEADER */}

      <div className="page-heading">
        <div>
          <h2>New Fund Requests</h2>
          <p>Review and manage member fund requests.</p>
        </div>

        <button
          className="refresh-button"
          onClick={fetchRequests}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="fund-request-stats">

        <div className="fund-request-stat">
          <div className="fund-stat-icon">
            <Wallet size={22} />
          </div>

          <div>
            <span>Total Requests</span>
            <h3>{totalRequests}</h3>
          </div>
        </div>

        <div className="fund-request-stat">
          <div className="fund-stat-icon pending">
            <Clock size={22} />
          </div>

          <div>
            <span>Pending</span>
            <h3>{pendingRequests}</h3>
          </div>
        </div>

        <div className="fund-request-stat">
          <div className="fund-stat-icon approved">
            <CheckCircle size={22} />
          </div>

          <div>
            <span>Approved</span>
            <h3>{approvedRequests}</h3>
          </div>
        </div>

        <div className="fund-request-stat">
          <div className="fund-stat-icon rejected">
            <XCircle size={22} />
          </div>

          <div>
            <span>Rejected</span>
            <h3>{rejectedRequests}</h3>
          </div>
        </div>

      </div>

      {/* MESSAGES */}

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

      {/* SEARCH AND FILTER */}

      <div className="content-card fund-request-toolbar">

        <div className="fund-request-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search UID, member name or transaction ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Requests</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>

      </div>

      {/* REQUEST LIST */}

      <div className="fund-request-list">

        {loading ? (

          <div className="content-card fund-request-empty">
            <RefreshCw size={28} />
            <p>Loading fund requests...</p>
          </div>

        ) : filteredRequests.length === 0 ? (

          <div className="content-card fund-request-empty">
            <Wallet size={35} />
            <h3>No Fund Requests Found</h3>
            <p>There are no requests matching your search.</p>
          </div>

        ) : (

          filteredRequests.map((request) => (

            <div
              className="content-card fund-request-card"
              key={request.id}
            >

              {/* MEMBER HEADER */}

              <div className="fund-request-card-header">

                <div>
                  <h3>{request.member_name}</h3>

                  <p>
                    Member UID: {request.member_uid}
                  </p>
                </div>

                <span className={`fund-status-badge ${request.status}`}>
                  {request.status.toUpperCase()}
                </span>

              </div>

              {/* REQUEST DETAILS */}

              <div className="fund-request-details">

                <div>
                  <User size={17} />
                  <span>Phone: {request.member_phone}</span>
                </div>

                <div>
                  <IndianRupee size={17} />
                  <span>
                    Amount: ₹{Number(request.amount).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                  </span>
                </div>

                <div>
                  <Wallet size={17} />
                  <span>Method: {request.payment_method}</span>
                </div>

                <div>
                  <span>Transaction ID: {request.transaction_id}</span>
                </div>

                <div>
                  <CalendarDays size={17} />
                  <span>
                    {new Date(request.created_at).toLocaleString('en-IN')}
                  </span>
                </div>

              </div>

              {/* PRIVATE SCREENSHOT */}

              {request.screenshot_url && (
                <button
                  type="button"
                  className="fund-screenshot-link"
                  onClick={() => viewScreenshot(request)}
                  disabled={screenshotLoading === request.id}
                >
                  {screenshotLoading === request.id ? (
                    <RefreshCw size={17} className="fund-spin" />
                  ) : (
                    <Eye size={17} />
                  )}

                  {screenshotLoading === request.id
                    ? 'Loading Screenshot...'
                    : 'View Payment Screenshot'}
                </button>
              )}

              {!request.screenshot_url && (
                <div className="fund-no-screenshot">
                  <Image size={16} />
                  No payment screenshot uploaded
                </div>
              )}

              {/* ADMIN NOTE */}

              {request.admin_note && (
                <div className="fund-admin-note">
                  <strong>Admin Note:</strong> {request.admin_note}
                </div>
              )}

              {/* APPROVE / REJECT */}

              {request.status === 'pending' && (

                <div className="fund-request-actions">

                  <button
                    className="fund-approve-button"
                    onClick={() => reviewRequest(request, 'approved')}
                    disabled={processing === request.id}
                  >
                    <CheckCircle size={17} />

                    {processing === request.id
                      ? 'Processing...'
                      : 'Approve'}
                  </button>

                  <button
                    className="fund-reject-button"
                    onClick={() => reviewRequest(request, 'rejected')}
                    disabled={processing === request.id}
                  >
                    <XCircle size={17} />
                    Reject
                  </button>

                </div>

              )}

              {/* REVIEWED DATE */}

              {request.status !== 'pending' && request.reviewed_at && (
                <p className="fund-reviewed-date">
                  Reviewed: {new Date(
                    request.reviewed_at
                  ).toLocaleString('en-IN')}
                </p>
              )}

            </div>

          ))

        )}

      </div>

      {/* SCREENSHOT PREVIEW MODAL */}

      {screenshotPreview && (

        <div
          className="fund-image-modal"
          onClick={closeScreenshot}
        >

          <div
            className="fund-image-modal-content"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="fund-image-modal-header">

              <div>
                <h3>Payment Screenshot</h3>
                <p>{screenshotPreview.memberName}</p>
              </div>

              <button
                type="button"
                onClick={closeScreenshot}
                aria-label="Close screenshot"
              >
                <X size={23} />
              </button>

            </div>

            <img
              src={screenshotPreview.url}
              alt="Member payment screenshot"
              className="fund-admin-preview-image"
            />

            <p className="fund-image-expiry">
              Secure screenshot link expires after 5 minutes.
            </p>

          </div>

        </div>

      )}

    </div>
  )
}

export default NewRequest