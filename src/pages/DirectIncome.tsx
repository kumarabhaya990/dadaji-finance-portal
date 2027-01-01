import { useCallback, useEffect, useState } from 'react'
import {
  RefreshCw,
  TrendingUp,
  Users,
  IndianRupee,
  CalendarDays,
  CheckCircle,
  Clock
} from 'lucide-react'
import { supabase } from '../services/supabase'
import './DirectIncome.css'

type DirectIncomeRecord = {
  id: string
  investment_id: string
  member_id: string
  sponsor_id: string
  basis_amount: number
  income_rate: number
  amount: number
  status: string
  created_at: string
}

type MemberInfo = {
  id: string
  user_id: string
  full_name: string
}

type InvestmentInfo = {
  id: string
  amount: number
}

function DirectIncome() {
  const [records, setRecords] = useState<DirectIncomeRecord[]>([])
  const [members, setMembers] = useState<Record<string, MemberInfo>>({})
  const [investments, setInvestments] = useState<Record<string, InvestmentInfo>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDirectIncome = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser()

      if (authError) throw authError

      if (!user) {
        throw new Error('Please login first.')
      }

      const { data, error: historyError } = await supabase
        .from('direct_income_history')
        .select('*')
        .eq('sponsor_id', user.id)
        .order('created_at', { ascending: false })

      if (historyError) throw historyError

      const history = (data || []) as DirectIncomeRecord[]
      setRecords(history)

      if (history.length === 0) {
        setMembers({})
        setInvestments({})
        return
      }

      const memberIds = [...new Set(history.map(item => item.member_id))]
      const investmentIds = [...new Set(history.map(item => item.investment_id))]

      const [
        { data: memberData, error: memberError },
        { data: investmentData, error: investmentError }
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, user_id, full_name')
          .in('id', memberIds),

        supabase
          .from('investments')
          .select('id, amount')
          .in('id', investmentIds)
      ])

      if (memberError) throw memberError
      if (investmentError) throw investmentError

      const memberMap: Record<string, MemberInfo> = {}
      const investmentMap: Record<string, InvestmentInfo> = {}

      ;(memberData || []).forEach(member => {
        memberMap[member.id] = member as MemberInfo
      })

      ;(investmentData || []).forEach(investment => {
        investmentMap[investment.id] = investment as InvestmentInfo
      })

      setMembers(memberMap)
      setInvestments(investmentMap)

    } catch (err) {
      console.error('Direct income loading failed:', err)
      setError(err instanceof Error ? err.message : 'Unable to load Direct Income.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDirectIncome()
  }, [loadDirectIncome])

  const totalIncome = records
    .filter(record => record.status === 'credited')
    .reduce((sum, record) => sum + Number(record.amount), 0)

  const totalBusiness = records
    .reduce((sum, record) => sum + Number(record.basis_amount), 0)

  const totalMembers = new Set(records.map(record => record.member_id)).size

  const creditedCount = records.filter(
    record => record.status === 'credited'
  ).length

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount)

  const formatDate = (date: string) =>
    new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })

  return (
    <div className="direct-income-page">

      <div className="direct-income-header">
        <div>
          <span className="direct-income-eyebrow">EARNINGS REPORT</span>
          <h1>Direct Income</h1>
          <p>Your referral investment income and transaction history.</p>
        </div>

        <button
          className="direct-income-refresh"
          onClick={loadDirectIncome}
          disabled={loading}
        >
          <RefreshCw size={17} className={loading ? 'spinning' : ''} />
          Refresh
        </button>
      </div>

      <div className="direct-income-info">
        <div className="direct-income-info-icon">
          <TrendingUp size={23} />
        </div>
        <div>
          <strong>Direct Income Rate: 5%</strong>
          <p>You receive 5% of your direct member's activated investment.</p>
        </div>
      </div>

      <div className="direct-income-stats">

        <div className="direct-income-stat-card">
          <div className="direct-income-stat-icon green">
            <IndianRupee size={22} />
          </div>
          <div>
            <span>TOTAL DIRECT INCOME</span>
            <h2>{formatCurrency(totalIncome)}</h2>
            <p>Successfully credited</p>
          </div>
        </div>

        <div className="direct-income-stat-card">
          <div className="direct-income-stat-icon blue">
            <TrendingUp size={22} />
          </div>
          <div>
            <span>TOTAL INVESTMENT BUSINESS</span>
            <h2>{formatCurrency(totalBusiness)}</h2>
            <p>Direct member investments</p>
          </div>
        </div>

        <div className="direct-income-stat-card">
          <div className="direct-income-stat-icon purple">
            <Users size={22} />
          </div>
          <div>
            <span>INCOME GENERATING MEMBERS</span>
            <h2>{totalMembers}</h2>
            <p>Members who generated income</p>
          </div>
        </div>

        <div className="direct-income-stat-card">
          <div className="direct-income-stat-icon orange">
            <CheckCircle size={22} />
          </div>
          <div>
            <span>TOTAL TRANSACTIONS</span>
            <h2>{creditedCount}</h2>
            <p>Credited transactions</p>
          </div>
        </div>

      </div>

      <div className="direct-income-table-card">

        <div className="direct-income-table-header">
          <div>
            <h2>Direct Income History</h2>
            <p>All your direct referral income transactions.</p>
          </div>
          <span className="direct-income-count">
            {records.length} Records
          </span>
        </div>

        {error && (
          <div className="direct-income-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="direct-income-empty">
            <RefreshCw size={25} className="spinning" />
            <p>Loading Direct Income...</p>
          </div>
        ) : records.length === 0 ? (
          <div className="direct-income-empty">
            <TrendingUp size={35} />
            <h3>No Direct Income Yet</h3>
            <p>
              Your Direct Income will appear here when your direct members
              activate their investments.
            </p>
          </div>
        ) : (
          <div className="direct-income-table-wrapper">
            <table className="direct-income-table">
              <thead>
                <tr>
                  <th>DATE</th>
                  <th>MEMBER</th>
                  <th>INVESTMENT ID</th>
                  <th>INVESTMENT</th>
                  <th>RATE</th>
                  <th>INCOME</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {records.map(record => {
                  const member = members[record.member_id]
                  const investment = investments[record.investment_id]

                  return (
                    <tr key={record.id}>
                      <td>
                        <div className="direct-income-date">
                          <CalendarDays size={15} />
                          {formatDate(record.created_at)}
                        </div>
                      </td>

                      <td>
                        <div className="direct-income-member">
                          <strong>
                            {member?.full_name || 'Member'}
                          </strong>
                          <span>
                            {member?.user_id || 'ID unavailable'}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="direct-income-id">
                          {record.investment_id.slice(0, 8)}...
                        </span>
                      </td>

                      <td>
                        {formatCurrency(Number(investment?.amount ?? record.basis_amount))}
                      </td>

                      <td>{Number(record.income_rate).toFixed(2)}%</td>

                      <td className="direct-income-amount">
                        {formatCurrency(Number(record.amount))}
                      </td>

                      <td>
                        <span
                          className={`direct-income-status ${record.status}`}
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

      </div>

    </div>
  )
}

export default DirectIncome