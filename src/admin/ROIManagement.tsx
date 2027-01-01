import { useEffect, useMemo, useState } from 'react'
import {
  Percent,
  IndianRupee,
  CalendarDays,
  TrendingUp,
  RefreshCw,
  Search,
  CheckCircle,
  Clock
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './ROIManagement.css'

type ROIRecord = {
  id: string
  investment_id: string
  member_id: string
  roi_date: string
  roi_day: number
  principal_amount: number
  roi_rate: number
  amount: number
  status: string
  created_at: string
}

type Member = {
  id: string
  user_id: string
  full_name: string
}

type Investment = {
  id: string
  amount: number
  status: string
  roi_duration_days: number
}

function ROIManagement() {
  const [records, setRecords] = useState<ROIRecord[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [investments, setInvestments] = useState<Investment[]>([])

  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  const getTodayIST = () => {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date())
  }

  const fetchROIData = async () => {
    setLoading(true)

    try {
      const [
        historyResult,
        membersResult,
        investmentsResult
      ] = await Promise.all([
        supabase
          .from('investment_roi_history')
          .select('*')
          .order('roi_date', { ascending: false })
          .limit(1000),

        supabase
          .from('profiles')
          .select('id, user_id, full_name')
          .eq('role', 'member'),

        supabase
          .from('investments')
          .select('id, amount, status, roi_duration_days')
      ])

      if (historyResult.error) throw historyResult.error
      if (membersResult.error) throw membersResult.error
      if (investmentsResult.error) throw investmentsResult.error

      setRecords((historyResult.data ?? []) as ROIRecord[])
      setMembers((membersResult.data ?? []) as Member[])
      setInvestments((investmentsResult.data ?? []) as Investment[])
    } catch (error) {
      console.error('ROI loading error:', error)
      window.alert('Unable to load ROI records. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchROIData()
  }, [])

  const memberMap = useMemo(() => {
    return new Map(members.map((member) => [member.id, member]))
  }, [members])

  const investmentMap = useMemo(() => {
    return new Map(
      investments.map((investment) => [investment.id, investment])
    )
  }, [investments])

  const today = getTodayIST()

  const creditedRecords = records.filter(
    (record) => record.status === 'credited'
  )

  const totalPaid = creditedRecords.reduce(
    (total, record) => total + Number(record.amount),
    0
  )

  const todayRecords = creditedRecords.filter(
    (record) => record.roi_date === today
  )

  const todayPaid = todayRecords.reduce(
    (total, record) => total + Number(record.amount),
    0
  )

  const filteredRecords = records.filter((record) => {
    const member = memberMap.get(record.member_id)

    const searchText = [
      member?.full_name,
      member?.user_id,
      record.investment_id
    ]
      .join(' ')
      .toLowerCase()

    const matchesSearch = searchText.includes(search.toLowerCase())

    const matchesFilter =
      filter === 'all' || record.status === filter

    return matchesSearch && matchesFilter
  })

  const formatMoney = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(value)
  }

  const formatDate = (date: string) => {
    return new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  return (
    <div className="roi-page">

      <div className="roi-header">
        <div>
          <h2>ROI Management</h2>
          <p>Monitor daily investment returns and member ROI history.</p>
        </div>

        <button
          className="roi-refresh"
          onClick={fetchROIData}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="roi-stats">

        <div className="roi-stat-card">
          <div className="roi-stat-icon">
            <IndianRupee size={22} />
          </div>

          <div>
            <p>Total ROI Paid</p>
            <h3>{formatMoney(totalPaid)}</h3>
            <span>Loaded history records</span>
          </div>
        </div>

        <div className="roi-stat-card">
          <div className="roi-stat-icon">
            <CalendarDays size={22} />
          </div>

          <div>
            <p>Today's ROI</p>
            <h3>{formatMoney(todayPaid)}</h3>
            <span>{todayRecords.length} payments today</span>
          </div>
        </div>

        <div className="roi-stat-card">
          <div className="roi-stat-icon">
            <TrendingUp size={22} />
          </div>

          <div>
            <p>Total Transactions</p>
            <h3>{creditedRecords.length}</h3>
            <span>Successfully credited</span>
          </div>
        </div>

        <div className="roi-stat-card">
          <div className="roi-stat-icon">
            <Percent size={22} />
          </div>

          <div>
            <p>Active Investments</p>
            <h3>
              {investments.filter(
                (investment) => investment.status === 'active'
              ).length}
            </h3>
            <span>Currently running</span>
          </div>
        </div>

      </div>

      <div className="roi-info-card">
        <div className="roi-info-icon">
          <Clock size={22} />
        </div>

        <div>
          <h3>Automatic ROI Schedule</h3>
          <p>
            Daily processing is scheduled for 12:05 AM IST.
            ROI is calculated at 1% of the original investment amount,
            for a maximum of 200 days.
          </p>
        </div>

        <div className="roi-schedule-status">
          <span className="roi-status-dot" />
          Scheduled
        </div>
      </div>

      <div className="roi-table-card">

        <div className="roi-table-header">
          <div>
            <h3>ROI Transaction History</h3>
            <p>Member-wise daily ROI payment records</p>
          </div>

          <div className="roi-filters">

            <div className="roi-search">
              <Search size={17} />

              <input
                type="text"
                placeholder="Search member or investment..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">All Status</option>
              <option value="credited">Credited</option>
              <option value="reversed">Reversed</option>
            </select>

          </div>
        </div>

        {loading ? (
          <div className="roi-empty">
            Loading ROI records...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="roi-empty">
            No ROI transactions found.
          </div>
        ) : (

          <div className="roi-table-wrapper">
            <table className="roi-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Investment ID</th>
                  <th>Principal</th>
                  <th>ROI Date</th>
                  <th>ROI Day</th>
                  <th>ROI Rate</th>
                  <th>ROI Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => {
                  const member = memberMap.get(record.member_id)
                  const investment = investmentMap.get(
                    record.investment_id
                  )

                  return (
                    <tr key={record.id}>

                      <td>
                        <div className="roi-member">
                          <strong>
                            {member?.full_name ?? 'Unknown Member'}
                          </strong>

                          <span>
                            {member?.user_id ?? '-'}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="roi-id">
                          {record.investment_id.slice(0, 8)}
                        </span>
                      </td>

                      <td>
                        {formatMoney(Number(
                          investment?.amount ?? record.principal_amount
                        ))}
                      </td>

                      <td>{formatDate(record.roi_date)}</td>

                      <td>
                        <span className="roi-day">
                          Day {record.roi_day}
                        </span>
                      </td>

                      <td>{record.roi_rate}%</td>

                      <td className="roi-amount">
                        {formatMoney(Number(record.amount))}
                      </td>

                      <td>
                        <span
                          className={`roi-status ${
                            record.status === 'credited'
                              ? 'credited'
                              : 'reversed'
                          }`}
                        >
                          {record.status === 'credited' ? (
                            <CheckCircle size={14} />
                          ) : (
                            <Clock size={14} />
                          )}

                          {record.status}
                        </span>
                      </td>

                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="roi-table-footer">
          Showing {filteredRecords.length} of {records.length} records
        </div>

      </div>

      <div className="roi-footer">
        © 2026 Dadaji Finance Portal. ROI Management.
      </div>

    </div>
  )
}

export default ROIManagement