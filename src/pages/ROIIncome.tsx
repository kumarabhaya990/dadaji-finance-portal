import { useEffect, useState } from 'react'
import { supabase } from '../services/supabase'
import {
  TrendingUp,
  CalendarDays,
  Wallet,
  RefreshCw,
  IndianRupee,
  Clock
} from 'lucide-react'
import './ROIIncome.css'

interface ROIRecord {
  id: string
  investment_id: string
  roi_date: string
  roi_day: number
  principal_amount: number
  roi_rate: number
  amount: number
  status: string
  created_at: string
}

export default function ROIIncome() {
  const [records, setRecords] = useState<ROIRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadROIHistory = async () => {
    setLoading(true)
    setError('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError

      const user = authData.user

      if (!user) {
        throw new Error('Please login again.')
      }

      const { data, error: fetchError } = await supabase
        .from('investment_roi_history')
        .select(`
          id,
          investment_id,
          roi_date,
          roi_day,
          principal_amount,
          roi_rate,
          amount,
          status,
          created_at
        `)
        .eq('member_id', user.id)
        .order('roi_date', { ascending: false })

      if (fetchError) throw fetchError

      setRecords(data || [])
    } catch (err: any) {
      setError(err.message || 'Unable to load ROI history.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadROIHistory()
  }, [])

  const creditedRecords = records.filter(
    item => item.status === 'credited'
  )

  const totalIncome = creditedRecords.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  )

  const totalPrincipal = records.reduce(
    (total, item) =>
      total + Number(item.principal_amount || 0),
    0
  )

  const totalDays = creditedRecords.length

  const investmentIds = new Set(
    records.map(item => item.investment_id)
  )

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(value)

  const formatDate = (date: string) =>
    new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })

  return (
    <div className="roi-income-page">

      <div className="roi-income-header">
        <div>
          <span className="roi-eyebrow">EARNINGS REPORT</span>
          <h1>ROI Income</h1>
          <p>Your daily investment return history</p>
        </div>

        <button
          className="roi-refresh-btn"
          onClick={loadROIHistory}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="roi-info-banner">
        <div className="roi-info-icon">
          <TrendingUp size={25} />
        </div>

        <div>
          <h3>Daily ROI – 1%</h3>
          <p>
            Daily return is calculated on the original investment
            amount for a maximum of 200 days.
          </p>
        </div>
      </div>

      <div className="roi-stats-grid">

        <div className="roi-stat-card">
          <div className="roi-stat-icon gold">
            <IndianRupee size={21} />
          </div>
          <div>
            <span>Total ROI Income</span>
            <h2>{formatCurrency(totalIncome)}</h2>
          </div>
        </div>

        <div className="roi-stat-card">
          <div className="roi-stat-icon green">
            <CalendarDays size={21} />
          </div>
          <div>
            <span>Total ROI Days</span>
            <h2>{totalDays}</h2>
          </div>
        </div>

        <div className="roi-stat-card">
          <div className="roi-stat-icon blue">
            <Wallet size={21} />
          </div>
          <div>
            <span>Investments</span>
            <h2>{investmentIds.size}</h2>
          </div>
        </div>

        <div className="roi-stat-card">
          <div className="roi-stat-icon purple">
            <Clock size={21} />
          </div>
          <div>
            <span>Total Principal</span>
            <h2>{formatCurrency(totalPrincipal)}</h2>
          </div>
        </div>

      </div>

      <div className="roi-history-card">

        <div className="roi-history-heading">
          <div>
            <h2>Daily ROI History</h2>
            <p>Your investment payout records</p>
          </div>

          <span className="roi-record-count">
            {records.length} Records
          </span>
        </div>

        {loading ? (
          <div className="roi-loading">
            <RefreshCw className="roi-spin" size={25} />
            <p>Loading ROI history...</p>
          </div>
        ) : error ? (
          <div className="roi-error">
            {error}
            <button onClick={loadROIHistory}>Try Again</button>
          </div>
        ) : records.length === 0 ? (
          <div className="roi-empty">
            <Wallet size={38} />
            <h3>No ROI Income Yet</h3>
            <p>
              Your daily ROI records will appear here
              after your investment payouts begin.
            </p>
          </div>
        ) : (
          <div className="roi-table-wrapper">
            <table className="roi-table">
              <thead>
                <tr>
                  <th>Payout Date</th>
                  <th>Investment ID</th>
                  <th>Principal</th>
                  <th>ROI Rate</th>
                  <th>ROI Day</th>
                  <th>Income</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {records.map(record => (
                  <tr key={record.id}>
                    <td>{formatDate(record.roi_date)}</td>

                    <td>
                      <span className="roi-investment-id">
                        {record.investment_id.slice(0, 8)}...
                      </span>
                    </td>

                    <td>
                      {formatCurrency(
                        Number(record.principal_amount)
                      )}
                    </td>

                    <td>{record.roi_rate}%</td>

                    <td>
                      <span className="roi-day-badge">
                        {record.roi_day}/200
                      </span>
                    </td>

                    <td className="roi-income-amount">
                      {formatCurrency(Number(record.amount))}
                    </td>

                    <td>
                      <span
                        className={`roi-status ${
                          record.status === 'credited'
                            ? 'credited'
                            : 'reversed'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  )
}