import { useEffect, useState, type FormEvent } from 'react'

import {
  Wallet,
  ArrowUpFromLine,
  IndianRupee,
  Building2,
  CreditCard,
  Smartphone,
  ShieldCheck,
  Clock,
  RefreshCw,
  CheckCircle,
  XCircle,
  History,
  User,
  AlertCircle
} from 'lucide-react'

import { supabase } from '../services/supabase'
import '../App.css'
import './Withdrawal.css'

type WithdrawalRecord = {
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
  reviewed_at: string | null
}

type PaymentMethod = 'bank' | 'upi'

function Withdrawal() {
  const [balance, setBalance] = useState(0)
  const [totalWithdrawal, setTotalWithdrawal] = useState(0)

  const [requests, setRequests] = useState<WithdrawalRecord[]>([])

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [memberId, setMemberId] = useState('')

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('bank')

  const [amount, setAmount] = useState('')
  const [accountHolder, setAccountHolder] = useState('')
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [ifscCode, setIfscCode] = useState('')
  const [branchName, setBranchName] = useState('')
  const [upiId, setUpiId] = useState('')

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(value)

  const formatDate = (date: string) =>
    new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata'
    })

  const loadWithdrawalData = async () => {
    setLoading(true)
    setError('')

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser()

      if (authError || !user) {
        throw new Error('Please login again to continue.')
      }

      setMemberId(user.id)

      // Wallet balance
      const { data: wallet, error: walletError } = await supabase
        .from('wallet_balances')
        .select('balance')
        .eq('member_id', user.id)
        .maybeSingle()

      if (walletError) throw walletError

      setBalance(Number(wallet?.balance ?? 0))

      // Withdrawal history
      const { data: history, error: historyError } = await supabase
        .from('withdrawal_requests')
        .select('*')
        .eq('member_id', user.id)
        .order('created_at', { ascending: false })

      if (historyError) throw historyError

      const records = (history ?? []) as WithdrawalRecord[]

      setRequests(records)

      // Total approved withdrawal
      const approvedTotal = records
        .filter(item => item.status === 'approved')
        .reduce((sum, item) => sum + Number(item.amount), 0)

      setTotalWithdrawal(approvedTotal)

    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to load withdrawal data.'

      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadWithdrawalData()
  }, [])

  const resetForm = () => {
    setAmount('')
    setAccountHolder('')
    setBankName('')
    setAccountNumber('')
    setIfscCode('')
    setBranchName('')
    setUpiId('')
    setPaymentMethod('bank')
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!memberId) {
      setError('Member authentication not found. Please login again.')
      return
    }

    const withdrawalAmount = Number(amount)

    if (!Number.isFinite(withdrawalAmount) || withdrawalAmount <= 0) {
      setError('Please enter a valid withdrawal amount.')
      return
    }

    if (withdrawalAmount > balance) {
      setError('Insufficient wallet balance.')
      return
    }

    if (!accountHolder.trim()) {
      setError('Please enter account holder name.')
      return
    }

    if (paymentMethod === 'bank') {
      if (
        !bankName.trim() ||
        !accountNumber.trim() ||
        !ifscCode.trim()
      ) {
        setError('Please complete all required bank details.')
        return
      }

      if (!/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(ifscCode.trim())) {
        setError('Please enter a valid IFSC code.')
        return
      }
    }

    if (paymentMethod === 'upi') {
      if (!upiId.trim()) {
        setError('Please enter your UPI ID.')
        return
      }

      if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
        setError('Please enter a valid UPI ID.')
        return
      }
    }

    setSubmitting(true)

    try {
      // Prevent multiple pending requests
      const { data: pendingRequest, error: pendingError } = await supabase
        .from('withdrawal_requests')
        .select('id')
        .eq('member_id', memberId)
        .eq('status', 'pending')
        .limit(1)

      if (pendingError) throw pendingError

      if (pendingRequest && pendingRequest.length > 0) {
        throw new Error(
          'You already have a pending withdrawal request. Please wait for admin approval.'
        )
      }

      // Prepare database values
      const requestData = {
        member_id: memberId,
        amount: withdrawalAmount,
        account_holder: accountHolder.trim(),

        bank_name:
          paymentMethod === 'bank'
            ? bankName.trim()
            : 'UPI Transfer',

        account_number:
          paymentMethod === 'bank'
            ? accountNumber.trim()
            : upiId.trim(),

        ifsc_code:
          paymentMethod === 'bank'
            ? ifscCode.trim().toUpperCase()
            : 'UPI',

        branch_name:
          paymentMethod === 'bank'
            ? branchName.trim() || null
            : null,

        status: 'pending'
      }

      const { error: insertError } = await supabase
        .from('withdrawal_requests')
        .insert(requestData)

      if (insertError) throw insertError

      setSuccess(
        'Withdrawal request submitted successfully! Waiting for admin approval.'
      )

      resetForm()

      await loadWithdrawalData()

    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to submit withdrawal request.'

      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  const pendingCount = requests.filter(
    item => item.status === 'pending'
  ).length

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle size={15} />

      case 'rejected':
        return <XCircle size={15} />

      default:
        return <Clock size={15} />
    }
  }

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'approved':
        return 'approved'

      case 'rejected':
        return 'rejected'

      default:
        return 'pending'
    }
  }

  if (loading) {
    return (
      <div className="dashboard-body withdrawal-page">
        <div className="withdrawal-loading">
          <RefreshCw size={28} className="withdrawal-spin" />
          <p>Loading withdrawal details...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-body withdrawal-page">

      {/* HEADER */}

      <div className="welcome-section withdrawal-header">
        <div>
          <h1>Withdrawal 💸</h1>
          <p>Manage your wallet withdrawals and payment requests.</p>
        </div>

        <button
          className="withdrawal-refresh-btn"
          onClick={loadWithdrawalData}
          disabled={submitting}
          type="button"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* ALERTS */}

      {error && (
        <div className="withdrawal-alert error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="withdrawal-alert success">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* STATS */}

      <div className="stats-grid withdrawal-stats">

        <div className="stat-card">
          <div>
            <p>Available Balance</p>
            <h2>{formatCurrency(balance)}</h2>
          </div>
          <Wallet size={28} />
        </div>

        <div className="stat-card">
          <div>
            <p>Total Withdrawal</p>
            <h2>{formatCurrency(totalWithdrawal)}</h2>
          </div>
          <ArrowUpFromLine size={28} />
        </div>

        <div className="stat-card">
          <div>
            <p>Pending Requests</p>
            <h2>{pendingCount}</h2>
          </div>
          <Clock size={28} />
        </div>

      </div>

      {/* WITHDRAWAL FORM */}

      <div className="content-card withdrawal-content-card">

        <div className="section-heading">
          <h2>Request Withdrawal</h2>
          <IndianRupee size={22} />
        </div>

        {pendingCount > 0 ? (
          <div className="withdrawal-pending-notice">
            <Clock size={19} />
            <div>
              <strong>Withdrawal request already pending</strong>
              <p>
                You can submit another request after the current request
                has been reviewed by admin.
              </p>
            </div>
          </div>
        ) : (
          <form
            className="withdrawal-form"
            onSubmit={handleSubmit}
          >

            <div className="withdrawal-form-grid">

              <div className="form-group">
                <label>Withdrawal Amount (₹)</label>

                <input
                  type="number"
                  placeholder="Enter withdrawal amount"
                  min="1"
                  max={balance}
                  step="0.01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />

                <small>
                  Available: {formatCurrency(balance)}
                </small>
              </div>

              <div className="form-group">
                <label>Payment Method</label>

                <select
                  value={paymentMethod}
                  onChange={e =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                >
                  <option value="bank">Bank Transfer</option>
                  <option value="upi">UPI Transfer</option>
                </select>
              </div>

              <div className="form-group">
                <label>Account Holder Name</label>

                <input
                  type="text"
                  placeholder="Enter account holder name"
                  value={accountHolder}
                  onChange={e => setAccountHolder(e.target.value)}
                  required
                />
              </div>

              {paymentMethod === 'bank' ? (
                <>
                  <div className="form-group">
                    <label>Bank Name</label>

                    <input
                      type="text"
                      placeholder="Enter bank name"
                      value={bankName}
                      onChange={e => setBankName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Account Number</label>

                    <input
                      type="password"
                      placeholder="Enter account number"
                      value={accountNumber}
                      onChange={e => setAccountNumber(e.target.value)}
                      autoComplete="off"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>IFSC Code</label>

                    <input
                      type="text"
                      placeholder="Example: SBIN0001234"
                      value={ifscCode}
                      onChange={e => setIfscCode(e.target.value.toUpperCase())}
                      maxLength={11}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Branch Name (Optional)</label>

                    <input
                      type="text"
                      placeholder="Enter branch name"
                      value={branchName}
                      onChange={e => setBranchName(e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <div className="form-group full-width">
                  <label>UPI ID</label>

                  <input
                    type="text"
                    placeholder="example@upi"
                    value={upiId}
                    onChange={e => setUpiId(e.target.value)}
                    required
                  />
                </div>
              )}

            </div>

            <button
              type="submit"
              className="action-btn withdrawal-submit-btn"
              disabled={submitting || balance <= 0}
            >
              {submitting ? (
                <>
                  <RefreshCw size={18} className="withdrawal-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <ArrowUpFromLine size={19} />
                  Submit Withdrawal Request
                </>
              )}
            </button>

          </form>
        )}

      </div>

      {/* WITHDRAWAL HISTORY */}

      <div className="content-card withdrawal-history-card">

        <div className="section-heading">
          <h2>Withdrawal History</h2>
          <History size={22} />
        </div>

        {requests.length === 0 ? (
          <div className="withdrawal-empty">
            <History size={35} />
            <h3>No Withdrawal History</h3>
            <p>Your withdrawal requests will appear here.</p>
          </div>
        ) : (
          <div className="withdrawal-table-wrapper">

            <table className="withdrawal-table">

              <thead>
                <tr>
                  <th>Amount</th>
                  <th>Payment Details</th>
                  <th>Request Date</th>
                  <th>Review Date</th>
                  <th>Status</th>
                  <th>Admin Note</th>
                </tr>
              </thead>

              <tbody>
                {requests.map(request => (
                  <tr key={request.id}>

                    <td className="withdrawal-table-amount">
                      {formatCurrency(Number(request.amount))}
                    </td>

                    <td>
                      <strong>{request.bank_name}</strong>
                      <small>{request.account_number}</small>
                    </td>

                    <td>
                      {formatDate(request.created_at)}
                    </td>

                    <td>
                      {request.reviewed_at
                        ? formatDate(request.reviewed_at)
                        : '—'}
                    </td>

                    <td>
                      <span
                        className={`withdrawal-status ${getStatusClass(request.status)}`}
                      >
                        {getStatusIcon(request.status)}
                        {request.status.toUpperCase()}
                      </span>
                    </td>

                    <td>
                      {request.admin_note || '—'}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        )}

      </div>

      {/* GUIDELINES */}

      <div className="content-card withdrawal-guidelines">

        <div className="section-heading">
          <h2>Withdrawal Guidelines</h2>
          <ShieldCheck size={22} />
        </div>

        <div className="guideline-list">

          <p>
            <Clock size={17} />
            Withdrawal requests are subject to admin verification.
          </p>

          <p>
            <Building2 size={17} />
            Ensure your bank details are correct before submission.
          </p>

          <p>
            <CreditCard size={17} />
            Wallet amount is debited only after admin approval.
          </p>

          <p>
            <Smartphone size={17} />
            Make sure your UPI ID is correct if using UPI transfer.
          </p>

          <p>
            <User size={17} />
            Only your own withdrawal requests are visible here.
          </p>

        </div>

      </div>

      <div className="dashboard-footer">
        © 2027 DADAJI FINANCE PORTAL. All Rights Reserved.
      </div>

    </div>
  )
}

export default Withdrawal