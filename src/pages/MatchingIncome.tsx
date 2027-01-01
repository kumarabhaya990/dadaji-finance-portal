import { useEffect, useState } from 'react'
import { supabase } from '../services/supabase'

import {
  Network,
  TrendingUp,
  CalendarDays,
  Wallet,
  RefreshCw,
  CheckCircle,
  Clock
} from 'lucide-react'

import './MatchingIncome.css'

type MatchingCycle = {
  id: string
  cycle_number: number
  matched_business: number
  income_rate: number
  max_days: number
  completed_days: number
  start_date: string
  end_date: string
  status: string
}

type MatchingHistory = {
  id: string
  payout_date: string
  payout_day: number
  matched_business: number
  income_rate: number
  amount: number
  status: string
}

const formatAmount = (amount: number) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`

function MatchingIncome() {
  const [cycles, setCycles] = useState<MatchingCycle[]>([])
  const [history, setHistory] = useState<MatchingHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadMatchingData()
  }, [])

  const loadMatchingData = async () => {
    setLoading(true)
    setError('')

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please login again.')

      const [cycleResult, historyResult] = await Promise.all([
        supabase
          .from('matching_income_cycles')
          .select(`
            id,
            cycle_number,
            matched_business,
            income_rate,
            max_days,
            completed_days,
            start_date,
            end_date,
            status
          `)
          .eq('member_id', user.id)
          .order('cycle_number', { ascending: false }),

        supabase
          .from('matching_income_history')
          .select(`
            id,
            payout_date,
            payout_day,
            matched_business,
            income_rate,
            amount,
            status
          `)
          .eq('member_id', user.id)
          .order('payout_date', { ascending: false })
      ])

      if (cycleResult.error) throw cycleResult.error
      if (historyResult.error) throw historyResult.error

      setCycles(cycleResult.data || [])
      setHistory(historyResult.data || [])
    } catch (err) {
      console.error('Matching income loading failed:', err)

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load matching income.'
      )
    } finally {
      setLoading(false)
    }
  }

  const totalIncome = history
    .filter(item => item.status === 'credited')
    .reduce((sum, item) => sum + Number(item.amount), 0)

  const activeCycles = cycles.filter(
    cycle => cycle.status === 'active'
  )

  const totalMatchedBusiness = cycles.reduce(
    (sum, cycle) => sum + Number(cycle.matched_business),
    0
  )

  const totalPayoutDays = cycles.reduce(
    (sum, cycle) => sum + Number(cycle.completed_days),
    0
  )

  const getStatusClass = (status: string) => {
    if (status === 'credited' || status === 'completed') {
      return 'matching-status success'
    }

    if (status === 'active') {
      return 'matching-status active'
    }

    return 'matching-status pending'
  }

  if (loading) {
    return (
      <div className="matching-page">
        <div className="matching-loading">
          <RefreshCw className="spin" size={28} />
          <p>Loading Matching Income...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="matching-page">

      <div className="matching-header">
        <div>
          <h1>Matching Income</h1>
          <p>
            Track your binary matching cycles and daily income.
          </p>
        </div>

        <button
          className="matching-refresh"
          onClick={loadMatchingData}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="matching-error">
          {error}
        </div>
      )}

      <div className="matching-stats">

        <div className="matching-stat-card">
          <div className="matching-stat-icon green">
            <Wallet size={23} />
          </div>
          <div>
            <span>TOTAL MATCHING INCOME</span>
            <h2>{formatAmount(totalIncome)}</h2>
          </div>
        </div>

        <div className="matching-stat-card">
          <div className="matching-stat-icon blue">
            <Network size={23} />
          </div>
          <div>
            <span>TOTAL MATCHED BUSINESS</span>
            <h2>{formatAmount(totalMatchedBusiness)}</h2>
          </div>
        </div>

        <div className="matching-stat-card">
          <div className="matching-stat-icon purple">
            <TrendingUp size={23} />
          </div>
          <div>
            <span>ACTIVE CYCLES</span>
            <h2>{activeCycles.length}</h2>
          </div>
        </div>

        <div className="matching-stat-card">
          <div className="matching-stat-icon orange">
            <CalendarDays size={23} />
          </div>
          <div>
            <span>COMPLETED PAYOUT DAYS</span>
            <h2>{totalPayoutDays}</h2>
          </div>
        </div>

      </div>

      <div className="matching-section">

        <div className="matching-section-heading">
          <div>
            <h2>Matching Cycles</h2>
            <p>Your binary matching cycle details</p>
          </div>

          <span>{cycles.length} Cycles</span>
        </div>

        {cycles.length === 0 ? (
          <div className="matching-empty">
            <Network size={35} />
            <h3>No Matching Cycles Yet</h3>
            <p>
              A matching cycle will appear when eligible
              left and right business is available.
            </p>
          </div>
        ) : (
          <div className="matching-cycle-grid">

            {cycles.map(cycle => {
              const progress = Math.min(
                100,
                (Number(cycle.completed_days) /
                  Number(cycle.max_days)) * 100
              )

              const dailyIncome =
                Number(cycle.matched_business) *
                Number(cycle.income_rate) / 100

              return (
                <div
                  className="matching-cycle-card"
                  key={cycle.id}
                >

                  <div className="matching-cycle-top">
                    <div>
                      <span>Cycle #{cycle.cycle_number}</span>
                      <h3>
                        {formatAmount(
                          Number(cycle.matched_business)
                        )}
                      </h3>
                      <p>Matched Business</p>
                    </div>

                    <span className={getStatusClass(cycle.status)}>
                      {cycle.status}
                    </span>
                  </div>

                  <div className="matching-cycle-details">

                    <div>
                      <span>Daily Rate</span>
                      <strong>{cycle.income_rate}%</strong>
                    </div>

                    <div>
                      <span>Daily Income</span>
                      <strong>{formatAmount(dailyIncome)}</strong>
                    </div>

                    <div>
                      <span>Completed Days</span>
                      <strong>
                        {cycle.completed_days}/{cycle.max_days}
                      </strong>
                    </div>

                    <div>
                      <span>Start Date</span>
                      <strong>
                        {new Date(
                          cycle.start_date
                        ).toLocaleDateString('en-IN')}
                      </strong>
                    </div>

                    <div>
                      <span>End Date</span>
                      <strong>
                        {new Date(
                          cycle.end_date
                        ).toLocaleDateString('en-IN')}
                      </strong>
                    </div>

                  </div>

                  <div className="matching-progress-heading">
                    <span>Cycle Progress</span>
                    <strong>{progress.toFixed(1)}%</strong>
                  </div>

                  <div className="matching-progress">
                    <div
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                </div>
              )
            })}

          </div>
        )}

      </div>

      <div className="matching-section">

        <div className="matching-section-heading">
          <div>
            <h2>Matching Payout History</h2>
            <p>Your credited daily matching income</p>
          </div>

          <span>{history.length} Records</span>
        </div>

        <div className="matching-table-wrapper">

          <table className="matching-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Payout Day</th>
                <th>Matched Business</th>
                <th>Rate</th>
                <th>Income</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="matching-empty small">
                      <Clock size={28} />
                      <p>No matching payouts available yet.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                history.map(item => (
                  <tr key={item.id}>
                    <td>
                      {new Date(
                        item.payout_date + 'T00:00:00'
                      ).toLocaleDateString('en-IN')}
                    </td>

                    <td>Day {item.payout_day}</td>

                    <td>
                      {formatAmount(item.matched_business)}
                    </td>

                    <td>{item.income_rate}%</td>

                    <td className="matching-income-amount">
                      {formatAmount(item.amount)}
                    </td>

                    <td>
                      <span className={getStatusClass(item.status)}>
                        {item.status === 'credited' && (
                          <CheckCircle size={13} />
                        )}
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

        </div>

      </div>

      <div className="matching-note">
        <strong>Note:</strong>
        Matching income is calculated on eligible matched business
        at the configured daily rate, subject to the cycle's
        maximum payout days.
      </div>

    </div>
  )
}

export default MatchingIncome