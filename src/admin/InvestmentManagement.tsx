import { useEffect, useMemo, useState } from 'react'
import {
  TrendingUp,
  Wallet,
  CheckCircle,
  Clock,
  Search,
  RefreshCw,
  IndianRupee,
  CalendarDays
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './InvestmentManagement.css'

type Investment = {
  id: string
  member_id: string
  user_id: string
  full_name: string
  amount: number
  investment_date: string
  status: string
  roi_rate: number
  roi_duration_days: number
}

function InvestmentManagement() {
  const [investments, setInvestments] = useState<Investment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const loadInvestments = async () => {
    setLoading(true)

    try {
      const { data, error } = await supabase
        .from('investments')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      const investmentRows = data || []

      if (investmentRows.length === 0) {
        setInvestments([])
        return
      }

      const memberIds = [
        ...new Set(investmentRows.map((item) => item.member_id))
      ]

      const { data: members, error: memberError } = await supabase
        .from('profiles')
        .select('id, user_id, full_name')
        .in('id', memberIds)

      if (memberError) throw memberError

      const memberMap = new Map(
        (members || []).map((member) => [
          member.id,
          member
        ])
      )

      const formattedData = investmentRows.map((investment) => {
        const member = memberMap.get(investment.member_id)

        return {
          ...investment,
          user_id: member?.user_id || 'N/A',
          full_name: member?.full_name || 'Unknown Member'
        }
      })

      setInvestments(formattedData)
    } catch (error) {
      console.error('Investment loading error:', error)
      window.alert('Unable to load investment records.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInvestments()
  }, [])

  const stats = useMemo(() => {
    const totalAmount = investments.reduce(
      (sum, item) => sum + Number(item.amount),
      0
    )

    const active = investments.filter(
      (item) => item.status === 'active'
    )

    const completed = investments.filter(
      (item) => item.status === 'completed'
    )

    return {
      total: investments.length,
      totalAmount,
      active: active.length,
      completed: completed.length
    }
  }, [investments])

  const filteredInvestments = useMemo(() => {
    return investments.filter((item) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        item.user_id.toLowerCase().includes(searchText) ||
        item.full_name.toLowerCase().includes(searchText) ||
        item.id.toLowerCase().includes(searchText)

      const matchesStatus =
        statusFilter === 'all' ||
        item.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [investments, search, statusFilter])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  return (
    <div className="investment-admin-page">

      {/* PAGE HEADER */}

      <div className="investment-admin-header">
        <div>
          <h2>Investment Management</h2>
          <p>
            Monitor member investments and investment records.
          </p>
        </div>

        <button
          className="investment-refresh-btn"
          onClick={loadInvestments}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="investment-admin-stats">

        <div className="investment-stat-card">
          <div className="investment-stat-icon purple">
            <Wallet size={23} />
          </div>

          <div>
            <p>Total Investments</p>
            <h3>{stats.total}</h3>
          </div>
        </div>

        <div className="investment-stat-card">
          <div className="investment-stat-icon orange">
            <IndianRupee size={23} />
          </div>

          <div>
            <p>Total Investment Amount</p>
            <h3>{formatCurrency(stats.totalAmount)}</h3>
          </div>
        </div>

        <div className="investment-stat-card">
          <div className="investment-stat-icon green">
            <CheckCircle size={23} />
          </div>

          <div>
            <p>Active Investments</p>
            <h3>{stats.active}</h3>
          </div>
        </div>

        <div className="investment-stat-card">
          <div className="investment-stat-icon blue">
            <TrendingUp size={23} />
          </div>

          <div>
            <p>Completed Investments</p>
            <h3>{stats.completed}</h3>
          </div>
        </div>

      </div>

      {/* FILTERS */}

      <div className="investment-admin-toolbar">

        <div className="investment-search-box">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search member ID, name or investment ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="investment-status-filter"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

      </div>

      {/* INVESTMENT TABLE */}

      <div className="investment-admin-table-card">

        <div className="investment-table-heading">
          <div>
            <h3>All Investment Records</h3>
            <p>
              Showing {filteredInvestments.length} of {investments.length} records
            </p>
          </div>
        </div>

        <div className="investment-table-wrapper">

          <table className="investment-admin-table">

            <thead>
              <tr>
                <th>Member Details</th>
                <th>Investment ID</th>
                <th>Amount</th>
                <th>Investment Date</th>
                <th>ROI Rate</th>
                <th>Duration</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={7} className="investment-empty">
                    Loading investment records...
                  </td>
                </tr>
              ) : filteredInvestments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="investment-empty">
                    <Wallet size={35} />
                    <h3>No Investment Found</h3>
                    <p>No matching investment records available.</p>
                  </td>
                </tr>
              ) : (
                filteredInvestments.map((item) => (
                  <tr key={item.id}>

                    <td>
                      <div className="investment-member-info">
                        <strong>{item.full_name}</strong>
                        <span>{item.user_id}</span>
                      </div>
                    </td>

                    <td>
                      <span className="investment-id">
                        {item.id.slice(0, 8)}...
                      </span>
                    </td>

                    <td className="investment-amount">
                      {formatCurrency(Number(item.amount))}
                    </td>

                    <td>
                      <div className="investment-date">
                        <CalendarDays size={15} />
                        {formatDate(item.investment_date)}
                      </div>
                    </td>

                    <td>
                      <strong>{item.roi_rate}% / Day</strong>
                    </td>

                    <td>
                      <span className="investment-duration">
                        <Clock size={14} />
                        {item.roi_duration_days} Days
                      </span>
                    </td>

                    <td>
                      <span
                        className={`investment-status ${item.status}`}
                      >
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

      <div className="investment-admin-footer">
        © 2026 Dadaji Finance Portal. Investment Management.
      </div>

    </div>
  )
}

export default InvestmentManagement