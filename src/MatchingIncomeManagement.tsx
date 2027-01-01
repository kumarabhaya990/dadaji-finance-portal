import { useEffect, useMemo, useState } from 'react'
import {
  Network,
  IndianRupee,
  TrendingUp,
  RefreshCw,
  Search,
  CheckCircle,
  Clock,
  CalendarDays,
  Users,
  Activity,
  X
} from 'lucide-react'

import { supabase } from './services/supabase'
import './MatchingIncomeManagement.css'

type Cycle = {
  id: string
  member_id: string
  cycle_number: number
  matched_business: number
  income_rate: number
  max_days: number
  completed_days: number
  start_date: string
  end_date: string
  status: string
  created_at?: string
}

type History = {
  id: string
  cycle_id: string
  member_id: string
  payout_date: string
  payout_day: number
  matched_business: number
  income_rate: number
  amount: number
  status: string
}

type Ledger = {
  id: string
  ancestor_id: string
  investor_member_id: string
  investment_id: string
  leg_position: string
  business_amount: number
  consumed_amount: number
  investment_date: string
}

type Member = {
  id: string
  user_id: string
  full_name: string
}

function MatchingIncomeManagement() {
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [history, setHistory] = useState<History[]>([])
  const [ledger, setLedger] = useState<Ledger[]>([])
  const [members, setMembers] = useState<Member[]>([])

  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')

  const [filter, setFilter] = useState('all')
  const [activeTab, setActiveTab] = useState('cycles')

  const fetchData = async () => {
    setLoading(true)

    try {
      const [
        cycleResult,
        historyResult,
        ledgerResult,
        memberResult
      ] = await Promise.all([
        supabase
          .from('matching_income_cycles')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1000),

        supabase
          .from('matching_income_history')
          .select('*')
          .order('payout_date', { ascending: false })
          .limit(1000),

        supabase
          .from('binary_business_ledger')
          .select('*')
          .order('investment_date', { ascending: false })
          .limit(1000),

        supabase
          .from('profiles')
          .select('id, user_id, full_name')
          .eq('role', 'member')
      ])

      if (cycleResult.error) throw cycleResult.error
      if (historyResult.error) throw historyResult.error
      if (ledgerResult.error) throw ledgerResult.error
      if (memberResult.error) throw memberResult.error

      setCycles((cycleResult.data || []) as Cycle[])
      setHistory((historyResult.data || []) as History[])
      setLedger((ledgerResult.data || []) as Ledger[])
      setMembers((memberResult.data || []) as Member[])

    } catch (error) {
      console.error('Matching management error:', error)

      window.alert(
        error instanceof Error
          ? error.message
          : 'Unable to load matching income data.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const memberMap = useMemo(
    () => new Map(members.map(member => [member.id, member])),
    [members]
  )

  const formatMoney = (value: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(Number(value || 0))

  const formatDate = (value: string) =>
    new Date(value + 'T00:00:00').toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })

  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date())

  const creditedHistory = history.filter(
    item => item.status === 'credited'
  )

  const totalPayout = creditedHistory.reduce(
    (sum, item) => sum + Number(item.amount),
    0
  )

  const todayPayout = creditedHistory
    .filter(item => item.payout_date === today)
    .reduce((sum, item) => sum + Number(item.amount), 0)

  const activeCycles = cycles.filter(
    item => item.status === 'active'
  )

  const totalMatchedBusiness = cycles.reduce(
    (sum, item) => sum + Number(item.matched_business),
    0
  )

  const totalAvailableBusiness = ledger.reduce(
    (sum, item) =>
      sum +
      Number(item.business_amount) -
      Number(item.consumed_amount),
    0
  )

  const getSearchMember = (id: string) => {
    const member = memberMap.get(id)

    return `${member?.full_name || ''} ${member?.user_id || ''}`
      .toLowerCase()
  }

  // Search button action
  const handleSearch = () => {
    setAppliedSearch(search.trim().toLowerCase())
  }

  // Clear search and filters
  const handleClearSearch = () => {
    setSearch('')
    setAppliedSearch('')
    setFilter('all')
  }

  // Matching cycles filtering
  const filteredCycles = cycles.filter(item => {
    const matchesSearch = getSearchMember(item.member_id)
      .includes(appliedSearch)

    const matchesFilter =
      filter === 'all' || item.status === filter

    return matchesSearch && matchesFilter
  })

  // Payout history filtering
  const filteredHistory = history.filter(item => {
    const matchesSearch = getSearchMember(item.member_id)
      .includes(appliedSearch)

    const matchesFilter =
      filter === 'all' || item.status === filter

    return matchesSearch && matchesFilter
  })

  // Binary business ledger filtering
  const filteredLedger = ledger.filter(item => {
    const investor = getSearchMember(item.investor_member_id)
    const ancestor = getSearchMember(item.ancestor_id)

    const matchesSearch =
      investor.includes(appliedSearch) ||
      ancestor.includes(appliedSearch)

    const matchesFilter =
      filter === 'all' || item.leg_position === filter

    return matchesSearch && matchesFilter
  })

  const statusClass = (status: string) => {
    if (status === 'credited' || status === 'completed') {
      return 'mim-status success'
    }

    if (status === 'active') {
      return 'mim-status active'
    }

    return 'mim-status pending'
  }

  return (
    <div className="mim-page">

      {/* HEADER */}

      <div className="mim-header">
        <div>
          <h2>Matching Income Management</h2>
          <p>Monitor binary business, matching cycles and payouts.</p>
        </div>

        <button
          className="mim-refresh"
          onClick={fetchData}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="mim-stats">

        <div className="mim-stat-card">
          <div className="mim-stat-icon">
            <IndianRupee size={23} />
          </div>
          <div>
            <p>Total Matching Payout</p>
            <h3>{formatMoney(totalPayout)}</h3>
            <span>Credited income</span>
          </div>
        </div>

        <div className="mim-stat-card">
          <div className="mim-stat-icon">
            <CalendarDays size={23} />
          </div>
          <div>
            <p>Today's Payout</p>
            <h3>{formatMoney(todayPayout)}</h3>
            <span>Today's credited income</span>
          </div>
        </div>

        <div className="mim-stat-card">
          <div className="mim-stat-icon">
            <Activity size={23} />
          </div>
          <div>
            <p>Active Cycles</p>
            <h3>{activeCycles.length}</h3>
            <span>Currently running</span>
          </div>
        </div>

        <div className="mim-stat-card">
          <div className="mim-stat-icon">
            <Network size={23} />
          </div>
          <div>
            <p>Total Matched Business</p>
            <h3>{formatMoney(totalMatchedBusiness)}</h3>
            <span>Cycle business</span>
          </div>
        </div>

        <div className="mim-stat-card">
          <div className="mim-stat-icon">
            <TrendingUp size={23} />
          </div>
          <div>
            <p>Available Business</p>
            <h3>{formatMoney(totalAvailableBusiness)}</h3>
            <span>Unconsumed ledger business</span>
          </div>
        </div>

        <div className="mim-stat-card">
          <div className="mim-stat-icon">
            <Users size={23} />
          </div>
          <div>
            <p>Total Members</p>
            <h3>{members.length}</h3>
            <span>Registered members</span>
          </div>
        </div>

      </div>

      {/* AUTOMATIC SCHEDULE */}

      <div className="mim-schedule">
        <div>
          <Clock size={23} />
        </div>

        <section>
          <h3>Automatic Matching Schedule</h3>
          <p>
            Cycle creation: 12:00 AM IST |
            ROI: 12:05 AM IST |
            Matching payout: 12:10 AM IST.
            Matching rate: 0.5% daily, maximum 200 payout days.
          </p>
        </section>

        <span>Scheduled</span>
      </div>

      {/* MAIN CONTENT */}

      <div className="mim-content-card">

        {/* TABS */}

        <div className="mim-tabs">
          <button
            className={activeTab === 'cycles' ? 'selected' : ''}
            onClick={() => {
              setActiveTab('cycles')
              setFilter('all')
              setSearch('')
              setAppliedSearch('')
            }}
          >
            Matching Cycles ({cycles.length})
          </button>

          <button
            className={activeTab === 'history' ? 'selected' : ''}
            onClick={() => {
              setActiveTab('history')
              setFilter('all')
              setSearch('')
              setAppliedSearch('')
            }}
          >
            Payout History ({history.length})
          </button>

          <button
            className={activeTab === 'ledger' ? 'selected' : ''}
            onClick={() => {
              setActiveTab('ledger')
              setFilter('all')
              setSearch('')
              setAppliedSearch('')
            }}
          >
            Business Ledger ({ledger.length})
          </button>
        </div>

        {/* TABLE HEADING */}

        <div className="mim-table-heading">
          <div>
            <h3>
              {activeTab === 'cycles'
                ? 'Matching Cycle Records'
                : activeTab === 'history'
                  ? 'Matching Payout Transactions'
                  : 'Binary Business Ledger'}
            </h3>

            <p>Search and monitor member-wise records.</p>
          </div>

          {/* SEARCH AND FILTER */}

          <div className="mim-filters">

            <div className="mim-search-section">

              <div className="mim-search">
                <Search size={17} />

                <input
                  type="text"
                  placeholder="Search member ID or name..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      handleSearch()
                    }
                  }}
                />

                {search && (
                  <button
                    type="button"
                    className="mim-input-clear"
                    onClick={() => setSearch('')}
                    title="Clear input"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <button
                type="button"
                className="mim-search-btn"
                onClick={handleSearch}
              >
                <Search size={16} />
                Search
              </button>

              <button
                type="button"
                className="mim-clear-btn"
                onClick={handleClearSearch}
              >
                Clear
              </button>

            </div>

            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option value="all">All Records</option>

              {activeTab === 'ledger' ? (
                <>
                  <option value="left">Left Leg</option>
                  <option value="right">Right Leg</option>
                </>
              ) : (
                <>
                  {activeTab === 'cycles' && (
                    <>
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </>
                  )}

                  {activeTab === 'history' && (
                    <>
                      <option value="credited">Credited</option>
                      <option value="reversed">Reversed</option>
                    </>
                  )}
                </>
              )}
            </select>

          </div>
        </div>

        {/* TABLES */}

        {loading ? (
          <div className="mim-empty">
            Loading matching records...
          </div>
        ) : (

          <div className="mim-table-wrapper">

            {/* CYCLES TABLE */}

            {activeTab === 'cycles' && (
              <table className="mim-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Cycle</th>
                    <th>Matched Business</th>
                    <th>Daily Rate</th>
                    <th>Daily Income</th>
                    <th>Progress</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCycles.map(item => {
                    const member = memberMap.get(item.member_id)

                    const progress = Math.min(
                      100,
                      Number(item.completed_days) /
                      Number(item.max_days) * 100
                    )

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="mim-member">
                            <strong>
                              {member?.full_name || 'Unknown'}
                            </strong>
                            <span>{member?.user_id || '-'}</span>
                          </div>
                        </td>

                        <td>#{item.cycle_number}</td>

                        <td>{formatMoney(item.matched_business)}</td>

                        <td>{item.income_rate}%</td>

                        <td className="mim-amount">
                          {formatMoney(
                            item.matched_business *
                            item.income_rate / 100
                          )}
                        </td>

                        <td>
                          {item.completed_days}/{item.max_days}

                          <div className="mim-progress">
                            <div style={{ width: `${progress}%` }} />
                          </div>
                        </td>

                        <td>{formatDate(item.start_date)}</td>
                        <td>{formatDate(item.end_date)}</td>

                        <td>
                          <span className={statusClass(item.status)}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}

            {/* HISTORY TABLE */}

            {activeTab === 'history' && (
              <table className="mim-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Cycle ID</th>
                    <th>Payout Date</th>
                    <th>Payout Day</th>
                    <th>Matched Business</th>
                    <th>Rate</th>
                    <th>Income</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredHistory.map(item => {
                    const member = memberMap.get(item.member_id)

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="mim-member">
                            <strong>
                              {member?.full_name || 'Unknown'}
                            </strong>
                            <span>{member?.user_id || '-'}</span>
                          </div>
                        </td>

                        <td>{item.cycle_id.slice(0, 8)}</td>

                        <td>{formatDate(item.payout_date)}</td>

                        <td>Day {item.payout_day}</td>

                        <td>{formatMoney(item.matched_business)}</td>

                        <td>{item.income_rate}%</td>

                        <td className="mim-amount">
                          {formatMoney(item.amount)}
                        </td>

                        <td>
                          <span className={statusClass(item.status)}>
                            {item.status === 'credited' && (
                              <CheckCircle size={13} />
                            )}
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}

            {/* LEDGER TABLE */}

            {activeTab === 'ledger' && (
              <table className="mim-table">
                <thead>
                  <tr>
                    <th>Binary Member</th>
                    <th>Investor Member</th>
                    <th>Investment ID</th>
                    <th>Leg</th>
                    <th>Business Amount</th>
                    <th>Consumed</th>
                    <th>Available</th>
                    <th>Investment Date</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLedger.map(item => {
                    const ancestor = memberMap.get(item.ancestor_id)
                    const investor = memberMap.get(item.investor_member_id)

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="mim-member">
                            <strong>
                              {ancestor?.full_name || 'Unknown'}
                            </strong>
                            <span>{ancestor?.user_id || '-'}</span>
                          </div>
                        </td>

                        <td>
                          <div className="mim-member">
                            <strong>
                              {investor?.full_name || 'Unknown'}
                            </strong>
                            <span>{investor?.user_id || '-'}</span>
                          </div>
                        </td>

                        <td>{item.investment_id.slice(0, 8)}</td>

                        <td>
                          <span className={`mim-leg ${item.leg_position}`}>
                            {item.leg_position.toUpperCase()}
                          </span>
                        </td>

                        <td>{formatMoney(item.business_amount)}</td>

                        <td>{formatMoney(item.consumed_amount)}</td>

                        <td className="mim-amount">
                          {formatMoney(
                            Number(item.business_amount) -
                            Number(item.consumed_amount)
                          )}
                        </td>

                        <td>
                          {new Date(
                            item.investment_date
                          ).toLocaleDateString('en-IN')}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}

            {/* EMPTY MESSAGE */}

            {(
              activeTab === 'cycles'
                ? filteredCycles.length === 0
                : activeTab === 'history'
                  ? filteredHistory.length === 0
                  : filteredLedger.length === 0
            ) && (
              <div className="mim-empty">
                No matching records found.
              </div>
            )}

          </div>
        )}

      </div>

      <div className="mim-footer">
        © 2027 Dadaji Finance Portal. Matching Income Management.
      </div>

    </div>
  )
}

export default MatchingIncomeManagement