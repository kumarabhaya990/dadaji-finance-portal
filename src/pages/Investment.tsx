import { useEffect, useState } from 'react'
import {
  Wallet,
  TrendingUp,
  CircleDollarSign,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  CalendarDays,
  Clock,
  ShieldCheck,
  ArrowDownRight
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './Investment.css'

type InvestmentRecord = {
  id: string
  amount: number
  investment_date: string
  status: string
  roi_rate: number
  roi_duration_days: number
}

type PendingActivation = {
  amount: number
  requestId: string
}

function Investment() {
  const [balance, setBalance] = useState(0)
  const [investments, setInvestments] = useState<InvestmentRecord[]>([])
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(true)
  const [activating, setActivating] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadInvestmentData = async () => {
    try {
      setLoading(true)

      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please login first.')

      const [walletResult, investmentResult] = await Promise.all([
        supabase
          .from('wallet_balances')
          .select('balance')
          .eq('member_id', user.id)
          .maybeSingle(),

        supabase
          .from('investments')
          .select(
            'id, amount, investment_date, status, roi_rate, roi_duration_days'
          )
          .eq('member_id', user.id)
          .order('investment_date', { ascending: false })
      ])

      if (walletResult.error) throw walletResult.error
      if (investmentResult.error) throw investmentResult.error

      setBalance(Number(walletResult.data?.balance || 0))
      setInvestments(investmentResult.data || [])

    } catch (err: any) {
      console.error('Investment loading error:', err)
      setError(err.message || 'Unable to load investment details.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInvestmentData()
  }, [])

  const getPendingRequest = (
    memberId: string,
    investmentAmount: number
  ): string => {
    const storageKey = `investment_pending_${memberId}`

    const saved = sessionStorage.getItem(storageKey)

    if (saved) {
      try {
        const pending: PendingActivation = JSON.parse(saved)

        if (pending.amount === investmentAmount) {
          return pending.requestId
        }
      } catch {
        sessionStorage.removeItem(storageKey)
      }
    }

    const requestId = crypto.randomUUID()

    const newPending: PendingActivation = {
      amount: investmentAmount,
      requestId
    }

    sessionStorage.setItem(
      storageKey,
      JSON.stringify(newPending)
    )

    return requestId
  }

  const clearPendingRequest = (memberId: string) => {
    sessionStorage.removeItem(
      `investment_pending_${memberId}`
    )
  }

  const handleInvestment = async () => {
    setError('')
    setSuccess('')

    const investmentAmount = Number(amount)

    if (!amount || !Number.isFinite(investmentAmount)) {
      setError('Please enter a valid investment amount.')
      return
    }

    if (investmentAmount < 1000) {
      setError('Minimum investment amount is ₹1,000.')
      return
    }

    if (
      Math.round(investmentAmount * 100) !==
      investmentAmount * 100
    ) {
      setError('Maximum 2 decimal places are allowed.')
      return
    }

    if (investmentAmount > balance) {
      setError('Insufficient wallet balance.')
      return
    }

    const confirmed = window.confirm(
      `Are you sure you want to activate investment of ₹${investmentAmount.toLocaleString('en-IN')}? This amount will be deducted from your wallet.`
    )

    if (!confirmed) return

    try {
      setActivating(true)

      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please login first.')

      // Reuse the same request ID when retrying the same amount.
      const requestId = getPendingRequest(
        user.id,
        investmentAmount
      )

      const { data, error: rpcError } = await supabase.rpc(
        'activate_wallet_investment',
        {
          p_amount: investmentAmount,
          p_request_id: requestId
        }
      )

      if (rpcError) throw rpcError

      if (!data) {
        throw new Error('Investment activation failed.')
      }

      // Clear request only after successful server response.
      clearPendingRequest(user.id)

      setAmount('')
      setSuccess(
        `Investment activated successfully! Investment ID: ${String(data).slice(0, 8).toUpperCase()}`
      )

      await loadInvestmentData()

    } catch (err: any) {
      console.error('Investment activation error:', err)

      setError(
        err.message ||
        'Activation response could not be confirmed. Retry the same amount to safely check the request.'
      )
    } finally {
      setActivating(false)
    }
  }

  const totalInvestment = investments.reduce(
    (total, item) => total + Number(item.amount),
    0
  )

  const activeInvestments = investments.filter(
    item => item.status === 'active'
  )

  const activeAmount = activeInvestments.reduce(
    (total, item) => total + Number(item.amount),
    0
  )

  const formatCurrency = (value: number) =>
    `₹${value.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })

  return (
    <div className="investment-page">

      {/* HEADER */}

      <div className="investment-header">

        <div className="investment-heading-left">

          <div className="investment-heading-icon">
            <TrendingUp size={27} />
          </div>

          <div>
            <span className="investment-eyebrow">
              MEMBER FINANCE
            </span>

            <h2>My Investments</h2>

            <p>
              Activate and manage your investments.
            </p>
          </div>

        </div>

        <button
          className="investment-refresh"
          onClick={loadInvestmentData}
          disabled={loading || activating}
        >
          <RefreshCw
            size={16}
            className={loading ? 'investment-spin' : ''}
          />
          Refresh
        </button>

      </div>

      {/* ALERTS */}

      {success && (
        <div className="investment-alert success">
          <CheckCircle size={19} />
          <span>{success}</span>

          <button onClick={() => setSuccess('')}>
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="investment-alert error">
          <AlertCircle size={19} />
          <span>{error}</span>

          <button onClick={() => setError('')}>
            ×
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="investment-stats">

        <div className="investment-stat-card">

          <div className="investment-stat-icon wallet">
            <Wallet size={23} />
          </div>

          <div>
            <p>Available Wallet Balance</p>

            <h3>
              {loading ? '...' : formatCurrency(balance)}
            </h3>

            <span>Available for investment</span>
          </div>

        </div>

        <div className="investment-stat-card">

          <div className="investment-stat-icon active">
            <TrendingUp size={23} />
          </div>

          <div>
            <p>Active Investment</p>

            <h3>
              {loading ? '...' : formatCurrency(activeAmount)}
            </h3>

            <span>
              {activeInvestments.length} active records
            </span>
          </div>

        </div>

        <div className="investment-stat-card">

          <div className="investment-stat-icon total">
            <CircleDollarSign size={23} />
          </div>

          <div>
            <p>Total Investment</p>

            <h3>
              {loading ? '...' : formatCurrency(totalInvestment)}
            </h3>

            <span>
              {investments.length} total records
            </span>
          </div>

        </div>

      </div>

      {/* ACTIVATION FORM */}

      <div className="investment-content">

        <div className="investment-section-header">

          <div>
            <h3>
              <CircleDollarSign size={19} />
              Activate New Investment
            </h3>

            <p>
              Invest using your available wallet balance.
            </p>
          </div>

          <span className="investment-minimum">
            Minimum ₹1,000
          </span>

        </div>

        <div className="investment-form">

          <div className="investment-form-info">

            <div className="investment-form-icon">
              <Wallet size={26} />
            </div>

            <div>
              <span>YOUR AVAILABLE BALANCE</span>

              <h2>
                {loading ? 'Loading...' : formatCurrency(balance)}
              </h2>
            </div>

          </div>

          <label className="investment-label">
            Investment Amount (₹)
          </label>

          <div className="investment-input-wrapper">

            <span>₹</span>

            <input
              type="number"
              min="1000"
              step="0.01"
              placeholder="Enter investment amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={loading || activating}
            />

          </div>

          <div className="investment-quick-amounts">

            {[1000, 2000, 5000, 10000].map(value => (
              <button
                key={value}
                type="button"
                onClick={() => setAmount(String(value))}
                disabled={
                  loading ||
                  activating ||
                  balance < value
                }
              >
                ₹{value.toLocaleString('en-IN')}
              </button>
            ))}

          </div>

          <div className="investment-rules">

            <div>
              <ShieldCheck size={17} />
              <span>Minimum Investment: ₹1,000</span>
            </div>

            <div>
              <TrendingUp size={17} />
              <span>Configured ROI Rate: 1% daily</span>
            </div>

            <div>
              <Clock size={17} />
              <span>ROI Cycle: Maximum 200 days</span>
            </div>

          </div>

          <button
            className="investment-activate-button"
            onClick={handleInvestment}
            disabled={
              loading ||
              activating ||
              !amount ||
              Number(amount) < 1000 ||
              Number(amount) > balance
            }
          >

            {activating ? (
              <>
                <RefreshCw
                  size={18}
                  className="investment-spin"
                />
                Activating Investment...
              </>
            ) : (
              <>
                <TrendingUp size={18} />
                Activate Investment
              </>
            )}

          </button>

          <p className="investment-disclaimer">
            <AlertCircle size={14} />

            The entered amount will be deducted from your wallet after confirmation.
          </p>

        </div>

      </div>

      {/* INVESTMENT HISTORY */}

      <div className="investment-content">

        <div className="investment-section-header">

          <div>
            <h3>
              <CalendarDays size={19} />
              Investment History
            </h3>

            <p>
              All your investment activation records.
            </p>
          </div>

          <span className="investment-count">
            {investments.length} Records
          </span>

        </div>

        {loading ? (
          <div className="investment-loading">
            <RefreshCw
              size={24}
              className="investment-spin"
            />

            <p>Loading investment records...</p>
          </div>
        ) : investments.length === 0 ? (
          <div className="investment-empty">

            <CircleDollarSign size={42} />

            <h3>No Investments Yet</h3>

            <p>
              Your activated investments will appear here.
            </p>

          </div>
        ) : (
          <div className="investment-table-wrapper">

            <table className="investment-table">

              <thead>
                <tr>
                  <th>INVESTMENT ID</th>
                  <th>AMOUNT</th>
                  <th>ROI RATE</th>
                  <th>DURATION</th>
                  <th>INVESTMENT DATE</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>

                {investments.map(item => (
                  <tr key={item.id}>

                    <td>
                      <span className="investment-id">
                        {item.id.slice(0, 8).toUpperCase()}
                      </span>
                    </td>

                    <td>
                      <strong className="investment-amount">
                        {formatCurrency(Number(item.amount))}
                      </strong>
                    </td>

                    <td>
                      {Number(item.roi_rate).toFixed(2)}%
                    </td>

                    <td>
                      {item.roi_duration_days} Days
                    </td>

                    <td>
                      <span className="investment-date">
                        <CalendarDays size={14} />
                        {formatDate(item.investment_date)}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`investment-status ${item.status}`}
                      >
                        <i />
                        {item.status}
                      </span>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

      </div>

      <div className="investment-footer">
        <ArrowDownRight size={15} />

        Investment amounts are deducted from your available wallet balance.
      </div>

    </div>
  )
}

export default Investment