import { useEffect, useState, type FormEvent } from 'react'
import {
  Wallet,
  Clock,
  CheckCircle,
  XCircle,
  Upload,
  Send,
  FileText,
  RefreshCw,
  Image,
  Trash2
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './FundRequest.css'
import '../App.css'

type FundRequestRecord = {
  id: string
  amount: number
  payment_method: string
  transaction_id: string
  status: string
  admin_note: string | null
  created_at: string
}

const STORAGE_BUCKET = 'fund-payment-screenshots'
const MAX_FILE_SIZE = 5 * 1024 * 1024

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp'
]

function FundRequest() {
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [transactionId, setTransactionId] = useState('')

  const [screenshot, setScreenshot] = useState<File | null>(null)
  const [preview, setPreview] = useState('')

  const [requests, setRequests] = useState<FundRequestRecord[]>([])

  const [totalRequests, setTotalRequests] = useState(0)
  const [pendingRequests, setPendingRequests] = useState(0)
  const [approvedRequests, setApprovedRequests] = useState(0)
  const [rejectedRequests, setRejectedRequests] = useState(0)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // LOAD MEMBER FUND REQUESTS
  async function loadRequests() {
    setLoading(true)
    setError('')

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser()

      if (authError) throw authError

      if (!user) {
        throw new Error('Please login to view your fund requests.')
      }

      const { data, error: requestError } = await supabase
        .from('fund_requests')
        .select(`
          id,
          amount,
          payment_method,
          transaction_id,
          status,
          admin_note,
          created_at
        `)
        .eq('member_id', user.id)
        .order('created_at', { ascending: false })

      if (requestError) throw requestError

      const records = (data || []) as FundRequestRecord[]

      setRequests(records)

      setTotalRequests(records.length)

      setPendingRequests(
        records.filter(item => item.status === 'pending').length
      )

      setApprovedRequests(
        records.filter(item => item.status === 'approved').length
      )

      setRejectedRequests(
        records.filter(item => item.status === 'rejected').length
      )

    } catch (err: any) {
      console.error('Fund request loading error:', err)
      setError(err.message || 'Unable to load fund requests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRequests()
  }, [])

  // SELECT SCREENSHOT
  function handleScreenshotChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    setError('')
    setMessage('')

    const file = e.target.files?.[0]

    if (!file) return

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Only JPG, PNG and WEBP images are allowed.')
      e.target.value = ''
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Screenshot size must not exceed 5 MB.')
      e.target.value = ''
      return
    }

    setScreenshot(file)

    const previewUrl = URL.createObjectURL(file)
    setPreview(previewUrl)
  }

  // REMOVE SCREENSHOT
  function removeScreenshot() {
    if (preview) {
      URL.revokeObjectURL(preview)
    }

    setScreenshot(null)
    setPreview('')

    const input = document.getElementById(
      'fund-payment-screenshot'
    ) as HTMLInputElement | null

    if (input) input.value = ''
  }

  // CLEANUP PREVIEW URL
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview)
      }
    }
  }, [preview])

  // UPLOAD SCREENSHOT
  async function uploadScreenshot(
    userId: string
  ): Promise<string | null> {
    if (!screenshot) return null

    const extension = screenshot.name.split('.').pop()?.toLowerCase()

    if (!extension) {
      throw new Error('Invalid screenshot filename.')
    }

    const filePath = `${userId}/${crypto.randomUUID()}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, screenshot, {
        cacheControl: '3600',
        contentType: screenshot.type,
        upsert: false
      })

    if (uploadError) throw uploadError

    return filePath
  }

  // SUBMIT FUND REQUEST
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setMessage('')
    setError('')

    const requestAmount = Number(amount)

    if (!Number.isFinite(requestAmount) || requestAmount < 1000) {
      setError('Minimum fund request amount is ₹1,000.')
      return
    }

    if (!Number.isInteger(requestAmount)) {
      setError('Please enter a valid whole amount.')
      return
    }

    if (!transactionId.trim()) {
      setError('Please enter Transaction ID / UTR number.')
      return
    }

    if (screenshot && !ALLOWED_TYPES.includes(screenshot.type)) {
      setError('Invalid screenshot format.')
      return
    }

    if (screenshot && screenshot.size > MAX_FILE_SIZE) {
      setError('Screenshot size must not exceed 5 MB.')
      return
    }

    setSubmitting(true)

    let uploadedPath: string | null = null

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser()

      if (authError) throw authError

      if (!user) {
        throw new Error('Your session has expired. Please login again.')
      }

      // UPLOAD SCREENSHOT FIRST
      if (screenshot) {
        uploadedPath = await uploadScreenshot(user.id)
      }

      // INSERT FUND REQUEST
      const { error: insertError } = await supabase
        .from('fund_requests')
        .insert({
          member_id: user.id,
          amount: requestAmount,
          payment_method: paymentMethod,
          transaction_id: transactionId.trim(),
          screenshot_url: uploadedPath
        })

      if (insertError) throw insertError

      // CLEAR FORM
      setAmount('')
      setTransactionId('')
      setPaymentMethod('UPI')
      removeScreenshot()

      setMessage(
        'Fund request submitted successfully! Waiting for admin approval.'
      )

      await loadRequests()

    } catch (err: any) {
      console.error('Fund request submission error:', err)

      // DELETE UPLOADED IMAGE IF REQUEST INSERT FAILED
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .remove([uploadedPath])

        if (cleanupError) {
          console.error('Screenshot cleanup error:', cleanupError)
        }
      }

      setError(err.message || 'Unable to submit fund request.')

    } finally {
      setSubmitting(false)
    }
  }

  // STATUS BADGE
  function getStatusClass(status: string) {
    switch (status) {
      case 'approved':
        return 'fund-status-approved'

      case 'rejected':
        return 'fund-status-rejected'

      default:
        return 'fund-status-pending'
    }
  }

  return (
    <div className="dashboard-body">

      <div className="welcome-section">
        <div>
          <h1>Fund Request</h1>
          <p>Submit and track your fund deposit requests.</p>
        </div>

        <button
          type="button"
          className="action-btn"
          onClick={loadRequests}
          disabled={loading || submitting}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="stats-grid">

        <div className="stat-card">
          <div className="stat-info">
            <p>Total Requests</p>
            <h2>{totalRequests}</h2>
            <span>All fund requests</span>
          </div>
          <FileText size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Pending Requests</p>
            <h2>{pendingRequests}</h2>
            <span>Awaiting approval</span>
          </div>
          <Clock size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Approved Requests</p>
            <h2>{approvedRequests}</h2>
            <span>Successfully approved</span>
          </div>
          <CheckCircle size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Rejected Requests</p>
            <h2>{rejectedRequests}</h2>
            <span>Rejected requests</span>
          </div>
          <XCircle size={25} />
        </div>

      </div>

      {/* MESSAGES */}

      {message && (
        <div className="fund-message fund-success">
          <CheckCircle size={18} />
          {message}
        </div>
      )}

      {error && (
        <div className="fund-message fund-error">
          <XCircle size={18} />
          {error}
        </div>
      )}

      {/* SUBMIT FORM */}

      <div className="content-card">

        <div className="section-heading">
          <h2>Submit New Fund Request</h2>
          <Wallet size={22} />
        </div>

        <form
          className="withdrawal-form"
          onSubmit={handleSubmit}
        >

          <div className="form-group">
            <label>Request Amount (₹)</label>

            <input
              type="number"
              min="1000"
              step="1"
              placeholder="Minimum ₹1,000"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              required
              disabled={submitting}
            />
          </div>

          <div className="form-group">
            <label>Payment Method</label>

            <select
              value={paymentMethod}
              onChange={e => setPaymentMethod(e.target.value)}
              disabled={submitting}
            >
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>Transaction ID / UTR Number</label>

            <input
              type="text"
              placeholder="Enter transaction ID"
              value={transactionId}
              onChange={e => setTransactionId(e.target.value)}
              required
              disabled={submitting}
            />
          </div>

          {/* PAYMENT SCREENSHOT */}

          <div className="form-group">
            <label>Payment Screenshot</label>

            <div className="fund-upload-box">

              {!preview ? (

                <label
                  htmlFor="fund-payment-screenshot"
                  className="fund-upload-label"
                >
                  <Upload size={30} />

                  <strong>Upload Payment Screenshot</strong>

                  <span>
                    Click to select JPG, PNG or WEBP
                  </span>

                  <small>Maximum file size: 5 MB</small>
                </label>

              ) : (

                <div className="fund-preview-container">

                  <img
                    src={preview}
                    alt="Payment screenshot preview"
                    className="fund-image-preview"
                  />

                  <div className="fund-preview-info">
                    <Image size={17} />
                    <span>{screenshot?.name}</span>
                  </div>

                  <button
                    type="button"
                    className="fund-remove-image"
                    onClick={removeScreenshot}
                    disabled={submitting}
                  >
                    <Trash2 size={16} />
                    Remove Image
                  </button>

                </div>

              )}

              <input
                id="fund-payment-screenshot"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleScreenshotChange}
                disabled={submitting}
                hidden
              />

            </div>

            <p className="fund-upload-help">
              Upload your payment receipt so the administrator
              can verify your transaction.
            </p>
          </div>

          <button
            type="submit"
            className="action-btn"
            disabled={submitting}
          >
            <Send size={16} />

            {submitting
              ? 'Uploading & Submitting...'
              : 'Submit Fund Request'}
          </button>

        </form>

      </div>

      {/* GUIDELINES */}

      <div className="content-card">

        <div className="section-heading">
          <h2>Fund Request Guidelines</h2>
          <Upload size={21} />
        </div>

        <div className="guideline-list">
          <p>Minimum fund request amount is ₹1,000.</p>
          <p>Submit the correct transaction ID or UTR number.</p>
          <p>Upload a clear payment screenshot for verification.</p>
          <p>Keep your payment receipt until verification is complete.</p>
          <p>Requests will be reviewed by the administrator.</p>
          <p>Approved funds will be credited to your Investment Wallet.</p>
        </div>

      </div>

      {/* REQUEST HISTORY */}

      <div className="content-card">

        <div className="section-heading">
          <h2>Recent Fund Requests</h2>
        </div>

        <div className="table-wrapper">

          <table className="data-table">

            <thead>
              <tr>
                <th>Request ID</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Payment Method</th>
                <th>Transaction ID</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-table">
                    Loading fund requests...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-table">
                    No fund requests found.
                  </td>
                </tr>
              ) : (
                requests.map(request => (
                  <tr key={request.id}>

                    <td>
                      {request.id.slice(0, 8).toUpperCase()}
                    </td>

                    <td>
                      {new Date(request.created_at).toLocaleDateString('en-IN')}
                    </td>

                    <td>
                      ₹{Number(request.amount).toLocaleString('en-IN')}
                    </td>

                    <td>{request.payment_method}</td>

                    <td>{request.transaction_id}</td>

                    <td>
                      <span className={getStatusClass(request.status)}>
                        {request.status.toUpperCase()}
                      </span>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

      </div>

      <div className="dashboard-footer">
        © 2026 DADAJI FINANCE PORTAL. All Rights Reserved.
      </div>

    </div>
  )
}

export default FundRequest