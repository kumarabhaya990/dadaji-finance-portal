import { useCallback, useEffect, useState } from 'react'

import {
  Users,
  UserCheck,
  Wallet,
  TrendingUp,
  IndianRupee,
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
  Activity,
  FileText,
  Calendar,
  CheckCircle,
  Clock,
  XCircle,
  PiggyBank
} from 'lucide-react'

import { supabase } from '../services/supabase'

import '../App.css'
import './AdminDashboard.css'

type ActivityItem = {
  id: string
  member_id: string
  member_name: string
  user_id: string
  title: string
  description: string
  amount: number
  status: string
  date: string
  type: 'investment' | 'fund' | 'withdrawal'
}

type DashboardStats = {
  totalMembers: number
  activeMembers: number
  totalInvestment: number
  totalROI: number
  directIncome: number
  matchingIncome: number
  fundWallet: number
  eWallet: number
  pendingFunds: number
  pendingFundAmount: number
  pendingWithdrawals: number
  pendingWithdrawalAmount: number
}

const initialStats: DashboardStats = {
  totalMembers: 0,
  activeMembers: 0,
  totalInvestment: 0,
  totalROI: 0,
  directIncome: 0,
  matchingIncome: 0,
  fundWallet: 0,
  eWallet: 0,
  pendingFunds: 0,
  pendingFundAmount: 0,
  pendingWithdrawals: 0,
  pendingWithdrawalAmount: 0
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(value || 0)
}

const formatDate = (value: string) => {
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getStatusIcon = (status: string) => {
  switch (status.toLowerCase()) {
    case 'approved':
    case 'active':
    case 'credited':
      return <CheckCircle size={15} />

    case 'rejected':
      return <XCircle size={15} />

    default:
      return <Clock size={15} />
  }
}

function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>(initialStats)
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboardData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [
        totalMembersResult,
        activeMembersResult,
        investmentsResult,
        roiResult,
        directResult,
        matchingResult,
        fundWalletResult,
        eWalletResult,
        pendingFundsResult,
        pendingWithdrawalsResult,
        recentInvestmentsResult,
        recentFundsResult,
        recentWithdrawalsResult
      ] = await Promise.all([
        // Total Members
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'member'),

        // Active Members
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'member')
          .eq('registration_status', 'approved')
          .eq('placement_status', 'placed')
          .eq('is_blocked', false),

        // Active Investments
        supabase
          .from('investments')
          .select('amount')
          .eq('status', 'active'),

        // Credited ROI
        supabase
          .from('investment_roi_history')
          .select('amount')
          .eq('status', 'credited'),

        // Credited Direct Income
        supabase
          .from('direct_income_history')
          .select('amount')
          .eq('status', 'credited'),

        // Credited Matching Income
        supabase
          .from('matching_income_history')
          .select('amount')
          .eq('status', 'credited'),

        // Fund Wallet
        supabase
          .from('wallet_balances')
          .select('balance'),

        // E-Wallet
        supabase
          .from('e_wallet_balances')
          .select('balance'),

        // Pending Fund Requests
        supabase
          .from('fund_requests')
          .select('id, amount')
          .eq('status', 'pending'),

        // Pending Withdrawals
        supabase
          .from('withdrawal_requests')
          .select('id, amount')
          .eq('status', 'pending'),

        // Recent Investments
        supabase
          .from('investments')
          .select('id, member_id, amount, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5),

        // Recent Fund Requests
        supabase
          .from('fund_requests')
          .select('id, member_id, amount, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5),

        // Recent Withdrawals
        supabase
          .from('withdrawal_requests')
          .select('id, member_id, amount, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5)
      ])

      // Check database errors
      const results = [
        totalMembersResult,
        activeMembersResult,
        investmentsResult,
        roiResult,
        directResult,
        matchingResult,
        fundWalletResult,
        eWalletResult,
        pendingFundsResult,
        pendingWithdrawalsResult,
        recentInvestmentsResult,
        recentFundsResult,
        recentWithdrawalsResult
      ]

      const failedResult = results.find(result => result.error)

      if (failedResult?.error) {
        throw failedResult.error
      }

      // Safe numeric sum
      const sumAmounts = (
        rows: { amount?: number | string | null }[] | null
      ) => {
        return (rows ?? []).reduce(
          (total, row) => total + Number(row.amount || 0),
          0
        )
      }

      const sumBalances = (
        rows: { balance?: number | string | null }[] | null
      ) => {
        return (rows ?? []).reduce(
          (total, row) => total + Number(row.balance || 0),
          0
        )
      }

      const pendingFunds = pendingFundsResult.data ?? []
      const pendingWithdrawals = pendingWithdrawalsResult.data ?? []

      setStats({
        totalMembers: totalMembersResult.count ?? 0,

        activeMembers: activeMembersResult.count ?? 0,

        totalInvestment: sumAmounts(investmentsResult.data),

        totalROI: sumAmounts(roiResult.data),

        directIncome: sumAmounts(directResult.data),

        matchingIncome: sumAmounts(matchingResult.data),

        fundWallet: sumBalances(fundWalletResult.data),

        eWallet: sumBalances(eWalletResult.data),

        pendingFunds: pendingFunds.length,

        pendingFundAmount: sumAmounts(pendingFunds),

        pendingWithdrawals: pendingWithdrawals.length,

        pendingWithdrawalAmount: sumAmounts(pendingWithdrawals)
      })

      // Recent activity members
      const investmentRows = recentInvestmentsResult.data ?? []
      const fundRows = recentFundsResult.data ?? []
      const withdrawalRows = recentWithdrawalsResult.data ?? []

      const memberIds = Array.from(
        new Set([
          ...investmentRows.map(row => row.member_id),
          ...fundRows.map(row => row.member_id),
          ...withdrawalRows.map(row => row.member_id)
        ])
      )

      let memberMap: Record<
        string,
        { full_name: string; user_id: string }
      > = {}

      if (memberIds.length > 0) {
        const { data: members, error: memberError } = await supabase
          .from('profiles')
          .select('id, full_name, user_id')
          .in('id', memberIds)

        if (memberError) throw memberError

        memberMap = Object.fromEntries(
          (members ?? []).map(member => [
            member.id,
            {
              full_name: member.full_name || 'Unknown Member',
              user_id: member.user_id || 'N/A'
            }
          ])
        )
      }

      const recentActivities: ActivityItem[] = [
        ...investmentRows.map(row => ({
          id: row.id,
          member_id: row.member_id,
          member_name:
            memberMap[row.member_id]?.full_name || 'Unknown Member',
          user_id: memberMap[row.member_id]?.user_id || 'N/A',
          title: 'Investment',
          description: 'Investment activity',
          amount: Number(row.amount || 0),
          status: row.status,
          date: row.created_at,
          type: 'investment' as const
        })),

        ...fundRows.map(row => ({
          id: row.id,
          member_id: row.member_id,
          member_name:
            memberMap[row.member_id]?.full_name || 'Unknown Member',
          user_id: memberMap[row.member_id]?.user_id || 'N/A',
          title: 'Fund Request',
          description: 'Member fund request',
          amount: Number(row.amount || 0),
          status: row.status,
          date: row.created_at,
          type: 'fund' as const
        })),

        ...withdrawalRows.map(row => ({
          id: row.id,
          member_id: row.member_id,
          member_name:
            memberMap[row.member_id]?.full_name || 'Unknown Member',
          user_id: memberMap[row.member_id]?.user_id || 'N/A',
          title: 'Withdrawal',
          description: 'Member withdrawal request',
          amount: Number(row.amount || 0),
          status: row.status,
          date: row.created_at,
          type: 'withdrawal' as const
        }))
      ]

      recentActivities.sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
      )

      setActivities(recentActivities.slice(0, 8))
    } catch (err) {
      console.error('Dashboard Error:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Dashboard data load nahi ho paya.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const cards = [
    {
      title: 'Total Members',
      value: stats.totalMembers.toLocaleString('en-IN'),
      subtitle: 'Registered members',
      icon: <Users size={23} />,
      color: 'blue'
    },
    {
      title: 'Active Members',
      value: stats.activeMembers.toLocaleString('en-IN'),
      subtitle: 'Approved and placed',
      icon: <UserCheck size={23} />,
      color: 'green'
    },
    {
      title: 'Total Investment',
      value: formatCurrency(stats.totalInvestment),
      subtitle: 'Active investment amount',
      icon: <PiggyBank size={23} />,
      color: 'purple'
    },
    {
      title: 'Total ROI Paid',
      value: formatCurrency(stats.totalROI),
      subtitle: 'Credited ROI income',
      icon: <TrendingUp size={23} />,
      color: 'orange'
    },
    {
      title: 'Direct Income',
      value: formatCurrency(stats.directIncome),
      subtitle: 'Credited direct income',
      icon: <IndianRupee size={23} />,
      color: 'green'
    },
    {
      title: 'Matching Income',
      value: formatCurrency(stats.matchingIncome),
      subtitle: 'Credited matching income',
      icon: <Activity size={23} />,
      color: 'blue'
    },
    {
      title: 'Fund Wallet Balance',
      value: formatCurrency(stats.fundWallet),
      subtitle: 'Total member fund wallet',
      icon: <Wallet size={23} />,
      color: 'orange'
    },
    {
      title: 'E-Wallet Balance',
      value: formatCurrency(stats.eWallet),
      subtitle: 'Total member e-wallet',
      icon: <Wallet size={23} />,
      color: 'purple'
    }
  ]

  return (
    <div className="dashboard-body admin-dashboard-page">

      {/* Page Header */}
      <div className="page-heading dashboard-page-heading">
        <div>
          <h2>Admin Dashboard</h2>
          <p>Welcome to Dadaji Finance Portal Administration.</p>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={loading}
          className="refresh-button"
        >
          <RefreshCw
            size={17}
            className={loading ? 'dashboard-spinning' : ''}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="dashboard-error">
          <XCircle size={19} />
          <span>{error}</span>
          <button onClick={fetchDashboardData}>Try Again</button>
        </div>
      )}

      {/* Members Overview */}
      <div className="section-title dashboard-section-title">
        <h2>Overview</h2>
        <span>Live database summary</span>
      </div>

      <div className="stats-grid dashboard-stats-grid">
        {cards.map((card, index) => (
          <div className="stat-card dashboard-stat-card" key={index}>
            <div className={`stat-icon ${card.color}`}>
              {card.icon}
            </div>

            <div className="stat-details">
              <p>{card.title}</p>

              <h2>
                {loading ? '...' : card.value}
              </h2>

              <span>{card.subtitle}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Pending Summary */}
      <div className="section-title dashboard-section-title">
        <h2>Pending Requests</h2>
        <span>Requests waiting for admin review</span>
      </div>

      <div className="dashboard-pending-grid">

        <div className="dashboard-pending-card">
          <div className="dashboard-pending-icon fund">
            <ArrowDownToLine size={22} />
          </div>

          <div>
            <p>Pending Fund Requests</p>
            <h3>{loading ? '...' : stats.pendingFunds}</h3>
            <span>
              {loading
                ? 'Loading...'
                : formatCurrency(stats.pendingFundAmount)}
            </span>
          </div>
        </div>

        <div className="dashboard-pending-card">
          <div className="dashboard-pending-icon withdrawal">
            <ArrowUpFromLine size={22} />
          </div>

          <div>
            <p>Pending Withdrawals</p>
            <h3>{loading ? '...' : stats.pendingWithdrawals}</h3>
            <span>
              {loading
                ? 'Loading...'
                : formatCurrency(stats.pendingWithdrawalAmount)}
            </span>
          </div>
        </div>

      </div>

      {/* Recent Activity */}
      <div className="content-card dashboard-activity-card">

        <div className="section-heading dashboard-activity-heading">
          <div>
            <h2>Recent Activity</h2>
            <p>Latest investments, fund requests and withdrawals</p>
          </div>

          <Activity size={22} />
        </div>

        {loading ? (
          <div className="dashboard-empty">
            <RefreshCw className="dashboard-spinning" size={25} />
            <p>Loading recent activities...</p>
          </div>
        ) : activities.length === 0 ? (
          <div className="dashboard-empty">
            <FileText size={35} />
            <h3>No Recent Activity</h3>
            <p>New transactions will appear here.</p>
          </div>
        ) : (
          <div className="dashboard-activity-list">
            {activities.map(activity => (
              <div
                className="dashboard-activity-item"
                key={`${activity.type}-${activity.id}`}
              >
                <div className={`dashboard-activity-icon ${activity.type}`}>
                  {activity.type === 'investment' && (
                    <TrendingUp size={19} />
                  )}

                  {activity.type === 'fund' && (
                    <ArrowDownToLine size={19} />
                  )}

                  {activity.type === 'withdrawal' && (
                    <ArrowUpFromLine size={19} />
                  )}
                </div>

                <div className="dashboard-activity-info">
                  <h4>{activity.title}</h4>

                  <p>
                    {activity.member_name} · {activity.user_id}
                  </p>

                  <span>
                    <Calendar size={13} />
                    {formatDate(activity.date)}
                  </span>
                </div>

                <div className="dashboard-activity-right">
                  <strong>{formatCurrency(activity.amount)}</strong>

                  <span
                    className={`dashboard-status ${activity.status.toLowerCase()}`}
                  >
                    {getStatusIcon(activity.status)}
                    {activity.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      <div className="page-footer dashboard-footer">
        © 2027 Dadaji Finance Portal. Admin Panel.
      </div>

    </div>
  )
}

export default AdminDashboard